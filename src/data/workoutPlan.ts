import type { ChecklistItem, ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import { DAILY_WORKOUTS } from '@/data/workoutDaily';
import { longVideos } from '@/data/workoutVideos';
import { parseDate } from '@/utils/dates';

/** The short exercises are filtered by the same four kinds as the plan: `workout_strength` → `strength`. */
export const groupOf = (item: ChecklistItem) => item.prefix.replace('workout_', '').replace('flexibility', 'stretch');

/** Where the video chosen for a kind on a given day is stored (with `dailyKey`). */
export const pickPrefix = (item: ChecklistItem) => `workout_pick_${item.prefix}`;

/** The suggestion: a different video each day, the same one all day. */
function videoOfDay(videos: ChecklistVideo[], date: string): ChecklistVideo {
  const day = parseDate(date);
  const number = Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000);
  return videos[number % videos.length];
}

/** What can be chosen for a kind (the suggestions first, then every other long video) and the video of that day. */
export function planFor(item: ChecklistItem, date: string, pickedId: string) {
  const daily = DAILY_WORKOUTS[item.prefix].flatMap((id) => item.videos.filter((v) => v.id === id));
  const choices = [...daily, ...longVideos.filter((v) => v.group === groupOf(item) && !daily.some((d) => d.id === v.id))];
  return { choices, video: choices.find((v) => v.id === pickedId) ?? videoOfDay(daily, date) };
}
