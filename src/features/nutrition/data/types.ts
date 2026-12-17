export interface IngredientSection {
  title?: string;
  items: string[];
}

export type PreparationBlock =
  | { type: 'paragraph'; label?: string; text: string }
  | { type: 'orderedList'; steps: string[] };

export interface PreparationSection {
  title?: string;
  blocks: PreparationBlock[];
}

export interface Recipe {
  id: string;
  title: string;
  ingredients: IngredientSection[];
  preparation: PreparationSection[];
  slots: string[];
  months: number[];
}

export interface MealPlanDay {
  day: number;
  breakfast: string;
  lunch: string;
  dinner: string;
}

export type MealPlan = Record<string, MealPlanDay[]>;
