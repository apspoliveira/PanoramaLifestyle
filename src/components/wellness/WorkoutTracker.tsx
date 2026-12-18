import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Checkbox, SectionTitle } from '@/components/ui';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import { dailyKey, getNumber, useStoredBool, useStoredNumber } from '@/services/storage';
import { sectionById } from '@/theme';
import { Fonts, Type } from '@/typography';
import { formatDate, parseDate } from '@/utils/dates';

const COLOR = sectionById('workout').color;
export const WALK_PREFIX = 'workout_walk_mins';
const WEIGHTS_PREFIX = 'workout_weights_mins';
const COMPANY_PREFIX = 'workout_walk_company';
export const WALK_GOAL = 30;
const WEIGHTS_GOAL = 20;
/** Upper limit per day, so a mistyped tap cannot pile up absurd totals. */
const MAX_MINUTES = 180;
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

/** Top of the exercise screen: today's walking progress and how many exercises are done. */
export function WorkoutSummary() {
  const { t } = useI18n();
  const date = useDateParam();
  const [walk] = useStoredNumber(dailyKey(WALK_PREFIX, date));
  const { flags, done, total } = useHabits(date);
  const reached = walk >= WALK_GOAL;
  const dayDone = reached && done === total;

  return (
    <Card padding={20} style={styles.summary}>
      <Text style={styles.eyebrow}>{t('tracker_today')}</Text>
      <View style={styles.summaryTop}>
        <Text style={styles.big}>{walk}</Text>
        <Text style={styles.bigUnit}>{t('tracker_minutes_of', walk, WALK_GOAL).replace(/^\d+ /, '')}</Text>
      </View>
      <ProgressBar value={walk} goal={WALK_GOAL} />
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
      {reached && !dayDone && <Text style={styles.note}>{t('tracker_goal_reached')}</Text>}
      {dayDone && (
        <View style={[styles.banner, { backgroundColor: `${COLOR}1F` }]}>
          <MaterialIcons name="emoji-events" size={22} color={COLOR} />
          <Text style={styles.bannerText}>{t('tracker_day_done', total)}</Text>
        </View>
      )}
    </Card>
  );
}

/** "Registar os progressos": minutes walked, weights and company, plus the last 7 days. */
export function WorkoutTracker() {
  const { t, language } = useI18n();
  const date = useDateParam();
  const [walk, setWalk] = useStoredNumber(dailyKey(WALK_PREFIX, date));
  const [weights, setWeights] = useStoredNumber(dailyKey(WEIGHTS_PREFIX, date));
  const [company, setCompany] = useStoredBool(dailyKey(COMPANY_PREFIX, date));
  const [week, setWeek] = useState<{ label: string; minutes: number }[]>([]);

  useEffect(() => {
    let active = true;
    const base = parseDate(date);
    Promise.all(
      Array.from({ length: 7 }, (_, i) => {
        const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (6 - i));
        return getNumber(dailyKey(WALK_PREFIX, formatDate(day)), 0).then((minutes) => ({
          label: day.toLocaleDateString(language, { weekday: 'narrow' }),
          // The selected day shows its live value instead of the stored one.
          minutes: i === 6 ? walk : minutes,
        }));
      }),
    ).then((days) => active && setWeek(days));
    return () => {
      active = false;
    };
  }, [date, walk, language]);

  const activeDays = week.filter((day) => day.minutes > 0);
  const average = activeDays.length ? Math.round(activeDays.reduce((s, d) => s + d.minutes, 0) / activeDays.length) : 0;
  const max = Math.max(WALK_GOAL, ...week.map((day) => day.minutes));

  return (
    <View>
      <SectionTitle>{t('tracker_title')}</SectionTitle>
      <Card padding={20} style={styles.card}>
        <Row label={t('tracker_walk')} goalText={t('tracker_walk_goal')} value={walk} goal={WALK_GOAL} onChange={setWalk} />
        <View style={styles.divider} />
        <Row label={t('tracker_weights')} goalText={t('tracker_weights_goal')} value={weights} goal={WEIGHTS_GOAL} onChange={setWeights} />
        <View style={styles.divider} />
        <Checkbox checked={company} onToggle={setCompany} color={COLOR} label={t('tracker_company')} labelStyle={styles.companyLabel} />

      </Card>

      {activeDays.length > 0 && (
        <>
          <SectionTitle>{t('tracker_week')}</SectionTitle>
          <Card padding={16} style={styles.card}>
            <View style={styles.chart}>
              {week.map((day, index) => (
                <View key={index} style={styles.barColumn}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        { height: `${Math.max(4, (day.minutes / max) * 100)}%`, backgroundColor: COLOR, opacity: index === 6 ? 1 : 0.55 },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barValue, index === 6 && styles.barToday]}>{day.minutes}</Text>
                  <Text style={[styles.barLabel, index === 6 && styles.barToday]}>{day.label}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.average}>{t('tracker_week_avg', average)}</Text>
          </Card>
        </>
      )}
    </View>
  );
}

