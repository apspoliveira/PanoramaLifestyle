import { Buffer } from 'node:buffer';
import { readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const recipesPath = path.join(rootDirectory, 'assets', 'data', 'recipes.json');
const imagesDirectory = path.join(rootDirectory, 'assets', 'images', 'meals');
const registryPath = path.join(
  rootDirectory,
  'src',
  'features',
  'nutrition',
  'data',
  'mealImages.generated.ts',
);
const promptsPath = path.join(rootDirectory, 'assets', 'data', 'image-prompts.json');
const cloudflareModel = '@cf/black-forest-labs/flux-1-schnell';
// English photographic prompts from scripts/build-image-prompts.js (id -> prompt).
let curatedPrompts = new Map();
const allowedImageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp']);
// Measured in the account's analytics: 172.8 neurons per image, so the 10,000 free
// neurons/day nominally cover 57 images. The script stops when Cloudflare reports the limit.
const defaultBatchSize = 100;

function printHelp() {
  console.log(`Generate missing recipe images with Cloudflare Workers AI and FLUX.1 Schnell.

Usage:
  npm run generate:meal-images -- --dry-run
  npm run generate:meal-images -- --preview-prompt PT_RECIPE_ID
  npm run generate:meal-images -- --limit 5
  npm run generate:meal-images

Options:
  --dry-run       Report how many images are missing without calling the API.
  --preview-prompt <id>
                  Print one recipe prompt without calling the API.
  --limit <n>     Generate at most n images in this run.
  --sync-only     Rebuild the app's static image registry without calling the API.
  --regenerate-before <date>
                  Also replace existing images whose file is older than this date
                  (e.g. 2026-12-01). Rerunning with the same date resumes.
  --help          Show this help.

Before generating, set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.
The script skips existing images, so rerunning it resumes after a quota or network error.`);
}

function parseArguments(args) {
  const options = {
    dryRun: false,
    limit: undefined,
    promptPreviewId: undefined,
    syncOnly: false,
    regenerateBefore: undefined,
  };

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') {
      options.help = true;
    } else if (argument === '--dry-run') {
      options.dryRun = true;
    } else if (argument === '--sync-only') {
      options.syncOnly = true;
    } else if (argument === '--preview-prompt') {
      options.promptPreviewId = args[++index];
      if (!options.promptPreviewId) {
        throw new Error('--preview-prompt requires a recipe id.');
      }
    } else if (argument === '--regenerate-before') {
      const value = args[++index];
      const date = new Date(value ?? '');
      if (!value || Number.isNaN(date.getTime())) {
        throw new Error('--regenerate-before requires a date, e.g. 2026-12-01.');
      }
      options.regenerateBefore = date;
    } else if (argument === '--limit') {
      options.limit = parseLimit(args[++index]);
    } else if (argument.startsWith('--limit=')) {
      options.limit = parseLimit(argument.slice('--limit='.length));
    } else {
      throw new Error(`Unknown option: ${argument}`);
    }
  }

  const exclusiveModes = [options.dryRun, options.syncOnly, options.promptPreviewId !== undefined];
  if (exclusiveModes.filter(Boolean).length > 1) {
    throw new Error('--dry-run, --sync-only and --preview-prompt are mutually exclusive.');
  }
  return options;
}

function parseLimit(value) {
  const limit = Number(value);
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new Error('--limit must be a positive integer.');
  }
  return limit;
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

async function findExistingImages(recipes) {
  const files = await readdir(imagesDirectory);
  const byId = new Map();

  for (const filename of files) {
    const extension = path.extname(filename).toLowerCase();
    if (!allowedImageExtensions.has(extension)) continue;

    const id = path.basename(filename, path.extname(filename)).toUpperCase();
    // A fresh JPEG next to its converted WebP (scripts/convert-new-media.py) is not an error:
    // the WebP wins. Any other duplicate is.
    const previous = byId.get(id);
    if (previous && ![previous, filename].every((name) => /\.(jpe?g|webp)$/i.test(name))) {
      throw new Error(`Multiple image files match recipe id ${id}.`);
    }
    if (!previous || extension === '.webp') byId.set(id, filename);
  }

  return new Map(
    recipes.flatMap((recipe) => {
      const filename = byId.get(recipe.id.toUpperCase());
      return filename ? [[recipe.id, filename]] : [];
    }),
  );
}

