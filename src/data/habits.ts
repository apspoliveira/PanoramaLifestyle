import type { SectionId } from '@/theme';

/** Storage prefixes of each pillar's daily items, ticked by watching a video (same keys the checklist screens write). */
export const HABIT_PREFIXES: Record<SectionId, string[]> = {
  home: [],
  talks: [],
  settings: [],
  nutrition: ['nutrition_fruit_veg', 'nutrition_whole_grains', 'nutrition_legumes', 'nutrition_limit_processed'],
  workout: ['workout_strength', 'workout_cardio', 'workout_flexibility', 'workout_light', 'workout_info'],
  water: ['water_video_importance', 'water_video_amount', 'water_video_body', 'water_hydro'],
  sun: ['sun_video_benefits', 'sun_video_vitd', 'sun_video_mood', 'sun_video_care'],
  air: ['air_fresh', 'air_vent', 'air_deep', 'air_clean'],
  temperance: ['temp_subst', 'temp_caff', 'temp_bal', 'temp_self'],
  rest: ['rest_hours', 'rest_screens', 'rest_sched', 'rest_env'],
  trust: ['trust_prayer', 'trust_medit', 'trust_gratitude', 'trust_rest'],
};

/** Every daily habit of every pillar. */
export const ALL_HABITS: string[] = Object.values(HABIT_PREFIXES).flat();
