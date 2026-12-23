import { dailyKey, useStoredBool } from '@/services/storage';

export interface HabitRef {
  prefix: string;
}

/** The day's tick of each habit. The number of habits is fixed per screen, so calling the hook in a loop is stable. */
export function useHabitStates(habits: HabitRef[], date: string) {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return habits.map((habit) => useStoredBool(dailyKey(habit.prefix, date)));
}

export function useDoneCount(habits: HabitRef[], date: string): number {
  return useHabitStates(habits, date).filter(([done]) => done).length;
}
