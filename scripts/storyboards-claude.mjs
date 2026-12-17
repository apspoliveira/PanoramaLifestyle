// Helper for writing video storyboards with Claude (in a Claude Code session)
// instead of the Gemini API. Same format and rules as build-video-storyboards.mjs.
//
//   node scripts/storyboards-claude.mjs export --count 10 [--out file.txt]
//       Writes the next recipes that need a storyboard (missing ones first, then
//       old ones without a "model") as compact text for Claude to read.
//   node scripts/storyboards-claude.mjs merge file.json [--model claude-opus-5-5]
//       Validates an array of {id, title_en, preparation_en, shots} and merges it
//       into assets/data/video-storyboards.json (recipe order is kept).
//   node scripts/storyboards-claude.mjs status
import { readFile, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const recipesPath = path.join(root, 'assets', 'data', 'recipes.json');
const outputPath = path.join(root, 'assets', 'data', 'video-storyboards.json');

const readJson = async (file) => JSON.parse((await readFile(file, 'utf8')).replace(/^﻿/, ''));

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

const ingredientList = (recipe) =>
  (recipe.ingredients ?? []).flatMap((group) => group.items ?? []).map(String);

async function load() {
  const recipes = await readJson(recipesPath);
  const existing = existsSync(outputPath) ? await readJson(outputPath) : [];
  return { recipes, byId: new Map(existing.map((row) => [row.id, row])) };
}

function todoList(recipes, byId) {
  const missing = recipes.filter((recipe) => !byId.has(recipe.id));
  const old = recipes.filter((recipe) => byId.has(recipe.id) && !byId.get(recipe.id).model);
  return [...missing, ...old];
}

async function save(recipes, byId) {
  const rows = recipes.filter((recipe) => byId.has(recipe.id)).map((recipe) => byId.get(recipe.id));
  const temporary = `${outputPath}.tmp`;
  await writeFile(temporary, `${JSON.stringify(rows, null, 2)}\n`);
  await rename(temporary, outputPath);
}

function option(args, name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const { recipes, byId } = await load();

  if (command === 'status') {
    const todo = todoList(recipes, byId);
    const missing = recipes.filter((recipe) => !byId.has(recipe.id)).length;
    console.log(`${recipes.length} recipes; ${byId.size} storyboards; ${missing} missing; ${todo.length - missing} old without model; ${todo.length} to write.`);
    return;
  }

  if (command === 'export') {
    const count = Number(option(args, '--count', 10));
    const skip = Number(option(args, '--skip', 0));
    const batch = todoList(recipes, byId).slice(skip, skip + count);
    const text = batch.map((recipe) => [
      `### ${recipe.id}`,
      `Title: ${recipe.title}`,
      `Ingredients:\n${ingredientList(recipe).map((item) => `- ${item}`).join('\n') || '(none listed)'}`,
      `Preparation:\n${preparationSteps(recipe).map((step, i) => `${i + 1}. ${step}`).join('\n') || '(none)'}`,
    ].join('\n')).join('\n\n');
    const out = option(args, '--out');
    if (out) await writeFile(out, `${text}\n`);
    else console.log(text);
    console.error(`${batch.length} recipes exported.`);
    return;
  }

  if (command === 'merge') {
    const file = args.find((arg) => !arg.startsWith('--') && arg !== option(args, '--model'));
    const model = option(args, '--model', 'claude-opus-5-5');
    const rows = await readJson(file);
    const known = new Set(recipes.map((recipe) => recipe.id));
    let merged = 0;
    for (const row of rows) {
      const problems = [];
      if (!known.has(row.id)) problems.push('unknown id');
      if (!row.title_en?.trim()) problems.push('no title_en');
      if (!Array.isArray(row.preparation_en) || !row.preparation_en.length) problems.push('no preparation_en');
      const shots = (row.shots ?? []).filter((shot) => shot?.prompt?.trim() && shot?.step?.trim());
      if (shots.length < 5 || shots.length > 7) problems.push(`${shots.length} shots`);
      if (problems.length) {
        console.log(`Skipped ${row.id}: ${problems.join(', ')}`);
        continue;
      }
      byId.set(row.id, {
        id: row.id,
        model,
        title_en: row.title_en.trim(),
        preparation_en: row.preparation_en.map((step) => String(step).trim()),
        shots: shots.map((shot) => ({ step: shot.step.trim(), prompt: shot.prompt.trim() })),
      });
      merged += 1;
    }
    await save(recipes, byId);
    console.log(`Merged ${merged} of ${rows.length}. ${todoList(recipes, byId).length} still to write.`);
    return;
  }

  throw new Error('Usage: storyboards-claude.mjs status | export --count N [--skip N] [--out file] | merge file.json [--model name]');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
