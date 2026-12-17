// Generates recipe videos on a free Kaggle GPU session (2x T4) and downloads
// them into assets/videos/meals/. Each run:
//   1. uploads recipes.json, image-prompts.json, the generator and the list of
//      recipes that already have a video to a private Kaggle dataset;
//   2. pushes and runs scripts/kaggle/run_meal_videos.py as a private Kaggle notebook;
//   3. waits for it to finish and downloads the new MP4 files.
// Rerun it to continue; recipes that already have a video are skipped.
//
// Usage:
//   npm.cmd run generate:meal-videos:kaggle -- --max-minutes 20      (short test)
//   npm.cmd run generate:meal-videos:kaggle                          (one ~10h session)
//   npm.cmd run generate:meal-videos:kaggle -- --sessions 3          (consecutive sessions)
//   npm.cmd run generate:meal-videos:kaggle -- --download-only       (fetch the last session's videos)
//   npm.cmd run generate:meal-videos:kaggle -- --ids PT_A,PT_B --max-minutes 60  (only these recipes)
//   npm.cmd run generate:meal-videos:kaggle -- --no-fast             (20-step sampling, no distillation LoRA)
//
// Each recipe video joins one 4-5 s clip per shot of assets/data/video-storyboards.json
// (npm.cmd run build:video-storyboards) into a 20-30 s video.
//
// Requires the Kaggle CLI (pip install kaggle) and a token in ~/.kaggle/access_token
// or the KAGGLE_API_TOKEN environment variable.
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const videosDirectory = path.join(root, 'assets', 'videos', 'meals');
const stagingRoot = path.join(root, 'node_modules', '.cache', 'kaggle-meal-videos');
const datasetSlug = 'panorama-meal-videos-data';
const kernelSlug = 'panorama-meal-videos';
const pollSeconds = 60;
const localKaggle = path.join(root, '.venv', 'Scripts', 'kaggle.exe');
const kaggleCommand = existsSync(localKaggle) ? localKaggle : 'kaggle';

function parseArguments(args) {
  const options = { maxMinutes: 600, limit: 10000, sessions: 1, downloadOnly: false, fast: true, ids: [] };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const number = () => {
      const value = Number(args[++i]);
      if (!(value > 0)) throw new Error(`${arg} requires a positive number.`);
      return value;
    };
    if (arg === '--max-minutes') options.maxMinutes = number();
    else if (arg === '--limit') options.limit = Math.floor(number());
    else if (arg === '--sessions') options.sessions = Math.floor(number());
    else if (arg === '--download-only') options.downloadOnly = true;
    else if (arg === '--no-fast') options.fast = false;
    else if (arg === '--ids') options.ids = String(args[++i] ?? '').split(',').map((id) => id.trim()).filter(Boolean);
    else throw new Error(`Unknown option: ${arg}`);
  }
  // Kaggle stops GPU sessions after 12 hours; leave time for setup and upload.
  if (options.maxMinutes > 660) throw new Error('--max-minutes must be at most 660 (Kaggle 12h limit).');
  return options;
}

function kaggle(args, { allowFailure = false } = {}) {
  const result = spawnSync(kaggleCommand, args, { cwd: root, encoding: 'utf8' });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (result.error) throw new Error(`Could not run the Kaggle CLI: ${result.error.message}`);
  if (result.status !== 0 && !allowFailure) {
    throw new Error(`kaggle ${args.slice(0, 2).join(' ')} failed:\n${output.trim().split('\n').slice(-5).join('\n')}`);
  }
  return { ok: result.status === 0, output };
}

function kaggleUsername() {
  const match = kaggle(['config', 'view']).output.match(/username:\s*(\S+)/);
  if (!match || match[1] === 'None') throw new Error('Kaggle username not found. Check the Kaggle token.');
  return match[1];
}

async function existingVideoIds() {
  await mkdir(videosDirectory, { recursive: true });
  return new Set(
    (await readdir(videosDirectory))
      .filter((name) => name.toLowerCase().endsWith('.mp4'))
      .map((name) => path.basename(name, path.extname(name))),
  );
}

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function uploadDataset(user, done, options) {
  const directory = path.join(stagingRoot, 'dataset');
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  await copyFile(path.join(root, 'assets', 'data', 'recipes.json'), path.join(directory, 'recipes.json'));
  await copyFile(path.join(root, 'assets', 'data', 'image-prompts.json'), path.join(directory, 'image-prompts.json'));
  const storyboards = path.join(root, 'assets', 'data', 'video-storyboards.json');
  if (existsSync(storyboards)) await copyFile(storyboards, path.join(directory, 'video-storyboards.json'));
  await copyFile(
    path.join(root, 'scripts', 'generate-meal-videos-colab.py'),
    path.join(directory, 'generate-meal-videos-colab.py'),
  );
  await writeFile(path.join(directory, 'done-ids.txt'), [...done].join('\n') + '\n');
  await writeFile(
    path.join(directory, 'run-config.json'),
    JSON.stringify({ max_minutes: options.maxMinutes, limit: options.limit, fast: options.fast, ids: options.ids }),
  );
  await writeFile(
    path.join(directory, 'dataset-metadata.json'),
    JSON.stringify({ title: datasetSlug, id: `${user}/${datasetSlug}`, licenses: [{ name: 'CC0-1.0' }] }, null, 2),
  );

  const exists = kaggle(['datasets', 'status', `${user}/${datasetSlug}`], { allowFailure: true }).ok;
  if (exists) kaggle(['datasets', 'version', '-p', directory, '-m', `Run ${new Date().toISOString()}`, '-q']);
  else kaggle(['datasets', 'create', '-p', directory, '-q']);

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const status = kaggle(['datasets', 'status', `${user}/${datasetSlug}`], { allowFailure: true }).output;
    if (/ready/i.test(status)) return;
    if (/error|fail/i.test(status)) throw new Error(`Kaggle dataset processing failed: ${status.trim()}`);
    await sleep(10);
  }
  throw new Error('Kaggle dataset was not ready after 5 minutes.');
}

