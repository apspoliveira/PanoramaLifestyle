const assert = require('node:assert/strict');
const test = require('node:test');
const {
  planFor,
  recipeById,
  validateMealPlan,
  validateRecipes,
} = require('../node_modules/.cache/nutrition-tests/src/features/nutrition/data/recipes.js');
const { mealPlanForDate } = require('../node_modules/.cache/nutrition-tests/src/features/nutrition/data/recipeDomain.js');

test('returns undefined for an unknown or absent recipe id', () => {
  assert.equal(recipeById('missing'), undefined);
  assert.equal(recipeById(undefined), undefined);
});

test('rejects malformed recipe entries with a path-specific error', () => {
  assert.throws(
    () => validateRecipes([{ id: 42 }]),
    /recipes\[0\]\.ingredients: expected an array/,
  );
});

test('rejects meal-plan references that do not resolve to known recipes', () => {
  const plan = {
    '1': [{ day: 1, breakfast: 'missing', lunch: 'known', dinner: 'known' }],
  };

  assert.throws(
    () => validateMealPlan(plan, new Set(['known'])),
    /mealPlan\.1\[0\]\.breakfast: expected a known recipe id/,
  );
});

test('selects the matching day from the requested month using loaded production data', () => {
  const actual = planFor(new Date(2025, 0, 2));
  assert.equal(actual?.day, 2);
  assert.ok(recipeById(actual?.breakfast));
});

test('selects an entry from the requested month', () => {
  const plan = {
    '1': [
      { day: 1, breakfast: 'a', lunch: 'b', dinner: 'c' },
      { day: 2, breakfast: 'd', lunch: 'e', dinner: 'f' },
    ],
  };

  assert.equal(mealPlanForDate(plan, new Date(2025, 0, 2)), plan['1'][1]);
});

test('wraps dates using the meal-plan length and returns undefined for an empty month', () => {
  const plan = {
    '1': [{ day: 1, breakfast: 'a', lunch: 'b', dinner: 'c' }],
    '2': [],
  };

  assert.equal(mealPlanForDate(plan, new Date(2025, 0, 31)), plan['1'][0]);
  assert.equal(mealPlanForDate(plan, new Date(2025, 1, 1)), undefined);
});
