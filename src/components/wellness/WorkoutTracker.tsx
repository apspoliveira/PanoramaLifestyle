import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import { dailyKey, useStoredBool, useStoredNumber } from '@/services/storage';
import { sectionById } from '@/theme';
import { Type } from '@/typography';

const COLOR = sectionById('workout').color;
export const WALK_PREFIX = 'workout_walk_mins';
export const WALK_GOAL = 30;
/** Upper limit per day, so a mistyped tap cannot pile up absurd totals. */
const MAX_MINUTES = 180;
const STEP = 5;
/** Same prefixes as the checklist cards of the exercise screens. */
const HABIT_PREFIXES = ['workout_strength', 'workout_cardio', 'workout_flexibility'] as const;

/** How many of today's three exercises are ticked; the checklist cards write the same keys. */
function useHabits(date: string) {
  const [strength] = useStoredBool(dailyKey(HABIT_PREFIXES[0], date));
  const [cardio] = useStoredBool(dailyKey(HABIT_PREFIXES[1], date));
  const [flexibility] = useStoredBool(dailyKey(HABIT_PREFIXES[2], date));
  const flags = [strength, cardio, flexibility];
  return { flags, done: flags.filter(Boolean).length, total: flags.length };
}

/**
 * The whole "today" panel of the exercise screen, in plain words: one number to log
 * (minutes walked) and one thing to tick (the three exercise videos below).
 */
export function WorkoutSummary() {
  const { t } = useI18n();
  const date = useDateParam();
  const [walk, setWalk] = useStoredNumber(dailyKey(WALK_PREFIX, date));
  const { flags, done, total } = useHabits(date);
  const reached = walk >= WALK_GOAL;
  const dayDone = reached && done === total;

  // Holding a button keeps adding, so 30 minutes does not take six taps.
  const latest = useRef(walk);
  useEffect(() => {
    latest.current = walk;
  }, [walk]);
  const timers = useRef<{ start?: ReturnType<typeof setTimeout>; repeat?: ReturnType<typeof setInterval> }>({});
  const change = (delta: number) => setWalk(Math.min(MAX_MINUTES, Math.max(0, latest.current + delta)));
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
      <Text style={styles.intro}>{t('ex_intro')}</Text>

      <View style={styles.block}>
        <View style={styles.head}>
          <View style={[styles.tile, { backgroundColor: `${COLOR}1F` }]}>
            <MaterialIcons name="directions-walk" size={26} color={COLOR} />
          </View>
          <View style={styles.text}>
            <Text style={styles.title}>{t('tracker_walk')}</Text>
            <Text style={styles.help}>{t('ex_walk_help', WALK_GOAL)}</Text>
          </View>
        </View>
        <View style={styles.counterRow}>
          <View style={styles.stepper}>
            <StepButton icon="remove" label={t('tracker_undo')} onPressIn={() => press(-STEP)} onPressOut={stop} disabled={walk <= 0} />
            <View style={styles.stepperValue}>
              <Text style={styles.value}>{walk}</Text>
              <Text style={styles.unit}>min</Text>
            </View>
            <StepButton icon="add" label={`+${STEP} min`} onPressIn={() => press(STEP)} onPressOut={stop} disabled={walk >= MAX_MINUTES} />
          </View>
          <View style={styles.progressColumn}>
            <View
              role="progressbar"
              aria-valuenow={Math.min(walk, WALK_GOAL)}
              aria-valuemin={0}
              aria-valuemax={WALK_GOAL}
              style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(1, walk / WALK_GOAL) * 100}%` }]} />
            </View>
            <View style={styles.status}>
              {reached && <MaterialIcons name="check-circle" size={16} color={COLOR} />}
              <Text style={[styles.statusText, reached && { color: COLOR }]}>
                {reached ? t('tracker_goal_reached_short') : t('tracker_minutes_of', walk, WALK_GOAL)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.block}>
        <View style={styles.head}>
          <View style={[styles.tile, { backgroundColor: `${COLOR}1F` }]}>
            <MaterialIcons name="fitness-center" size={26} color={COLOR} />
          </View>
          <View style={styles.text}>
            <Text style={styles.title}>{t('ex_videos_title')}</Text>
            <Text style={styles.help}>{t('ex_videos_help')}</Text>
          </View>
        </View>
        <View style={styles.habits}>
          <View style={styles.dots}>
            {flags.map((on, index) => (
              <View key={index} style={[styles.dot, on ? { backgroundColor: COLOR } : styles.dotOff]}>
                {on && <MaterialIcons name="check" size={14} color="#FFFFFF" />}
              </View>
            ))}
          </View>
          <Text style={styles.habitText}>{t('tracker_habits', done, total)}</Text>
        </View>
      </View>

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
  intro: { ...Type.body, color: '#1C1B1F', padding: 16, paddingBottom: 4 },
  block: { padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { ...Type.bodyStrong, color: '#1C1B1F' },
  help: { ...Type.caption, color: '#49454F', marginTop: 2 },
  counterRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: `${COLOR}14`, borderRadius: 24, padding: 4 },
  stepButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  stepperValue: { minWidth: 52, alignItems: 'center' },
  value: { ...Type.title, color: '#1C1B1F', fontVariant: ['tabular-nums'] },
  unit: { ...Type.micro, color: '#49454F' },
  progressColumn: { flex: 1, gap: 6 },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: COLOR },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusText: { ...Type.caption, color: '#49454F', fontVariant: ['tabular-nums'] },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  habits: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  dotOff: { borderWidth: 1.5, borderColor: 'rgba(0, 0, 0, 0.25)' },
  habitText: { ...Type.label, color: '#1C1B1F' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 16, marginTop: 0, borderRadius: 12, padding: 12 },
  bannerText: { ...Type.label, flex: 1, color: '#1C1B1F' },
});
