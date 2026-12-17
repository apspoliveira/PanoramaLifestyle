// Assistente semiautomático para gerar as imagens das receitas no Midjourney.
//
// O Midjourney não tem API oficial e proíbe automatizar contas, por isso a
// submissão continua a ser feita por si. O script trata do resto:
//   1. copia para a área de transferência o prompt da próxima receita sem imagem;
//   2. vigia a pasta de Transferências;
//   3. quando descarrega a imagem escolhida, move-a para assets/images/meals/<id>.<ext>;
//   4. atualiza o registo de imagens da app e passa à receita seguinte.
//
// Uso:
//   npm.cmd run midjourney:assist
//   npm.cmd run midjourney:assist -- --downloads "D:\Transferências" --start PT_ACELGA_ALHO --limit 20
//
// Teclas durante a execução: [r] copiar de novo  [s] saltar receita  [q] sair
import { spawnSync } from 'node:child_process';
import { copyFile, readFile, readdir, rename, stat, unlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const promptsPath = path.join(root, 'assets', 'data', 'image-prompts.json');
const imagesDirectory = path.join(root, 'assets', 'images', 'meals');
const generatorPath = path.join(root, 'scripts', 'generate-meal-images.mjs');
const imageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const pollMs = 1000;

function parseArguments(args) {
  const options = { downloads: path.join(os.homedir(), 'Downloads'), start: undefined, limit: Infinity };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--downloads') options.downloads = args[++i];
    else if (arg === '--start') options.start = args[++i];
    else if (arg === '--limit') options.limit = Number(args[++i]);
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`Opção desconhecida: ${arg}`);
  }
  if (!options.downloads) throw new Error('--downloads requer uma pasta.');
  if (!(options.limit > 0)) throw new Error('--limit deve ser um número positivo.');
  return options;
}

async function existingImageIds() {
  const files = await readdir(imagesDirectory);
  return new Set(
    files
      .filter((f) => imageExtensions.has(path.extname(f).toLowerCase()))
      .map((f) => path.basename(f, path.extname(f)).toUpperCase()),
  );
}

function copyToClipboard(text) {
  const attempts =
    process.platform === 'win32'
      ? [['powershell.exe', ['-NoProfile', '-Command', '[Console]::InputEncoding=[Text.Encoding]::UTF8; Set-Clipboard -Value ([Console]::In.ReadToEnd().TrimEnd())']]]
      : process.platform === 'darwin'
        ? [['pbcopy', []]]
        : [['wl-copy', []], ['xclip', ['-selection', 'clipboard']]];
  for (const [command, args] of attempts) {
    const result = spawnSync(command, args, { input: text, encoding: 'utf8' });
    if (result.status === 0) return true;
  }
  return false;
}

// Lista as imagens da pasta de Transferências modificadas depois de `since`.
async function newDownloads(directory, since) {
  const found = [];
  for (const name of await readdir(directory)) {
    if (!imageExtensions.has(path.extname(name).toLowerCase())) continue; // ignora .crdownload, .part, .tmp
    const full = path.join(directory, name);
    try {
      const info = await stat(full);
      if (info.isFile() && info.mtimeMs > since) found.push({ full, size: info.size, mtimeMs: info.mtimeMs });
    } catch {
      // O ficheiro pode desaparecer enquanto o navegador termina a transferência.
    }
  }
  return found.sort((a, b) => a.mtimeMs - b.mtimeMs);
}

async function moveFile(source, destination) {
  try {
    await rename(source, destination);
  } catch (error) {
    if (error.code !== 'EXDEV') throw error; // discos diferentes: copiar e apagar
    await copyFile(source, destination);
    await unlink(source);
  }
}

function syncRegistry() {
  const result = spawnSync(process.execPath, [generatorPath, '--sync-only'], { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) console.error(`  Aviso: falhou a atualização do registo.\n${result.stderr}`);
}

// Espera por uma transferência nova (já completa) ou por uma tecla.
function waitForImageOrKey(downloads, since) {
  return new Promise((resolve) => {
    const sizes = new Map();
    let timer;
    const onKey = (_, key = {}) => {
      if (key.ctrl && key.name === 'c') finish({ action: 'quit' });
      else if (['q', 's', 'r'].includes(key.name)) finish({ action: key.name === 'q' ? 'quit' : key.name === 's' ? 'skip' : 'recopy' });
    };
    const finish = (value) => {
      clearTimeout(timer);
      process.stdin.off('keypress', onKey);
      resolve(value);
    };
    const poll = async () => {
      try {
        for (const file of await newDownloads(downloads, since)) {
          // Só aceita o ficheiro quando o tamanho estabiliza entre duas verificações.
          if (file.size > 0 && sizes.get(file.full) === file.size) return finish({ action: 'image', file: file.full });
          sizes.set(file.full, file.size);
        }
      } catch (error) {
        console.error(`  Erro ao ler ${downloads}: ${error.message}`);
      }
      timer = setTimeout(poll, pollMs);
    };
    process.stdin.on('keypress', onKey);
    poll();
  });
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    console.log(fileURLToPath(import.meta.url));
    console.log('Ver o comentário no início do ficheiro para instruções.');
    return;
  }
  await stat(options.downloads).catch(() => {
    throw new Error(`Pasta de Transferências não encontrada: ${options.downloads}. Use --downloads <pasta>.`);
  });

  const prompts = JSON.parse(await readFile(promptsPath, 'utf8'));
  const existing = await existingImageIds();
  let queue = prompts.filter((p) => !existing.has(p.id.toUpperCase()));
  if (options.start) {
    const index = queue.findIndex((p) => p.id === options.start);
    if (index < 0) throw new Error(`Receita sem imagem não encontrada: ${options.start}`);
    queue = queue.slice(index);
  }
  queue = queue.slice(0, options.limit);
  if (!queue.length) return console.log('Todas as receitas já têm imagem.');

  if (process.stdin.isTTY) {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
  }
  process.stdin.resume();

  console.log(`${queue.length} receitas por fazer. A vigiar: ${options.downloads}`);
  console.log('Teclas: [r] copiar de novo  [s] saltar  [q] sair\n');

  let saved = 0;
  try {
    for (const [index, recipe] of queue.entries()) {
      console.log(`[${index + 1}/${queue.length}] ${recipe.title}  (${recipe.id})`);
      let copied = copyToClipboard(recipe.midjourney_prompt);
      console.log(copied ? '  Prompt copiado. Cole no Midjourney e descarregue a imagem escolhida.' : `  Copie este prompt:\n  ${recipe.midjourney_prompt}`);

      const since = Date.now();
      let result;
      while ((result = await waitForImageOrKey(options.downloads, since)).action === 'recopy') {
        copied = copyToClipboard(recipe.midjourney_prompt);
        console.log(copied ? '  Prompt copiado de novo.' : `  ${recipe.midjourney_prompt}`);
      }

      if (result.action === 'quit') break;
      if (result.action === 'skip') {
        console.log('  Saltada.\n');
        continue;
      }

      const extension = path.extname(result.file).toLowerCase().replace('.jpeg', '.jpg');
      const destination = path.join(imagesDirectory, `${recipe.id}${extension}`);
      await moveFile(result.file, destination);
      syncRegistry();
      saved += 1;
      console.log(`  Guardada: ${path.relative(root, destination)}\n`);
    }
  } finally {
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.stdin.pause();
  }
  console.log(`Concluído: ${saved} imagens guardadas.`);
}

main().catch((error) => {
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
