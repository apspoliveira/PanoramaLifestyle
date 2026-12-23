import type { ChecklistItem } from '@/components/wellness/ChecklistScreen';
import { cardioVideos, flexibilityVideos, lightVideos, strengthVideos } from '@/data/workoutVideos';
import type { StringKey } from '@/i18n/strings';

/** The four kinds of exercise, shared by the Exercício tab and its topic screen under Conversas. */
export const WORKOUT_HINTS: StringKey[] = [
  'workout_hint_1',
  'workout_hint_2',
  'workout_hint_3',
  'workout_hint_4',
  'workout_hint_5',
  'workout_hint_6',
  'workout_hint_7',
  'workout_hint_8',
  'workout_hint_9',
  'workout_hint_10',
  'workout_hint_11',
];

export const WORKOUT_ITEMS: ChecklistItem[] = [
  {
    prefix: 'workout_strength',
    tabKey: 'workout_tab_strength',
    icon: 'fitness-center',
    labelKey: 'workout_strength_training',
    videos: strengthVideos,
  },
  {
    prefix: 'workout_cardio',
    tabKey: 'workout_tab_cardio',
    icon: 'directions-walk',
    labelKey: 'workout_cardio_exercise',
    videos: cardioVideos,
  },
  {
    prefix: 'workout_flexibility',
    tabKey: 'workout_tab_stretch',
    icon: 'accessibility-new',
    labelKey: 'workout_flexibility_stretching',
    videos: flexibilityVideos,
  },
  {
    prefix: 'workout_light',
    tabKey: 'workout_tab_light',
    icon: 'chair',
    labelKey: 'workout_light_activity',
    videos: lightVideos,
  },
];
