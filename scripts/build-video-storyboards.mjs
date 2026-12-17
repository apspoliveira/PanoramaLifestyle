// Builds an English video storyboard for every recipe from its Portuguese
// preparation steps, using the Gemini API (free tier), and saves it to
// assets/data/video-storyboards.json. Each storyboard has 5-7 shots that follow
// the preparation in order and end on the finished dish; the video generator
// turns every shot into a 4-5 s clip and joins them into a 20-30 s video.
//
// Usage:
//   npm.cmd run build:video-storyboards -- --limit 3     (test)
//   npm.cmd run build:video-storyboards                  (all missing; resumable)
//   npm.cmd run build:video-storyboards -- --redo PT_ID  (rebuild one recipe)
//
// Needs GEMINI_API_KEY in .env.local. Recipes whose storyboard was made by one of
// the configured models are skipped, so rerun it after a quota error to continue.
// Storyboards made by another (older, "lite") model are rebuilt, in recipe order,
// so the video generator (which also follows recipe order) gets the better ones first.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const recipesPath = path.join(root, 'assets', 'data', 'recipes.json');
const outputPath = process.env.STORYBOARDS_OUTPUT || path.join(root, 'assets', 'data', 'video-storyboards.json');
// Each model has its own free daily quota; on a daily-quota error the next one is used.
const models = (process.env.GEMINI_MODEL ||
  'gemini-3.8-flash,gemini-3.5-flash,gemini-3-flash-preview,gemini-flash-latest')
  .split(',').map((name) => name.trim()).filter(Boolean);
let modelIndex = 0;
const endpoint = () =>
  `https://generativelanguage.googleapis.com/v1beta/models/${models[modelIndex]}:generateContent`;

class DailyQuotaError extends Error {}
class ModelBusyError extends Error {}

function parseArguments(args) {
  const options = { limit: Infinity, redo: new Set(), delayMs: 4500 };
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--limit') options.limit = Number(args[++i]);
    else if (args[i] === '--redo') options.redo.add(args[++i]);
    else if (args[i] === '--delay-ms') options.delayMs = Number(args[++i]);
    else throw new Error(`Unknown option: ${args[i]}`);
  }
  if (!(options.limit > 0)) throw new Error('--limit must be a positive number.');
  return options;
}

function preparationSteps(recipe) {
  const steps = [];
  for (const section of recipe.preparation ?? []) {
    for (const block of section.blocks ?? []) {
      if (Array.isArray(block.items)) steps.push(...block.items);
      else if (block.text?.trim()) steps.push(block.text);
    }
  }
  return steps.map((step) => String(step).trim()).filter(Boolean);
}

function ingredientList(recipe) {
  return (recipe.ingredients ?? []).flatMap((group) => group.items ?? []).map(String);
}

