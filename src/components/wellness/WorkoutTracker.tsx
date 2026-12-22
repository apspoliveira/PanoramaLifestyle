import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { dailyKey, useStoredBool, useStoredNumber } from '@/services/storage';
import { sectionById } from '@/theme';
import { Type } from '@/typography';

const COLOR = sectionById('workout').color;
export const WALK_PREFIX = 'workout_walk_mins';
export const WALK_GOAL = 30;
/** Upper limit per day, so a mistyped tap cannot pile up absurd totals. */
const MAX_MINUTES = 180;
const STEP = 5;

/** Kinds of exercise that can be logged, following the series shown in the videos. */
const ACTIVITIES = [
  { id: 'walk', labelKey: 'tracker_walk', icon: 'directions-walk' },
  { id: 'run', labelKey: 'activity_run', icon: 'directions-run' },
  { id: 'cardio', labelKey: 'activity_cardio', icon: 'favorite' },
  { id: 'strength', labelKey: 'activity_strength', icon: 'fitness-center' },
  { id: 'stretch', labelKey: 'activity_stretch', icon: 'accessibility-new' },
  { id: 'pilates', labelKey: 'activity_pilates', icon: 'self-improvement' },
  { id: 'balance', labelKey: 'activity_balance', icon: 'sports-gymnastics' },
  { id: 'seated', labelKey: 'activity_seated', icon: 'chair' },
] as const satisfies readonly { id: string; labelKey: StringKey; icon: string }[];
type ActivityId = (typeof ACTIVITIES)[number]['id'];

/** Today's minutes per activity; walking keeps its original key so old records still count. */
export function useActivityMinutes(date: string) {
  const key = (id: ActivityId) => dailyKey(id === 'walk' ? WALK_PREFIX : `workout_mins_${id}`, date);
  const stored = {
    walk: useStoredNumber(key('walk')),
    run: useStoredNumber(key('run')),
    cardio: useStoredNumber(key('cardio')),
    strength: useStoredNumber(key('strength')),
    stretch: useStoredNumber(key('stretch')),
    pilates: useStoredNumber(key('pilates')),
    balance: useStoredNumber(key('balance')),
    seated: useStoredNumber(key('seated')),
  };
  const total = ACTIVITIES.reduce((sum, activity) => sum + stored[activity.id][0], 0);
  return { stored, total };
}
/** Same prefixes as the checklist cards of the exercise screens. */
const HABIT_PREFIXES = ['workout_strength', 'workout_cardio', 'workout_flexibility'] as const;

/** How many of today's three exercises are ticked; the checklist cards write the same keys. */
function useHabits(date: string) {
  const [strength] = useStoredBool(dailyKey(HABIT_PREFIXES[0], date));
  const [cardio] = useStoredBool(dailyKey(HABIT_PREFIXES[1], date));
  const [flexibility] = useStoredBool(dailyKey(HABIT_PREFIXES[2], date));
  const flags = [strength, cardio, flexibility];
  return { done: flags.filter(Boolean).length, total: flags.length };
}

/**
 * The whole "today" panel of the exercise screen, in plain words: pick the activity
 * and log its minutes; the three exercise videos below carry their own tick boxes.
 */
