import { WorkoutSummary } from '@/components/wellness/WorkoutTracker';
import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import { cardioVideos, flexibilityVideos, infoVideos, lightVideos, shortVideos, strengthVideos } from '@/data/workoutVideos';
import { ShortVideos } from '@/components/wellness/ShortVideos';
import type { StringKey } from '@/i18n/strings';

const hintKeys: StringKey[] = [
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

const checklistItems: ChecklistItem[] = [
  {
    prefix: 'workout_strength',
    labelKey: 'workout_strength_training',
    videos: strengthVideos,
  },
  {
    prefix: 'workout_cardio',
    labelKey: 'workout_cardio_exercise',
    videos: cardioVideos,
  },
  {
    prefix: 'workout_flexibility',
    labelKey: 'workout_flexibility_stretching',
    videos: flexibilityVideos,
  },
  {
    prefix: 'workout_light',
    labelKey: 'workout_light_activity',
    videos: lightVideos,
  },
  {
    prefix: 'workout_info',
    labelKey: 'workout_learn_more',
    videos: infoVideos,
  },
];

export default function WorkoutScreen() {
  return (
    <ChecklistScreen
      section="workout"
      habitSummary={false}
      header={<WorkoutSummary />}
      hintKeys={hintKeys}
      hintVariant="light"
      sectionTitleKey="videos_title"
      items={checklistItems}
      browse
      footer={<ShortVideos videos={shortVideos} />}
      tickable={false}
    />
  );
}
