import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Card, SectionTitle } from '@/components/ui';
import { ALL_HABITS } from '@/data/habits';
import { useI18n } from '@/i18n';
import { dailyKey } from '@/services/storage';
import { sectionById } from '@/theme';
import { Type } from '@/typography';
import { formatDate } from '@/utils/dates';

const DAYS = 7;

interface Day {
  date: string;
  weekday: number;
  /** Habits done that day. */
  done: number;
}

/** Habits done on each of the last 7 days, read in one storage call per refresh. */
async function loadWeek(): Promise<Day[]> {
  const now = new Date();
  const days: Day[] = [];
  for (let offset = DAYS - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    days.push({ date: formatDate(d), weekday: d.getDay(), done: 0 });
  }
  try {
    const keys = days.flatMap((day) => ALL_HABITS.map((prefix) => dailyKey(prefix, day.date)));
    const pairs = await AsyncStorage.multiGet(keys);
    const stored = new Map(pairs);
    for (const day of days) {
      const ticked = ALL_HABITS.filter((prefix) => stored.get(dailyKey(prefix, day.date)) === 'true').length;
      day.done = ticked;
    }
  } catch {
    // Storage failures leave the week empty.
  }
  return days;
}

/** Consecutive days with at least one habit, ending today (or yesterday while today is still empty). */
export function streakOf(days: Day[]): number {
  let index = days.length - 1;
  if (days[index].done === 0) index -= 1;
  let streak = 0;
  while (index >= 0 && days[index].done > 0) {
    streak += 1;
    index -= 1;
  }
  return streak;
}

/** Today's habits and the week at a glance: a day's circle stays grey until a habit is done on it. */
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
  const today = days[days.length - 1].done;
  const headline = today === 0 ? t('today_none') : today === 1 ? t('today_one') : t('today_many', today);

  return (
    <>
      <SectionTitle color={titleColor}>{t('home_today_title')}</SectionTitle>
      <Pressable role="link" onPress={() => router.navigate('/talks')} style={({ pressed }) => pressed && { opacity: 0.8 }}>
        <Card style={styles.card}>
          <View style={styles.head}>
            <View style={[styles.flame, today > 0 && { backgroundColor: `${color}1F` }]}>
              <MaterialIcons name="local-fire-department" size={28} color={today > 0 ? color : GREY} />
            </View>
            <View style={styles.headText}>
              <Text style={styles.headline}>{headline}</Text>
              {streak > 1 && <Text style={styles.weekday}>{t('week_streak', streak)}</Text>}
            </View>
            <MaterialIcons name="chevron-right" size={24} color={GREY} />
          </View>
          <View style={styles.row}>
            {days.map((day, index) => {
              const isToday = index === days.length - 1;
              return (
                <View key={day.date} style={styles.day} accessible aria-label={`${weekdays[day.weekday]}: ${day.done}`}>
                  <View style={[styles.dot, day.done > 0 && { backgroundColor: color }, isToday && { borderColor: color }]}>
                    {day.done > 0 && <MaterialIcons name="check" size={18} color="#FFFFFF" />}
                  </View>
                  <Text style={[styles.weekday, isToday && styles.today]}>{weekdays[day.weekday]}</Text>
                </View>
              );
            })}
          </View>
        </Card>
      </Pressable>
    </>
  );
}

const GREY = '#79747E';

const styles = StyleSheet.create({
  card: { marginBottom: 16, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flame: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F0F2' },
  headText: { flex: 1 },
  headline: { ...Type.bodyStrong, color: '#1C1B1F' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#EDECEF', alignItems: 'center', justifyContent: 'center' },
  weekday: { ...Type.caption, color: '#49454F' },
  today: { color: '#1C1B1F', fontWeight: '700' },
});