/** End of the exercise screen: what is left to do, or a well-done message. */
export function WorkoutDone() {
  const { t } = useI18n();
  const date = useDateParam();
  const { done, total } = useHabits(date);

  if (done === total) {
    return (
      <Card padding={20} style={styles.done}>
        <MaterialIcons name="check-circle" size={32} color={COLOR} />
        <Text style={styles.doneText}>{t('tracker_all_done', total)}</Text>
      </Card>
    );
  }
  return <Text style={styles.remaining}>{t('tracker_remaining', total - done)}</Text>;
}

function ProgressBar({ value, goal, thin }: { value: number; goal: number; thin?: boolean }) {
  const ratio = Math.min(1, value / goal);
  return (
    <View
      role="progressbar"
      aria-valuenow={Math.min(value, goal)}
      aria-valuemin={0}
      aria-valuemax={goal}
      style={[styles.track, thin && styles.trackThin]}>
      <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: COLOR }]} />
    </View>
  );
}

function Row({ label, goalText, value, goal, onChange }: { label: string; goalText: string; value: number; goal: number; onChange: (v: number) => void }) {
  const { t } = useI18n();
  return (
    <View>
      <View style={styles.rowTop}>
        <Text style={styles.rowLabel}>{label}</Text>
        <View style={styles.valueWithCheck}>
          {value >= goal && <MaterialIcons name="check-circle" size={18} color={COLOR} />}
          <Text style={styles.value}>{t('tracker_minutes_of', value, goal)}</Text>
        </View>
      </View>
      <Text style={styles.rowGoal}>{goalText}</Text>
      <ProgressBar value={value} goal={goal} thin />
      <View style={styles.steps}>
        <Step text="−5" label={t('tracker_undo')} onPress={() => onChange(Math.max(0, value - 5))} outlined disabled={value <= 0} />
        {[5, 15, 30].map((amount) => (
          <Step key={amount} text={`+${amount}`} label={`+${amount} min`} onPress={() => onChange(Math.min(MAX_MINUTES, value + amount))} disabled={value >= MAX_MINUTES} />
        ))}
      </View>
    </View>
  );
}

function Step({ text, label, onPress, outlined, disabled }: { text: string; label: string; onPress: () => void; outlined?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      disabled={disabled}
      aria-disabled={disabled}
      style={({ pressed }) => [styles.step, disabled && { opacity: 0.4 }, outlined ? { borderColor: COLOR, borderWidth: 1.5 } : { backgroundColor: COLOR }, pressed && { opacity: 0.8 }]}>
      <Text style={[styles.stepText, { color: outlined ? COLOR : '#FFFFFF' }]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summary: { marginBottom: 20 },
  eyebrow: { ...Type.eyebrow, color: '#49454F' },
  summaryTop: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4, marginBottom: 12 },
  big: { ...Type.display, color: '#1C1B1F' },
  bigUnit: { ...Type.body, color: '#49454F' },
  track: { height: 12, borderRadius: 6, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  trackThin: { height: 8, borderRadius: 4, marginTop: 10 },
  fill: { height: '100%', borderRadius: 6 },
  habits: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  dotOff: { borderWidth: 1.5, borderColor: 'rgba(0, 0, 0, 0.25)' },
  habitText: { ...Type.label, color: '#1C1B1F' },
  note: { ...Type.label, color: '#1C1B1F', marginTop: 10 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 12, marginTop: 14 },
  bannerText: { ...Type.label, flex: 1, color: '#1C1B1F' },
  card: { marginBottom: 20 },
  rowTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  rowLabel: { ...Type.bodyStrong, color: '#1C1B1F' },
  value: { ...Type.label, color: '#1C1B1F', fontVariant: ['tabular-nums'] },
  valueWithCheck: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowGoal: { ...Type.caption, color: '#49454F' },
  steps: { flexDirection: 'row', gap: 8, marginTop: 12 },
  step: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  stepText: { ...Type.label, fontVariant: ['tabular-nums'] },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)', marginVertical: 16 },
  companyLabel: { color: '#1C1B1F', textTransform: 'none' },
  week: { marginTop: 12 },
  weekTitle: { ...Type.eyebrow, color: '#49454F', marginBottom: 12 },
  chart: { flexDirection: 'row', gap: 8, height: 110 },
  barColumn: { flex: 1, alignItems: 'center' },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '100%', maxWidth: 36, borderRadius: 6 },
  barToday: { fontFamily: Fonts.bold, color: '#1C1B1F' },
  barValue: { ...Type.micro, color: '#1C1B1F', marginTop: 4, fontVariant: ['tabular-nums'] },
  barLabel: { ...Type.micro, color: '#49454F' },
  average: { ...Type.caption, color: '#49454F', marginTop: 10 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  doneText: { ...Type.bodyStrong, flex: 1, color: '#1C1B1F' },
  remaining: { ...Type.body, color: '#FFFFFF', textAlign: 'center', marginTop: 8, marginHorizontal: 16 },
});
