import { ChecklistScreen } from '@/components/wellness/ChecklistScreen';
import { WORKOUT_HINTS, WORKOUT_ITEMS } from '@/data/workoutItems';

/** Exercise as a talks topic: the four habits and all their videos, with the length on each video, a daily order and numbered repeats. */
export default function TalksWorkoutScreen() {
  return <ChecklistScreen section="workout" hintKeys={WORKOUT_HINTS} hintVariant="light" items={WORKOUT_ITEMS} videoDetails dailyPlaylist />;
}