async function writeImageRegistry(recipes, existingImages) {
  const recipeEntries = [];

  for (const recipe of recipes) {
    const filename = existingImages.get(recipe.id);
    if (!filename) continue;

    const relativePath = path
      .relative(path.dirname(registryPath), path.join(imagesDirectory, filename))
      .split(path.sep)
      .join('/');
    recipeEntries.push(
      `  ${JSON.stringify(recipe.id)}: require(${JSON.stringify(relativePath)}),`,
    );
  }

  const contents = [
    '// Generated by scripts/generate-meal-images.mjs. Do not edit by hand.',
    'declare const require: (path: string) => number;',
    '',
    'export const mealImages: Record<string, number> = {',
    ...recipeEntries,
    '};',
    '',
  ].join('\n');

  await writeFile(registryPath, contents, 'utf8');
}

async function loadCuratedPrompts() {
  try {
    const rows = JSON.parse(await readFile(promptsPath, 'utf8'));
    return new Map(
      rows
        .filter((row) => typeof row?.id === 'string' && typeof row.prompt === 'string')
        .map((row) => [row.id, row.prompt.slice(0, 2048)]),
    );
  } catch (error) {
    if (error.code === 'ENOENT') return new Map();
    throw new Error(`Could not read ${promptsPath}: ${error.message}`);
  }
}

function createPrompt(recipe) {
  const curated = curatedPrompts.get(recipe.id);
  if (curated) return curated;
  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients.flatMap((section) => (Array.isArray(section.items) ? section.items : []))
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
  const ingredientText = ingredients.join(', ').replace(/\s+/g, ' ').trim();
  const preparationText = preparation.join(' ').replace(/\s+/g, ' ').trim();
  const opening = `Photorealistic cookbook photo of "${recipe.title}", a vegetarian dish.`;
  const closing =
    ' Use the ingredients as the primary visual reference. Show the finished dish on one simple ceramic plate; reflect only visible cooking techniques from the preparation, not written instructions. Natural soft light, realistic appetizing textures, warm neutral background, square overhead composition. No people, text, logos, watermarks, or collage.';
  const ingredientLabel = ingredientText ? ' Ingredients: ' : '';
  const preparationLabel = preparationText ? ' Preparation: ' : '';
  const contentBudget = Math.max(
    0,
    2048 -
      opening.length -
      closing.length -
      ingredientLabel.length -
      preparationLabel.length -
      Number(Boolean(ingredientText)) -
      Number(Boolean(preparationText)),
  );
  const ingredientBudget = Math.min(
    ingredientText.length,
    Math.floor(contentBudget * (preparationText ? 0.7 : 1)),
  );
  const preparationBudget = Math.min(
    preparationText.length,
    Math.floor(contentBudget * (ingredientText ? 0.3 : 1)),
  );

  const truncate = (text, length) =>
    length <= 0
      ? ''
      : text.length <= length
        ? text
        : `${text.slice(0, length - 1).trimEnd()}…`;

  const prompt = `${opening}${ingredientText ? `${ingredientLabel}${truncate(ingredientText, ingredientBudget)}.` : ''}${preparationText ? `${preparationLabel}${truncate(preparationText, preparationBudget)}.` : ''}${closing}`;
  if (prompt.length > 2048) {
    throw new Error(`Prompt for ${recipe.id} exceeds the model's 2,048-character limit.`);
  }
  return prompt;
}

