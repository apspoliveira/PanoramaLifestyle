import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Card, SectionTitle } from '@/components/ui';
import { activityKeys, WALK_GOAL } from '@/components/wellness/WorkoutTracker';
import { ALL_HABITS } from '@/data/habits';
import { useI18n } from '@/i18n';
import { dailyKey } from '@/services/storage';
import { sectionById } from '@/theme';
import { Type } from '@/typography';
import { formatDate } from '@/utils/dates';

const DAYS = 7;
/** Share of a day's bar earned by the movement goal; the tick boxes fill the rest. */
const MOVE_WEIGHT = 0.25;

interface Day {
  date: string;
  weekday: number;
  ratio: number;
  /** The day's exercise minutes reached the goal. */
  moved: boolean;
}

/** Share of habits done (ticks plus the movement goal) on each of the last 7 days, read in one storage call per refresh. */
async function loadWeek(): Promise<Day[]> {
  const now = new Date();
  const days: Day[] = [];
  for (let offset = DAYS - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    days.push({ date: formatDate(d), weekday: d.getDay(), ratio: 0, moved: false });
  }
  try {
    const keys = days.flatMap((day) => [
      ...ALL_HABITS.map((prefix) => dailyKey(prefix, day.date)),
      ...activityKeys(day.date),
    ]);
    const pairs = await AsyncStorage.multiGet(keys);
    const stored = new Map(pairs);
    for (const day of days) {
      const ticked = ALL_HABITS.filter((prefix) => stored.get(dailyKey(prefix, day.date)) === 'true').length;
      const minutes = activityKeys(day.date).reduce((sum, key) => sum + (Number(stored.get(key)) || 0), 0);
      day.moved = minutes >= WALK_GOAL;
      day.ratio = (ticked / ALL_HABITS.length) * (1 - MOVE_WEIGHT) + (day.moved ? MOVE_WEIGHT : 0);
    }
  } catch {
    // Storage failures leave the week empty.
  }
  return days;
}

/** Consecutive days with at least one habit or the movement goal, ending today (or yesterday while today is still empty). */
export function streakOf(days: Day[]): number {
  let index = days.length - 1;
  if (days[index].ratio === 0) index -= 1;
  let streak = 0;
  while (index >= 0 && days[index].ratio > 0) {
    streak += 1;
    index -= 1;
  }
  return streak;
}

export function WeekSummary({ titleColor }: { titleColor: string }) {
  const { t } = useI18n();
  const [days, setDays] = useState<Day[] | null>(null);
  const color = sectionById('talks').color;
  const moveColor = sectionById('workout').color;
  const weekdays = t('week_days').split(',');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadWeek().then((week) => active && setDays(week));
      return () => {
        active = false;
      };
    }, []),
  );

  if (!days) return null;
  const streak = streakOf(days);

  return (
    <>
      <SectionTitle color={titleColor}>{t('week_title')}</SectionTitle>
      <Card style={styles.card}>
        <View style={styles.row}>
          {days.map((day, index) => {
            const isToday = index === days.length - 1;
            return (
              <View
                key={day.date}
                style={styles.day}
                accessible
                aria-label={`${weekdays[day.weekday]}: ${Math.round(day.ratio * 100)}%${day.moved ? `, ${t('week_moved', WALK_GOAL)}` : ''}`}>
                <View style={styles.track}>
                  <View style={[styles.fill, { backgroundColor: color, height: `${Math.max(day.ratio, 0.04) * 100}%`, opacity: day.ratio === 0 ? 0.25 : 1 }]} />
                </View>
                <Text style={[styles.weekday, isToday && styles.today]}>{weekdays[day.weekday]}</Text>
                <MaterialIcons name="directions-run" size={16} color={moveColor} style={!day.moved && styles.hidden} />
              </View>
            );
          })}
        </View>
        <View style={styles.legend}>
          <MaterialIcons name="directions-run" size={16} color={moveColor} />
          <Text style={styles.weekday}>{t('week_moved', WALK_GOAL)}</Text>
        </View>
        <Text style={styles.streak}>{streak > 0 ? (streak === 1 ? t('week_streak_one') : t('week_streak', streak)) : t('week_streak_none')}</Text>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, gap: 12 },
  row: { flexDirection: 'row', gap: 8 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  track: { width: '100%', maxWidth: 40, height: 64, borderRadius: 8, backgroundColor: 'rgba(0, 0, 0, 0.06)', justifyContent: 'flex-end', overflow: 'hidden' },
  fill: { width: '100%', borderRadius: 8 },
  weekday: { ...Type.caption, color: '#49454F' },
  today: { color: '#1C1B1F', fontWeight: '700' },
  hidden: { opacity: 0 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streak: { ...Type.bodyStrong, color: '#1C1B1F' },
});
