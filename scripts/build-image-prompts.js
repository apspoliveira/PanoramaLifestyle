// Gera assets/data/image-prompts.{json,csv} a partir de recipes.json e das
// descrições visuais em inglês (scripts/image-descriptions.json).
// Uso: node scripts/build-image-prompts.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const recipes = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/recipes.json'), 'utf8'));
const descriptions = JSON.parse(fs.readFileSync(path.join(__dirname, 'image-descriptions.json'), 'utf8'));
const imagesDir = path.join(root, 'assets/images/meals');
const existing = new Set(
  fs.existsSync(imagesDir) ? fs.readdirSync(imagesDir).map((f) => path.parse(f).name) : [],
);

const SETTING = {
  breakfast: 'bright morning light, light linen tablecloth, fresh and airy breakfast table',
  lunch: 'soft natural daylight, light wooden table, fresh lunch setting',
  dinner: 'warm soft evening light, dark rustic wooden table, cozy dinner setting',
  snack: 'soft natural daylight, light stone countertop, casual snack setting',
};

// Algumas receitas (vegetarianas) levam ovo ou queijo, por isso não se exclui "egg".
const NEGATIVE =
  'meat, fish, seafood, text, letters, watermark, logo, people, hands, cutlery clutter, blurry, deformed, plastic-looking food, oversaturated';
const MJ_NO = 'meat, fish, seafood, text, watermark, logo, people, hands';

const missing = [];
const rows = recipes.map((r) => {
  const desc = descriptions[r.id];
  if (!desc) missing.push(r.id);
  const slot = (r.slots && r.slots[0]) || 'lunch';
  // A descrição do prato vem primeiro: o Midjourney usa o início do prompt no nome do ficheiro.
  const style =
    `${SETTING[slot] || SETTING.lunch}, professional vegetarian food photography, ` +
    '45-degree angle, shallow depth of field, appetizing, high detail, photorealistic';
  return {
    id: r.id,
    title: r.title,
    slot,
    filename: `${r.id}.jpg`,
    has_image: existing.has(r.id),
    prompt: `${desc || r.title}, ${style}, square 1:1 composition, no text`,
    negative_prompt: NEGATIVE,
    midjourney_prompt: `${desc || r.title}, ${style} --ar 1:1 --style raw --no ${MJ_NO}`,
    // Prompt curto em inglês para modelos de vídeo (Wan): o modelo segue melhor
    // uma cena simples do que o texto completo da receita.
    video_prompt:
      `A realistic close-up cooking video in a bright home kitchen: hands finishing and plating ${desc || r.title}. ` +
      'Gentle steam and fresh garnish being added, smooth slow camera push-in, ' +
      `${SETTING[slot] || SETTING.lunch}, natural light, realistic food textures, ends on the finished dish, no text`,
  };
});

if (missing.length) {
  console.error(`Faltam descrições para ${missing.length} receitas:\n${missing.join('\n')}`);
  process.exit(1);
}

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;
const cols = ['id', 'title', 'slot', 'filename', 'has_image', 'prompt', 'negative_prompt', 'midjourney_prompt', 'video_prompt'];
const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\r\n');

fs.writeFileSync(path.join(root, 'assets/data/image-prompts.json'), JSON.stringify(rows, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'assets/data/image-prompts.csv'), '﻿' + csv + '\r\n');
console.log(`${rows.length} prompts gerados (${rows.filter((r) => !r.has_image).length} sem imagem).`);
