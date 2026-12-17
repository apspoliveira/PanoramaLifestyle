import { Buffer } from 'node:buffer';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const recipesPath = path.join(rootDirectory, 'assets', 'data', 'recipes.json');
const videosDirectory = path.join(rootDirectory, 'assets', 'videos', 'meals');
const allowedVideoExtensions = new Set(['.mp4']);
const maxPromptLength = 2500;
const defaultBatchSize = 1;
const requestTimeoutMs = 20 * 60 * 1000;

function printHelp() {
  console.log(`Generate short recipe videos using a Hugging Face ZeroGPU Space.

Usage:
  npm run generate:meal-videos -- --dry-run
  npm run generate:meal-videos -- --preview-prompt PT_RECIPE_ID
  npm run generate:meal-videos -- --limit 1

Options:
  --dry-run       Report how many videos are missing without calling the Space.
  --preview-prompt <id>
                  Print one recipe prompt without calling the Space.
  --limit <n>     Generate at most n videos in this run (default: 1).
  --help          Show this help.

Set HF_SPACE_URL and HF_TOKEN in .env.local before generating.
Existing MP4 files are skipped, so rerunning resumes after quota or network errors.`);
}

function parseLimit(value) {
  const limit = Number(value);
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new Error('--limit must be a positive integer.');
  }
  return limit;
}

function parseArguments(args) {
  const options = {
    dryRun: false,
    limit: defaultBatchSize,
    promptPreviewId: undefined,
  };

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else if (argument === '--dry-run') {
      options.dryRun = true;
    } else if (argument === '--preview-prompt') {
      options.promptPreviewId = args[++index];
      if (!options.promptPreviewId) {
        throw new Error('--preview-prompt requires a recipe id.');
      }
    } else if (argument === '--limit') {
      options.limit = parseLimit(args[++index]);
    } else if (argument.startsWith('--limit=')) {
      options.limit = parseLimit(argument.slice('--limit='.length));
    } else {
      throw new Error(`Unknown option: ${argument}`);
    }
  }

  if (options.dryRun && options.promptPreviewId !== undefined) {
    throw new Error('--dry-run and --preview-prompt are mutually exclusive.');
  }
  return options;
}

function readRecipes(value) {
  if (!Array.isArray(value)) throw new Error('Recipe data must be a JSON array.');
  const ids = new Set();

  for (const [index, recipe] of value.entries()) {
    if (
      typeof recipe?.id !== 'string' ||
      !/^[\p{L}\p{N}_-]+$/u.test(recipe.id) ||
      typeof recipe.title !== 'string'
    ) {
      throw new Error(`Recipe at index ${index} must have a safe id and a title.`);
    }
    if (ids.has(recipe.id)) throw new Error(`Duplicate recipe id: ${recipe.id}`);
    ids.add(recipe.id);
  }

  return value;
}

async function findExistingVideos(recipes) {
  const files = await readdir(videosDirectory, { withFileTypes: true }).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const byId = new Map();

  for (const file of files) {
    if (!file.isFile()) continue;
    const extension = path.extname(file.name).toLowerCase();
    if (!allowedVideoExtensions.has(extension)) continue;

    const id = path.basename(file.name, path.extname(file.name)).toUpperCase();
    if (byId.has(id)) throw new Error(`Multiple video files match recipe id ${id}.`);
    byId.set(id, file.name);
  }

  return new Map(
    recipes.flatMap((recipe) => {
      const filename = byId.get(recipe.id.toUpperCase());
      return filename ? [[recipe.id, filename]] : [];
    }),
  );
}

function collectRecipeText(recipe) {
  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients.flatMap((section) =>
        Array.isArray(section.items) ? section.items.filter((item) => typeof item === 'string') : [],
      )
    : [];
  const preparation = Array.isArray(recipe.preparation)
    ? recipe.preparation.flatMap((section) => {
        const sectionTitle = typeof section.title === 'string' ? [section.title] : [];
        const blocks = Array.isArray(section.blocks)
          ? section.blocks.flatMap((block) => {
              if (block.type === 'paragraph' && typeof block.text === 'string') {
                return [block.text];
              }
              if (block.type === 'orderedList' && Array.isArray(block.steps)) {
                return block.steps.filter((step) => typeof step === 'string');
              }
              return [];
            })
          : [];
        return [...sectionTitle, ...blocks];
      })
    : [];

  return {
    ingredients: ingredients.join(', ').replace(/\s+/g, ' ').trim(),
    preparation: preparation.join(' ').replace(/\s+/g, ' ').trim(),
  };
}