async function pushKernel(user) {
  const directory = path.join(stagingRoot, 'kernel');
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  await copyFile(path.join(root, 'scripts', 'kaggle', 'run_meal_videos.py'), path.join(directory, 'run_meal_videos.py'));
  await writeFile(
    path.join(directory, 'kernel-metadata.json'),
    JSON.stringify(
      {
        id: `${user}/${kernelSlug}`,
        title: kernelSlug,
        code_file: 'run_meal_videos.py',
        language: 'python',
        kernel_type: 'script',
        is_private: true,
        enable_gpu: true,
        enable_internet: true,
        dataset_sources: [`${user}/${datasetSlug}`],
        competition_sources: [],
        kernel_sources: [],
      },
      null,
      2,
    ),
  );
  const { output } = kaggle(['kernels', 'push', '-p', directory, '--accelerator', 'NvidiaTeslaT4']);
  console.log(output.trim());
}

async function waitForKernel(user) {
  const started = Date.now();
  let last = '';
  for (;;) {
    const output = kaggle(['kernels', 'status', `${user}/${kernelSlug}`], { allowFailure: true }).output.trim();
    const match = output.match(/status\s+"?(?:KernelWorkerStatus\.)?(\w+)/i);
    if (!match) {
      // Network hiccups (DNS, timeouts) print a traceback: wait and ask again.
      console.log(`  Could not read the Kaggle status (${output.split('\n').pop().slice(0, 120)}); retrying.`);
      await sleep(pollSeconds);
      continue;
    }
    const status = match[1].toUpperCase();
    if (status !== last) {
      console.log(`[${Math.round((Date.now() - started) / 60000)} min] Kaggle status: ${status}`);
      last = status;
    }
    if (/COMPLETE/.test(status)) return true;
    if (/ERROR|CANCEL/.test(status)) return false;
    await sleep(pollSeconds);
  }
}

async function downloadVideos(user) {
  const directory = path.join(stagingRoot, 'output');
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  // The output is hundreds of MB, so a network error midway is common: try again.
  const attempts = 6;
  for (let attempt = 1; ; attempt += 1) {
    try {
      kaggle(['kernels', 'output', `${user}/${kernelSlug}`, '-p', directory, '-o', '-q']);
      break;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.log(`  Download attempt ${attempt}/${attempts} failed; retrying in 2 minutes.`);
      await sleep(120);
    }
  }

  const existing = await existingVideoIds();
  let saved = 0;
  const walk = async (folder) => {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name);
      // parts/<id>/NN.mp4 are clips of an unfinished recipe, not recipe videos.
      if (entry.isDirectory()) {
        if (entry.name !== 'parts') await walk(full);
      }
      else if (/\.log$/i.test(entry.name)) {
        // Keep the session logs next to the staging output for troubleshooting.
      } else if (/^[\w-]+\.mp4$/i.test(entry.name) && !existing.has(path.basename(entry.name, '.mp4'))) {
        await copyFile(full, path.join(videosDirectory, entry.name));
        saved += 1;
      }
    }
  };
  await walk(directory);
  console.log(`Downloaded ${saved} new videos to ${path.relative(root, videosDirectory)}. Logs: ${directory}`);
  return saved;
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const user = kaggleUsername();

  if (options.downloadOnly) {
    await downloadVideos(user);
    return;
  }

  for (let session = 1; session <= options.sessions; session += 1) {
    const done = await existingVideoIds();
    console.log(`Session ${session}/${options.sessions}: ${done.size} videos already in assets/videos/meals.`);
    await uploadDataset(user, done, options);
    await pushKernel(user);
    const completed = await waitForKernel(user);
    const saved = await downloadVideos(user);
    if (!completed) {
      throw new Error(
        `The Kaggle session failed. See the log at https://www.kaggle.com/code/${user}/${kernelSlug} ` +
          '(a common cause is the weekly GPU quota or a phone number not yet verified).',
      );
    }
    if (saved === 0) {
      console.log('No new videos were produced; stopping.');
      return;
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
