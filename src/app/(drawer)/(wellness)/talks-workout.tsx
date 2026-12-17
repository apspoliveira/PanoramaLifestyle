import { ChecklistScreen, type ChecklistItem, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';

const hintKeys: StringKey[] = [
  'workout_hint_1',
  'workout_hint_2',
  'workout_hint_3',
  'workout_hint_4',
  'workout_hint_5',
  'workout_hint_6',
];

const strengthVideos: ChecklistVideo[] = [
  // YouTube oEmbed returns 404 for this ID.
  { id: '3vS6-O7Yy8Y' },
  { id: 'UItWltVZZmE', title: '20 MIN FULL BODY WORKOUT - Beginner Version // No Equipment I Pamela Reif' },
];

const cardioVideos: ChecklistVideo[] = [
  { id: 'ml6cT4AZdqI', title: '30-Minute HIIT Cardio Workout with Warm Up - No Equipment at Home | SELF' },
  { id: 'gC_L9qAHVJ8', title: '30 minute fat burning home workout for beginners. Achievable, low impact results.' },
];

const flexibilityVideos: ChecklistVideo[] = [
  // YouTube oEmbed returns 404 for this ID.
  { id: 'Y6Z7H8p2Yt0' },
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
      hintKeys={hintKeys}
      hintIntervalMs={5500}
      hintVariant="light"
      sectionTitleKey="workout_section"
      items={checklistItems}
    />
  );
}