async function requestImage(recipe, accountId, apiToken) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${cloudflareModel}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt: createPrompt(recipe), steps: 4 }),
  });
  const responseBody = await response.text();
  let payload;

  try {
    payload = JSON.parse(responseBody);
  } catch {
    throw new Error(`Cloudflare returned a non-JSON response (HTTP ${response.status}).`);
  }

  if (!response.ok || payload.success === false) {
    const detail = Array.isArray(payload.errors)
      ? payload.errors.map((error) => error.message ?? JSON.stringify(error)).join('; ')
      : response.statusText;
    const quotaHint =
      response.status === 429 || response.status === 402
        ? ' Check the daily Workers AI quota or billing, then rerun the script to resume.'
        : '';
    throw new Error(
      `Image generation failed for ${recipe.id} (HTTP ${response.status}): ${detail}.${quotaHint}`,
    );
  }

  const encodedImage = payload.result?.image;
  if (typeof encodedImage !== 'string' || !encodedImage) {
    throw new Error(`Cloudflare returned no image for recipe ${recipe.id}.`);
  }

  const base64 = encodedImage.replace(/^data:image\/jpeg;base64,/, '');
  const image = Buffer.from(base64, 'base64');
  if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8) {
    throw new Error(`Cloudflare returned invalid JPEG data for recipe ${recipe.id}.`);
  }
  return image;
}

async function saveImage(filename, image) {
  const destination = path.join(imagesDirectory, filename);
  const temporary = `${destination}.${process.pid}.tmp`;
  await writeFile(temporary, image, { flag: 'wx' });
  await rename(temporary, destination);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const recipes = readRecipes(JSON.parse(await readFile(recipesPath, 'utf8')));
  curatedPrompts = await loadCuratedPrompts();
  if (options.promptPreviewId !== undefined) {
    const recipe = recipes.find((item) => item.id === options.promptPreviewId);
    if (!recipe) throw new Error(`Recipe not found: ${options.promptPreviewId}`);
    console.log(createPrompt(recipe));
    return;
  }

  const existingImages = await findExistingImages(recipes);
  const staleIds = new Set();
  if (options.regenerateBefore) {
    for (const [id, filename] of existingImages) {
      const { mtimeMs } = await stat(path.join(imagesDirectory, filename));
      if (mtimeMs < options.regenerateBefore.getTime()) staleIds.add(id);
    }
  }
  const missingRecipes = recipes.filter(
    (recipe) => !existingImages.has(recipe.id) || staleIds.has(recipe.id),
  );

  if (options.dryRun) {
    console.log(
      `${recipes.length} recipes; ${existingImages.size} images found; ${missingRecipes.length} images to generate` +
        `${options.regenerateBefore ? ` (${staleIds.size} replacing older images)` : ''}; ` +
        `${curatedPrompts.size} curated prompts loaded.`,
    );
    return;
  }

  if (options.syncOnly) {
    await writeImageRegistry(recipes, existingImages);
    console.log(`Image registry updated with ${existingImages.size} existing images.`);
    return;
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) {
    throw new Error(
      'Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN before generating images.',
    );
  }

  const batch = missingRecipes.slice(0, options.limit ?? defaultBatchSize);
  await writeImageRegistry(recipes, existingImages);
  console.log(
    `Generating ${batch.length} of ${missingRecipes.length} missing recipe images with FLUX.1 Schnell.`,
  );

  for (const [index, recipe] of batch.entries()) {
    const filename = `${recipe.id}.jpg`;
    const image = await requestImage(recipe, accountId, apiToken);
    await saveImage(filename, image);
    const previous = existingImages.get(recipe.id);
    if (previous && previous !== filename) await unlink(path.join(imagesDirectory, previous));
    existingImages.set(recipe.id, filename);
    await writeImageRegistry(recipes, existingImages);
    console.log(`[${index + 1}/${batch.length}] Saved ${filename}`);
  }

  console.log(`Done. ${existingImages.size} recipe images are now available to the app.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
