import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Card, SectionTitle } from '@/components/ui';
import { HABIT_PREFIXES } from '@/data/habits';
import { useI18n } from '@/i18n';
import { dailyKey } from '@/services/storage';
import { sectionById } from '@/theme';
import { Type } from '@/typography';
import { formatDate } from '@/utils/dates';

const ALL_HABITS = Object.values(HABIT_PREFIXES).flat();
const DAYS = 7;

interface Day {
  date: string;
  weekday: number;
  ratio: number;
}

/** Share of habits ticked on each of the last 7 days, read in one storage call per refresh. */
async function loadWeek(): Promise<Day[]> {
  const now = new Date();
  const days: Day[] = [];
  for (let offset = DAYS - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    days.push({ date: formatDate(d), weekday: d.getDay(), ratio: 0 });
  }
  try {
    const keys = days.flatMap((day) => ALL_HABITS.map((prefix) => dailyKey(prefix, day.date)));
    const pairs = await AsyncStorage.multiGet(keys);
    const done = new Map(pairs.map(([key, value]) => [key, value === 'true']));
    for (const day of days) {
      const count = ALL_HABITS.filter((prefix) => done.get(dailyKey(prefix, day.date))).length;
      day.ratio = count / ALL_HABITS.length;
    }
  } catch {
    // Storage failures leave the week empty.
  }
  return days;
}

/** Consecutive days with at least one habit, ending today (or yesterday while today is still empty). */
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
                aria-label={`${weekdays[day.weekday]}: ${Math.round(day.ratio * 100)}%`}>
                <View style={styles.track}>
                  <View style={[styles.fill, { backgroundColor: color, height: `${Math.max(day.ratio, 0.04) * 100}%`, opacity: day.ratio === 0 ? 0.25 : 1 }]} />
                </View>
                <Text style={[styles.weekday, isToday && styles.today]}>{weekdays[day.weekday]}</Text>
              </View>
            );
          })}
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
  streak: { ...Type.bodyStrong, color: '#1C1B1F' },
});
