import type { SectionId } from '@/theme';

/** Storage prefixes of each pillar's daily checkboxes (same keys the checklist screens write). */
export const HABIT_PREFIXES: Record<SectionId, string[]> = {
  home: [],
  talks: [],
  settings: [],
  nutrition: ['nutrition_fruit_veg', 'nutrition_whole_grains', 'nutrition_legumes', 'nutrition_nuts', 'nutrition_limit_processed'],
  workout: ['workout_strength', 'workout_cardio', 'workout_flexibility'],
  water: ['water_hydro'],
  sun: [],
  air: ['air_fresh', 'air_vent', 'air_deep', 'air_clean'],
  temperance: ['temp_subst', 'temp_caff', 'temp_bal', 'temp_self'],
  rest: ['rest_hours', 'rest_screens', 'rest_sched', 'rest_env', 'rest_dinner'],
  trust: ['trust_prayer', 'trust_medit', 'trust_gratitude', 'trust_rest'],
};

/** Every habit except the exercise ones, which have their own tile on the home summary. */
export const OTHER_HABITS: string[] = Object.entries(HABIT_PREFIXES)
  .filter(([section]) => section !== 'workout')
  .flatMap(([, prefixes]) => prefixes);