function truncate(text, length) {
  if (length <= 0) return '';
  return text.length <= length ? text : `${text.slice(0, length - 1).trimEnd()}…`;
}

function createPrompt(recipe) {
  const { ingredients, preparation } = collectRecipeText(recipe);
  const opening = `Create a realistic live-action cooking video showing how to make "${recipe.title}", a vegetarian recipe.`;
  const ingredientsLabel = ingredients ? ' Recipe ingredients: ' : '';
  const preparationLabel = preparation ? ' Cooking steps: ' : '';
  const closing =
    ' Show real hands preparing the food in chronological order, with clear visible cooking actions and the same ingredients throughout. End on the finished dish. Natural kitchen lighting, realistic food textures, one consistent kitchen setting. No captions, text, logos, or watermarks.';
  const contentBudget = Math.max(
    0,
    maxPromptLength -
      opening.length -
      ingredientsLabel.length -
      preparationLabel.length -
      closing.length -
      Number(Boolean(ingredients)) -
      Number(Boolean(preparation)),
  );
  const ingredientBudget = Math.min(
    ingredients.length,
    Math.floor(contentBudget * (preparation ? 0.3 : 1)),
  );
  const preparationBudget = Math.min(
    preparation.length,
    Math.floor(contentBudget * (ingredients ? 0.7 : 1)),
  );
  const prompt = `${opening}${ingredients ? `${ingredientsLabel}${truncate(ingredients, ingredientBudget)}.` : ''}${preparation ? `${preparationLabel}${truncate(preparation, preparationBudget)}.` : ''}${closing}`;

  if (prompt.length > maxPromptLength) {
    throw new Error(`Prompt for ${recipe.id} exceeds the model's ${maxPromptLength}-character limit.`);
  }
  return prompt;
}

function getSpaceUrl() {
  const value = process.env.HF_SPACE_URL;
  if (!value) throw new Error('Set HF_SPACE_URL to your Hugging Face Space URL.');

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('HF_SPACE_URL must be a valid HTTPS Hugging Face Space URL.');
  }
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.hf.space') || url.pathname !== '/') {
    throw new Error('HF_SPACE_URL must be the HTTPS app URL ending in .hf.space.');
  }
  return url;
}

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

