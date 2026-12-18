import { MaterialIcons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, SectionTitle } from '@/components/ui';
import { useDoneCount } from '@/components/wellness/HabitSummary';
import { OTHER_HABITS, HABIT_PREFIXES } from '@/data/habits';
import { useI18n } from '@/i18n';
import { dailyKey, useStoredNumber } from '@/services/storage';
import { sectionById } from '@/theme';
import { Type } from '@/typography';
import { today } from '@/utils/dates';
import { WALK_GOAL, WALK_PREFIX } from '@/components/wellness/WorkoutTracker';

const toRefs = (prefixes: string[]) => prefixes.map((prefix) => ({ prefix, label: '' }));
const EXERCISES = toRefs(HABIT_PREFIXES.workout);
const OTHERS = toRefs(OTHER_HABITS);

/** Today's numbers from the exercise and habit checklists, each tile opening where it is edited. */
export function TodaySummary({ titleColor }: { titleColor: string }) {
  const { t } = useI18n();
  const date = today();
  const [walk] = useStoredNumber(dailyKey(WALK_PREFIX, date));
  const exercises = useDoneCount(EXERCISES, date);
  const habits = useDoneCount(OTHERS, date);
  const workout = sectionById('workout').color;
  const talks = sectionById('talks').color;

  return (
    <>
      <SectionTitle color={titleColor}>{t('home_today_title')}</SectionTitle>
      <Card padding={0} style={styles.card}>
        <View style={styles.row}>
          <Tile
            label={t('tracker_walk')}
            value={`${walk}/${WALK_GOAL}`}
            unit="min"
            ratio={walk / WALK_GOAL}
            color={workout}
            href="/workout"
          />
          <View style={styles.divider} />
          <Tile
            label={t('home_workouts_today')}
            value={`${exercises}/${EXERCISES.length}`}
            ratio={exercises / EXERCISES.length}
            color={workout}
            href="/workout"
          />
          <View style={styles.divider} />
          <Tile
            label={t('home_habits_short')}
            value={`${habits}/${OTHERS.length}`}
            ratio={habits / OTHERS.length}
            color={talks}
            href="/talks"
          />
        </View>
        <Text style={styles.hint}>{t('home_workouts_hint')}</Text>
      </Card>
    </>
  );
}

function Tile({ label, value, unit, ratio, color, href }: { label: string; value: string; unit?: string; ratio: number; color: string; href: string }) {
  const complete = ratio >= 1;
  return (
    <Pressable
      role="link"
      aria-label={`${label}: ${value}${unit ? ` ${unit}` : ''}`}
      onPress={() => router.navigate(href as Href)}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}>
      <Text style={styles.label} numberOfLines={1}>{label}</Text>
      <View style={styles.valueRow}>
        <Text style={styles.value}>{value}</Text>
        {unit && <Text style={styles.unit}>{unit}</Text>}
        {complete && <MaterialIcons name="check-circle" size={16} color={color} />}
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { backgroundColor: color, width: `${Math.min(1, ratio) * 100}%` }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  divider: { width: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  tile: { flex: 1, padding: 12, gap: 4, minHeight: 76 },
  hint: { ...Type.caption, color: '#49454F', paddingHorizontal: 12, paddingBottom: 12 },
  label: { ...Type.eyebrow, color: '#49454F' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  value: { ...Type.title, color: '#1C1B1F', fontVariant: ['tabular-nums'] },
  unit: { ...Type.caption, color: '#49454F' },
  track: { height: 5, borderRadius: 3, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden', marginTop: 2 },
  fill: { height: 5, borderRadius: 3 },
});