export function WorkoutSummary() {
  const { t } = useI18n();
  const date = useDateParam();
  const { stored, total: minutes } = useActivityMinutes(date);
  const [activityId, setActivityId] = useState<ActivityId>('walk');
  const [choosing, setChoosing] = useState(false);
  const activity = ACTIVITIES.find((a) => a.id === activityId) ?? ACTIVITIES[0];
  const [current, setCurrent] = stored[activityId];
  const logged = ACTIVITIES.filter((a) => stored[a.id][0] > 0);
  const { done, total } = useHabits(date);
  const reached = minutes >= WALK_GOAL;
  const dayDone = reached && done === total;

  // Holding a button keeps adding, so 30 minutes does not take six taps.
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  }, [current]);
  const timers = useRef<{ start?: ReturnType<typeof setTimeout>; repeat?: ReturnType<typeof setInterval> }>({});
  const change = (delta: number) => setCurrent(Math.min(MAX_MINUTES, Math.max(0, latest.current + delta)));
  const stop = () => {
    clearTimeout(timers.current.start);
    clearInterval(timers.current.repeat);
  };
  const press = (delta: number) => {
    change(delta);
    stop();
    timers.current.start = setTimeout(() => {
      timers.current.repeat = setInterval(() => change(delta), 110);
    }, 400);
  };
  useEffect(() => stop, []);

  return (
    <Card padding={0} style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.tile, { backgroundColor: `${COLOR}1F` }]}>
          <MaterialIcons name={activity.icon} size={24} color={COLOR} />
        </View>
        <View style={styles.text}>
          <Pressable
            role="button"
            aria-expanded={choosing}
            aria-label={`${t('activity_choose')}: ${t(activity.labelKey)}`}
            onPress={() => setChoosing(!choosing)}
            hitSlop={10}
            style={styles.picker}>
            <Text style={styles.title}>{t(activity.labelKey)}</Text>
            <MaterialIcons name={choosing ? 'expand-less' : 'expand-more'} size={22} color={COLOR} />
          </Pressable>
          <Text style={[styles.statusText, reached && { color: COLOR }]}>
            {reached ? `${minutes} min · ${t('tracker_goal_reached_short')}` : t('tracker_minutes_of', minutes, WALK_GOAL)}
          </Text>
          <View
            role="progressbar"
            aria-valuenow={Math.min(minutes, WALK_GOAL)}
            aria-valuemin={0}
            aria-valuemax={WALK_GOAL}
            style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(1, minutes / WALK_GOAL) * 100}%` }]} />
          </View>
        </View>
        <View style={styles.stepper}>
          <StepButton icon="remove" label={t('tracker_undo')} onPressIn={() => press(-STEP)} onPressOut={stop} disabled={current <= 0} />
          <StepButton icon="add" label={`+${STEP} min`} onPressIn={() => press(STEP)} onPressOut={stop} disabled={current >= MAX_MINUTES} />
        </View>
      </View>

      {choosing && (
        <View style={styles.chips}>
          {ACTIVITIES.map((a) => (
            <Pressable
              key={a.id}
              role="button"
              aria-selected={a.id === activityId}
              onPress={() => {
                stop();
                setActivityId(a.id);
                setChoosing(false);
              }}
              style={({ pressed }) => [styles.chip, a.id === activityId && { backgroundColor: `${COLOR}1F`, borderColor: COLOR }, pressed && { opacity: 0.7 }]}>
              <MaterialIcons name={a.icon} size={18} color={COLOR} />
              <Text style={styles.chipText}>{t(a.labelKey)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {logged.length > 0 && (
        <Text style={styles.summary}>{logged.map((a) => `${t(a.labelKey)} ${stored[a.id][0]} min`).join(' · ')}</Text>
      )}

      {dayDone && (
        <View style={[styles.banner, { backgroundColor: `${COLOR}1F` }]}>
          <MaterialIcons name="emoji-events" size={22} color={COLOR} />
          <Text style={styles.bannerText}>{t('tracker_day_done', total)}</Text>
        </View>
      )}
    </Card>
  );
}

function StepButton({
  icon,
  label,
  onPressIn,
  onPressOut,
  disabled,
}: {
  icon: 'add' | 'remove';
  label: string;
  onPressIn: () => void;
  onPressOut: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      hitSlop={4}
      style={({ pressed }) => [styles.stepButton, disabled && { opacity: 0.35 }, pressed && { opacity: 0.7 }]}>
      <MaterialIcons name={icon} size={22} color={COLOR} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 24, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  tile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 4 },
  title: { ...Type.bodyStrong, color: '#1C1B1F' },
  picker: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1.5, borderColor: 'rgba(0, 0, 0, 0.12)' },
  chipText: { ...Type.label, color: '#1C1B1F' },
  summary: { ...Type.caption, color: '#49454F', paddingHorizontal: 12, paddingBottom: 12 },
  statusText: { ...Type.caption, color: '#49454F', fontVariant: ['tabular-nums'] },
  stepper: { flexDirection: 'row', backgroundColor: `${COLOR}14`, borderRadius: 24, padding: 2 },
  stepButton: { width: 44, height: 44, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: COLOR },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 12, marginTop: 0, borderRadius: 12, padding: 12 },
  bannerText: { ...Type.label, flex: 1, color: '#1C1B1F' },
});