async function getApiPrefix(spaceUrl, token, signal) {
  const response = await fetch(new URL('config', spaceUrl), {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Could not read Hugging Face Space configuration (HTTP ${response.status}).`);
  }

  let config;
  try {
    config = await response.json();
  } catch {
    throw new Error('The Hugging Face Space returned invalid configuration JSON.');
  }

  const apiPrefix = config.api_prefix;
  if (
    typeof apiPrefix !== 'string' ||
    !apiPrefix.startsWith('/') ||
    apiPrefix.includes('..') ||
    apiPrefix.includes('?') ||
    apiPrefix.includes('#')
  ) {
    throw new Error('The Hugging Face Space returned an invalid Gradio API prefix.');
  }
  return apiPrefix.endsWith('/') ? apiPrefix : `${apiPrefix}/`;
}

function parseSseResult(body) {
  let completedData;

  for (const block of body.split(/\r?\n\r?\n/)) {
    let eventName = '';
    const dataLines = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
    }
    if (dataLines.length === 0) continue;
    const data = dataLines.join('\n');

    if (eventName === 'error') {
      throw new Error(`Hugging Face Space generation error: ${data}`);
    }
    if (eventName === 'complete') completedData = data;
  }

  if (!completedData) {
    throw new Error('The Space response ended without a completed video result.');
  }

  let result;
  try {
    result = JSON.parse(completedData);
  } catch {
    throw new Error('The Space returned an invalid video result.');
  }
  const video = Array.isArray(result) ? result[0] : undefined;
  if (typeof video?.url !== 'string' || !video.url) {
    throw new Error('The Space completed without returning a downloadable video URL.');
  }
  return video;
}

async function requestVideo(prompt, seed, spaceUrl, apiPrefix, token) {
  const signal = AbortSignal.timeout(requestTimeoutMs);
  const headers = authHeaders(token);
  const submitResponse = await fetch(new URL(`${apiPrefix}call/generate_video`, spaceUrl), {
    method: 'POST',
    headers,
    body: JSON.stringify({ data: [prompt, seed] }),
    signal,
  });
  if (!submitResponse.ok) {
    const detail = (await submitResponse.text()).slice(0, 1000);
    const quotaHint =
      submitResponse.status === 429
        ? ' The ZeroGPU queue or daily GPU quota may be exhausted; try again after it resets.'
        : '';
    throw new Error(
      `Could not submit video generation (HTTP ${submitResponse.status}): ${detail}.${quotaHint}`,
    );
  }

  let submission;
  try {
    submission = await submitResponse.json();
  } catch {
    throw new Error('The Space returned an invalid generation request response.');
  }
  if (typeof submission.event_id !== 'string' || !submission.event_id) {
    throw new Error('The Space did not return a generation event id.');
  }

  const resultResponse = await fetch(
    new URL(
      `${apiPrefix}call/generate_video/${encodeURIComponent(submission.event_id)}`,
      spaceUrl,
    ),
    { headers, signal },
  );
  if (!resultResponse.ok) {
    const detail = (await resultResponse.text()).slice(0, 1000);
    throw new Error(
      `Could not retrieve the generated video (HTTP ${resultResponse.status}): ${detail}`,
    );
  }

  return parseSseResult(await resultResponse.text());
}

async function downloadVideo(video, spaceUrl, token) {
  const videoUrl = new URL(video.url, spaceUrl);
  if (videoUrl.origin !== spaceUrl.origin) {
    throw new Error('The Space returned a video URL on an unexpected host; refusing to send credentials.');
  }

  const response = await fetch(videoUrl, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
  if (!response.ok) {
    throw new Error(`Could not download the generated video (HTTP ${response.status}).`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 12 || bytes.toString('ascii', 4, 8) !== 'ftyp') {
    throw new Error('The Space returned data that is not a valid MP4 video.');
  }
  return bytes;
}

async function saveVideo(filename, bytes) {
  await mkdir(videosDirectory, { recursive: true });
  const destination = path.join(videosDirectory, filename);
  const temporary = `${destination}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporary, bytes, { flag: 'wx' });
  try {
    await rename(temporary, destination);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

function seedForRecipe(id) {
  let seed = 0;
  for (const character of id) {
    seed = (seed * 31 + character.codePointAt(0)) >>> 0;
  }
  return seed & 0x7fffffff;
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const recipes = readRecipes(JSON.parse(await readFile(recipesPath, 'utf8')));
  if (options.promptPreviewId !== undefined) {
    const recipe = recipes.find((item) => item.id === options.promptPreviewId);
    if (!recipe) throw new Error(`Recipe not found: ${options.promptPreviewId}`);
    console.log(createPrompt(recipe));
    return;
  }

  const existingVideos = await findExistingVideos(recipes);
  const missingRecipes = recipes.filter((recipe) => !existingVideos.has(recipe.id));
  if (options.dryRun) {
    console.log(
      `${recipes.length} recipes; ${existingVideos.size} videos found; ${missingRecipes.length} videos missing.`,
    );
    return;
  }

  const token = process.env.HF_TOKEN;
  if (!token) throw new Error('Set HF_TOKEN to a read token that can access your private Space.');
  const spaceUrl = getSpaceUrl();
  const batch = missingRecipes.slice(0, options.limit);
  if (batch.length === 0) {
    console.log('All recipes already have videos.');
    return;
  }

  console.log(
    `Generating ${batch.length} of ${missingRecipes.length} missing recipe videos using the Hugging Face ZeroGPU Space.`,
  );
  const apiPrefix = await getApiPrefix(spaceUrl, token, AbortSignal.timeout(requestTimeoutMs));
  for (const [index, recipe] of batch.entries()) {
    const filename = `${recipe.id}.mp4`;
    const video = await requestVideo(
      createPrompt(recipe),
      seedForRecipe(recipe.id),
      spaceUrl,
      apiPrefix,
      token,
    );
    const bytes = await downloadVideo(video, spaceUrl, token);
    await saveVideo(filename, bytes);
    existingVideos.set(recipe.id, filename);
    console.log(`[${index + 1}/${batch.length}] Saved ${filename} (${bytes.length} bytes)`);
  }
  console.log(`Done. ${existingVideos.size} recipe videos are now available.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