const INSTRUCTIONS = `You write storyboards for short, realistic cooking videos of vegetarian recipes.
The recipe is in Portuguese. Translate it faithfully into English and turn it into a storyboard.

Rules:
- "preparation_en": a faithful English translation of every preparation step, in order (one string per step).
  If the recipe has no preparation steps, write short plausible steps from the title and ingredients.
- "shots": 5 to 7 shots that follow the preparation in order. Merge minor steps and split long ones so
  the whole recipe is covered. The last shot always shows the finished dish being served or plated.
- Each shot "prompt" is one self-contained visual description in English (35-70 words) for a text-to-video
  model that sees only that sentence: name the ingredients and cookware actually visible, the single main
  action (chopping, stirring, pouring, roasting in the oven, blending...), close-up framing, a bright home
  kitchen, natural light, realistic food textures. Describe hands only as "hands". No text, no on-screen
  words, no people's faces, no meat, fish or seafood. Do not mention times, temperatures or quantities as
  numbers; show them visually instead (e.g. "golden roasted", "simmering gently").
- Keep the cookware, surface and lighting consistent across shots of the same recipe.
- "step" is a short English caption (max 12 words) of what the shot shows.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    title_en: { type: 'STRING' },
    preparation_en: { type: 'ARRAY', items: { type: 'STRING' } },
    shots: {
      type: 'ARRAY',
      minItems: 5,
      maxItems: 7,
      items: {
        type: 'OBJECT',
        properties: { step: { type: 'STRING' }, prompt: { type: 'STRING' } },
        required: ['step', 'prompt'],
      },
    },
  },
  required: ['title_en', 'preparation_en', 'shots'],
};

async function requestStoryboard(recipe, apiKey) {
  const recipeText = [
    `Title: ${recipe.title}`,
    `Ingredients:\n${ingredientList(recipe).map((item) => `- ${item}`).join('\n') || '(none listed)'}`,
    `Preparation:\n${preparationSteps(recipe).map((step, i) => `${i + 1}. ${step}`).join('\n') || '(none)'}`,
  ].join('\n\n');

  let busy = 0;
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const response = await fetch(endpoint(), {
      signal: AbortSignal.timeout(180000),
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
        contents: [{ role: 'user', parts: [{ text: recipeText }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
        },
      }),
    }).catch((error) => {
      console.log(`  Network error (${error.cause?.code ?? error.name}); retrying in 30s...`);
      return null;
    });
    if (!response) {
      await new Promise((resolve) => setTimeout(resolve, 30000));
      attempt -= 1; // network failures do not count as attempts
      continue;
    }
    if (response.status === 429 || response.status >= 500) {
      const body = await response.text();
      if (/per ?day|PerDay|free_tier_requests/i.test(body)) throw new DailyQuotaError(models[modelIndex]);
      busy += 1;
      if (busy >= 3) throw new ModelBusyError(models[modelIndex]);
      const wait = 15000 * attempt;
      console.log(`  Gemini ${response.status}; retrying in ${wait / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, wait));
      continue;
    }
    if (!response.ok) throw new Error(`Gemini ${response.status}: ${(await response.text()).slice(0, 400)}`);
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
    const storyboard = JSON.parse(text);
    const shots = (storyboard.shots ?? []).filter((shot) => shot?.prompt?.trim());
    if (shots.length < 5 || shots.length > 7) {
      console.log(`  Got ${shots.length} shots; asking again.`);
      continue;
    }
    return {
      id: recipe.id,
      model: models[modelIndex],
      title_en: storyboard.title_en,
      preparation_en: storyboard.preparation_en,
      shots: shots.map((shot) => ({ step: shot.step.trim(), prompt: shot.prompt.trim() })),
    };
  }
  throw new Error(`Could not get a valid storyboard for ${recipe.id}.`);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Set GEMINI_API_KEY in .env.local.');

  const recipes = JSON.parse((await readFile(recipesPath, 'utf8')).replace(/^﻿/, ''));
  const existing = existsSync(outputPath)
    ? JSON.parse(await readFile(outputPath, 'utf8'))
    : [];
  const byId = new Map(existing.map((row) => [row.id, row]));
  // Storyboards written with Claude (scripts/storyboards-claude.mjs) are kept too.
  const current = (row) => row && (models.includes(row.model) || /^claude/.test(row.model ?? ''));
  const todo = recipes.filter((recipe) => !current(byId.get(recipe.id)) || options.redo.has(recipe.id));
  console.log(`${recipes.length} recipes; ${byId.size} storyboards; ${todo.length} to build with ${models.join(', ')}.`);

  const save = async () => {
    const rows = recipes.filter((recipe) => byId.has(recipe.id)).map((recipe) => byId.get(recipe.id));
    const temporary = `${outputPath}.tmp`;
    await writeFile(temporary, `${JSON.stringify(rows, null, 2)}\n`);
    await rename(temporary, outputPath);
  };

  let done = 0;
  const exhausted = new Set();
  for (const recipe of todo.slice(0, options.limit)) {
    let storyboard;
    for (;;) {
      try {
        storyboard = await requestStoryboard(recipe, apiKey);
        break;
      } catch (error) {
        if (error instanceof DailyQuotaError) {
          exhausted.add(modelIndex);
          if (exhausted.size >= models.length) {
            throw new Error('The daily free Gemini quota of every model is used up; run again tomorrow.');
          }
        } else if (!(error instanceof ModelBusyError)) {
          throw error;
        }
        const previous = modelIndex;
        do modelIndex = (modelIndex + 1) % models.length;
        while (exhausted.has(modelIndex));
        if (modelIndex <= previous) {
          console.log('  Every available model is busy; waiting 2 minutes...');
          await new Promise((resolve) => setTimeout(resolve, 120000));
        }
        const reason = error instanceof DailyQuotaError ? 'daily quota reached' : 'overloaded';
        console.log(`${error.message} ${reason}; switching to ${models[modelIndex]}.`);
      }
    }
    byId.set(recipe.id, storyboard);
    await save();
    done += 1;
    console.log(`[${done}] ${recipe.id}: ${storyboard.shots.length} shots`);
    await new Promise((resolve) => setTimeout(resolve, options.delayMs));
  }
  console.log(`Done. ${byId.size} of ${recipes.length} recipes have a storyboard.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
