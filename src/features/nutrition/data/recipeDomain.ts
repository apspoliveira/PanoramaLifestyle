import type { MealPlan, MealPlanDay, Recipe } from './types';

export function findRecipeById(
  recipes: readonly Recipe[],
  id: string | undefined,
): Recipe | undefined {
  return id ? recipes.find((recipe) => recipe.id === id) : undefined;
}

/** Selects the month's entry using the original Android app's day-wrap rule. */
export function mealPlanForDate(
  mealPlan: MealPlan,
  date: Date,
): MealPlanDay | undefined {
  const days = mealPlan[String(date.getMonth() + 1)];
  if (!days?.length) return undefined;
  return days[(date.getDate() - 1) % days.length];
}
