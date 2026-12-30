import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Card, Icon, SectionTitle } from '@/components/ui';
import { ALL_HABITS, HABIT_PREFIXES } from '@/data/habits';
import { useI18n } from '@/i18n';
import { dailyKey } from '@/services/storage';
import { sectionById, type SectionId } from '@/theme';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { formatDate } from '@/utils/dates';

const DAYS = 7;

/** The themes with daily habits, in the order shown, and the screen where each one's videos are. */
const THEMES: { id: SectionId; href: Href }[] = [
  { id: 'nutrition', href: '/talks-nutrition' },
  { id: 'workout', href: '/talks-workout' },
  { id: 'water', href: '/water' },
  { id: 'sun', href: '/sun' },
  { id: 'air', href: '/air' },
  { id: 'rest', href: '/rest' },
  { id: 'temperance', href: '/temperance' },
  { id: 'trust', href: '/trust' },
];

interface Day {
  date: string;
  weekday: number;
  /** Themes with at least one habit done that day. */
  done: number;
  /** Prefixes of those habits. */
  ticked: Set<string>;
}

/** Habits done on each of the last 7 days, read in one storage call per refresh. */
export async function loadWeek(): Promise<Day[]> {
  const now = new Date();
  const days: Day[] = [];
  for (let offset = DAYS - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    days.push({ date: formatDate(d), weekday: d.getDay(), done: 0, ticked: new Set() });
  }
  try {
    const keys = days.flatMap((day) => ALL_HABITS.map((prefix) => dailyKey(prefix, day.date)));
    const pairs = await AsyncStorage.multiGet(keys);
    const stored = new Map(pairs);
    for (const day of days) {
      day.ticked = new Set(ALL_HABITS.filter((prefix) => stored.get(dailyKey(prefix, day.date)) === 'true'));
      day.done = THEMES.filter(({ id }) => HABIT_PREFIXES[id].some((prefix) => day.ticked.has(prefix))).length;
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

/** How habits are marked, today's progress by theme (each opens its videos) and the last seven days. */
export function WeekSummary({ titleColor }: { titleColor: string }) {
  const { t } = useI18n();
  const [days, setDays] = useState<Day[] | null>(null);
  const color = sectionById('talks').color;
  const weekdays = t('week_days').split(',');
  // Four themes to a row, two on narrow phones where the names would be cut.
  const themeWidth = useWindowDimensions().width < 360 ? '50%' : '25%';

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
  const { done: today, ticked } = days[days.length - 1];
  const total = THEMES.length;

  return (
    <>
      <SectionTitle color={titleColor}>{t('home_today_title')}</SectionTitle>
      <Card style={styles.card}>
        <View style={styles.head}>
          <View style={[styles.flame, today > 0 && { backgroundColor: `${color}1F` }]}>
            <MaterialIcons name="local-fire-department" size={22} color={today > 0 ? color : GREY} />
          </View>
          <View style={styles.headText}>
            <Text style={styles.headline}>{t('today_themes', today, total)}</Text>
            {streak > 1 && <Text style={styles.weekday}>{t('week_streak', streak)}</Text>}
          </View>
        </View>
        <Text style={styles.explain}>{t('today_how')}</Text>
        <View style={styles.themes}>
          {THEMES.map(({ id, href }) => {
            const section = sectionById(id);
            const prefixes = HABIT_PREFIXES[id];
            const count = prefixes.filter((prefix) => ticked.has(prefix)).length;
            const tint = readableOnWhite(section.color);
            return (
              <Pressable
                key={id}
                role="link"
                aria-label={`${t(section.labelKey)}: ${t('theme_progress', count, prefixes.length)}`}
                onPress={() => router.navigate(href)}
                style={({ pressed }) => [styles.theme, { width: themeWidth }, pressed && { opacity: 0.7 }]}>
                <View style={[styles.themeBox, count > 0 && { backgroundColor: `${section.color}1F` }]}>
                  <View style={styles.themeTop}>
                    <Icon icon={section.icon} size={18} color={count > 0 ? tint : GREY} />
                    <Text style={styles.weekday}>{`${count}/${prefixes.length}`}</Text>
                  </View>
                  <Text style={[styles.themeName, count > 0 && styles.today]} numberOfLines={1}>
                    {t(section.labelKey)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.headline}>{t('week_title')}</Text>
        <View style={styles.row}>
          {days.map((day, index) => {
            const isToday = index === days.length - 1;
            return (
              <View key={day.date} style={styles.day} accessible aria-label={`${weekdays[day.weekday]}: ${day.done}`}>
                <View style={[styles.dot, day.done > 0 && { backgroundColor: color }, isToday && { borderColor: color }]}>
                  <Text style={[styles.count, day.done > 0 && { color: '#FFFFFF' }]}>{day.done}</Text>
                </View>
                <Text style={[styles.weekday, isToday && styles.today]}>{weekdays[day.weekday]}</Text>
              </View>
            );
          })}
        </View>
      </Card>
    </>
  );
}

const GREY = '#79747E';

const styles = StyleSheet.create({
  card: { marginBottom: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flame: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F0F2' },
  headText: { flex: 1 },
  headline: { ...Type.bodyStrong, color: '#1C1B1F' },
  explain: { ...Type.caption, color: '#49454F' },
  themes: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3, marginTop: -6 },
  theme: { padding: 3 },
  themeBox: { alignItems: 'center', paddingVertical: 6, borderRadius: 12, backgroundColor: '#F1F0F2' },
  themeTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  themeName: { ...Type.caption, color: '#49454F', maxWidth: '100%' },
  count: { ...Type.caption, color: '#49454F', fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 4 },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#EDECEF', alignItems: 'center', justifyContent: 'center' },
  weekday: { ...Type.caption, color: '#49454F' },
  today: { color: '#1C1B1F', fontWeight: '700' },
});
