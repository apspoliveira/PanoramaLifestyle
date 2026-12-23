const assert = require('node:assert/strict');
const test = require('node:test');
const { foldText, searchRecipes } = require('../node_modules/.cache/nutrition-tests/src/features/nutrition/data/recipeSearch.js');

const recipe = (title, ...items) => ({ title, ingredients: [{ items }] });
const list = [recipe('Sopa de abóbora', 'pão torrado'), recipe('Pão de centeio', 'centeio')];

test('ignores accents and case', () => {
  assert.equal(foldText('PÃO'), 'pao');
});

test('keeps the whole list for an empty query', () => {
  assert.equal(searchRecipes(list, '  ').length, 2);
});

test('puts title matches before ingredient matches', () => {
  assert.deepEqual(searchRecipes(list, 'pao').map((r) => r.title), ['Pão de centeio', 'Sopa de abóbora']);
});

test('requires every word', () => {
  assert.deepEqual(searchRecipes(list, 'sopa torrado').map((r) => r.title), ['Sopa de abóbora']);
  assert.deepEqual(searchRecipes(list, 'sopa centeio'), []);
});
