import { WorkoutDone, WorkoutSummary, WorkoutTracker } from '@/components/wellness/WorkoutTracker';
import { ChecklistScreen, type ChecklistItem, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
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

const strengthVideos: ChecklistVideo[] = [
  { id: 'UItWltVZZmE', title: '20 MIN FULL BODY WORKOUT - Beginner Version // No Equipment I Pamela Reif' },
];

const cardioVideos: ChecklistVideo[] = [
  { id: 'ml6cT4AZdqI', title: '30-Minute HIIT Cardio Workout with Warm Up - No Equipment at Home | SELF' },
  { id: 'gC_L9qAHVJ8', title: '30 minute fat burning home workout for beginners. Achievable, low impact results.' },
];

const flexibilityVideos: ChecklistVideo[] = [
  { id: 'L_xrDAtykMI', title: '15 Minute Beginner Stretch Flexibility Routine! (FOLLOW ALONG)' },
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
];

/** Exercise pillar opened from the talks hub; same checklist layout as Air, Rest and Trust. */
export default function TalksWorkoutScreen() {
  return (
    <ChecklistScreen
      section="workout"
      header={
        <>
          <WorkoutSummary />
          <WorkoutTracker />
        </>
      }
      footer={<WorkoutDone />}
      hintKeys={hintKeys}
      hintVariant="light"
      sectionTitleKey="workout_section"
      items={checklistItems}
    />
  );
}
