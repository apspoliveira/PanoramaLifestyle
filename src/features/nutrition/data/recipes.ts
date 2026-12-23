import mealPlanJson from '../../../../assets/data/meal_plan.json';
import recipesJson from '../../../../assets/data/recipes.json';
import { findRecipeById, mealPlanForDate } from './recipeDomain';
import type {
  IngredientSection,
  MealPlan,
  MealPlanDay,
  PreparationBlock,
  PreparationSection,
  Recipe,
} from './types';

export type {
  IngredientSection,
  MealPlan,
  MealPlanDay,
  PreparationBlock,
  PreparationSection,
  Recipe,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(path: string, expected: string): never {
  throw new Error(`Invalid nutrition data at ${path}: expected ${expected}.`);
}

function readString(value: unknown, path: string): string {
  if (typeof value !== 'string') return fail(path, 'a string');
  return value;
}

function readNonEmptyString(value: unknown, path: string): string {
  const text = readString(value, path);
  if (!text.trim()) return fail(path, 'a non-empty string');
  return text;
}

function readStringArray(value: unknown, path: string): string[] {
  if (!Array.isArray(value)) return fail(path, 'an array of strings');
  return value.map((item, index) => readString(item, `${path}[${index}]`));
}

function readNonEmptyStringArray(value: unknown, path: string): string[] {
  if (!Array.isArray(value)) return fail(path, 'an array of non-empty strings');
  return value.map((item, index) => readNonEmptyString(item, `${path}[${index}]`));
}

function readOptionalString(
  record: Record<string, unknown>,
  key: string,
  path: string,
): string | undefined {
  if (record[key] === undefined) return undefined;
  return readString(record[key], `${path}.${key}`);
}

function readIngredientSection(value: unknown, path: string): IngredientSection {
  if (!isRecord(value)) return fail(path, 'an ingredient section object');
  const title = readOptionalString(value, 'title', path);
  return {
    ...(title === undefined ? {} : { title }),
    items: readStringArray(value.items, `${path}.items`),
  };
}

function readPreparationBlock(value: unknown, path: string): PreparationBlock {
  if (!isRecord(value)) return fail(path, 'a preparation block object');
  const type = readString(value.type, `${path}.type`);

  if (type === 'paragraph') {
    const label = readOptionalString(value, 'label', path);
    return {
      type,
      ...(label === undefined ? {} : { label }),
      text: readString(value.text, `${path}.text`),
    };
  }

  if (type === 'orderedList') {
    return { type, steps: readStringArray(value.steps, `${path}.steps`) };
  }

  return fail(`${path}.type`, '"paragraph" or "orderedList"');
}

function readPreparationSection(value: unknown, path: string): PreparationSection {
  if (!isRecord(value)) return fail(path, 'a preparation section object');
  const title = readOptionalString(value, 'title', path);
  if (!Array.isArray(value.blocks)) return fail(`${path}.blocks`, 'an array');
  return {
    ...(title === undefined ? {} : { title }),
    blocks: value.blocks.map((block, index) =>
      readPreparationBlock(block, `${path}.blocks[${index}]`),
    ),
  };
}

function readRecipe(value: unknown, index: number): Recipe {
  const path = `recipes[${index}]`;
  if (!isRecord(value)) return fail(path, 'a recipe object');
  if (!Array.isArray(value.ingredients)) return fail(`${path}.ingredients`, 'an array');
  if (!Array.isArray(value.preparation)) return fail(`${path}.preparation`, 'an array');
  if (!Array.isArray(value.slots)) return fail(`${path}.slots`, 'an array');
  if (!Array.isArray(value.months)) return fail(`${path}.months`, 'an array of month numbers');

  return {
    id: readNonEmptyString(value.id, `${path}.id`),
    title: readNonEmptyString(value.title, `${path}.title`),
    ingredients: value.ingredients.map((section, sectionIndex) =>
      readIngredientSection(section, `${path}.ingredients[${sectionIndex}]`),
    ),
    preparation: value.preparation.map((section, sectionIndex) =>
      readPreparationSection(section, `${path}.preparation[${sectionIndex}]`),
    ),
    slots: readNonEmptyStringArray(value.slots, `${path}.slots`),
    months: value.months.map((month, monthIndex) =>
      readPositiveInteger(month, `${path}.months[${monthIndex}]`, 12),
    ),
  };
}

export function validateRecipes(value: unknown): Recipe[] {
  if (!Array.isArray(value)) return fail('recipes', 'an array');
  const recipes = value.map(readRecipe);
  const recipeIds = new Set<string>();
  for (const [index, recipe] of recipes.entries()) {
    if (recipeIds.has(recipe.id)) {
      return fail(`recipes[${index}].id`, `a unique recipe id (duplicate "${recipe.id}")`);
    }
    recipeIds.add(recipe.id);
  }
  return recipes;
}

function readPositiveInteger(value: unknown, path: string, max: number): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > max
  ) {
    return fail(path, `an integer from 1 to ${max}`);
  }
  return value;
}

export function validateMealPlan(value: unknown, recipeIds: ReadonlySet<string>): MealPlan {
  if (!isRecord(value)) return fail('mealPlan', 'an object keyed by month number');
  const plan: MealPlan = {};

  for (const [monthKey, rawDays] of Object.entries(value)) {
    const month = Number(monthKey);
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return fail(`mealPlan.${monthKey}`, 'a month key from 1 to 12');
    }
    if (!Array.isArray(rawDays)) return fail(`mealPlan.${monthKey}`, 'an array of days');
    const maxDays = new Date(2024, month, 0).getDate();
    const daysSeen = new Set<number>();

    plan[monthKey] = rawDays.map((rawDay, index) => {
      const path = `mealPlan.${monthKey}[${index}]`;
      if (!isRecord(rawDay)) return fail(path, 'a meal-plan day object');
      const day = readPositiveInteger(rawDay.day, `${path}.day`, maxDays);
      if (daysSeen.has(day)) return fail(`${path}.day`, `a unique day number in month ${month}`);
      daysSeen.add(day);

      const recipeId = (slot: 'breakfast' | 'lunch' | 'dinner'): string => {
        const id = readNonEmptyString(rawDay[slot], `${path}.${slot}`);
        if (!recipeIds.has(id)) return fail(`${path}.${slot}`, `a known recipe id ("${id}")`);
        return id;
      };

      return {
        day,
        breakfast: recipeId('breakfast'),
        lunch: recipeId('lunch'),
        dinner: recipeId('dinner'),
      };
    });
  }

  for (let month = 1; month <= 12; month += 1) {
    if (!Object.prototype.hasOwnProperty.call(plan, String(month))) {
      return fail(`mealPlan.${month}`, 'a month entry');
    }
  }

  return plan;
}

const recipes = validateRecipes(recipesJson);
const mealPlan = validateMealPlan(
  mealPlanJson,
  new Set(recipes.map((recipe) => recipe.id)),
);

export const allRecipes: readonly Recipe[] = recipes;

export const recipeById = (id: string | undefined) => findRecipeById(recipes, id);

export function planFor(date: Date): MealPlanDay | undefined {
  return mealPlanForDate(mealPlan, date);
}
