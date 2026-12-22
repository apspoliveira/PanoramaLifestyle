import { MaterialIcons } from '@expo/vector-icons';
import { Fragment } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, SectionTitle } from '@/components/ui';
import { useTickAnimation } from '@/components/ui/useTickAnimation';
import { useI18n } from '@/i18n';
import { dailyKey, useStoredBool } from '@/services/storage';
import { Type } from '@/typography';
import { successFeedback, tapFeedback } from '@/utils/haptics';
import { onColor, readableOnWhite } from '@/utils/colors';

export interface HabitRef {
  prefix: string;
  label: string;
}

/** Card listing the day's habits with their state, like the nutrition "Menu sugerido". */
export function HabitSummary({ habits, date, color }: { habits: HabitRef[]; date: string; color: string }) {
  const { t } = useI18n();
  const done = useDoneCount(habits, date);

  return (
    <>
      <SectionTitle>{`${t('habits_title')} · ${t('habits_count', done, habits.length)}`}</SectionTitle>
      <Card padding={0} style={styles.card}>
        {habits.map((habit, index) => (
          <Fragment key={habit.prefix}>
            {index > 0 && <View style={styles.divider} />}
            <HabitRow habit={habit} date={date} color={color} />
          </Fragment>
        ))}
      </Card>
      {habits.length > 0 && done === habits.length && (
        <View style={styles.allDone} role="status" aria-live="polite">
          <MaterialIcons name="celebration" size={22} color={onColor(color)} />
          <Text style={[styles.allDoneText, { color: onColor(color) }]}>{t('habits_all_done')}</Text>
        </View>
      )}
    </>
  );
}

function HabitRow({ habit, date, color }: { habit: HabitRef; date: string; color: string }) {
  const [checked, setChecked] = useStoredBool(dailyKey(habit.prefix, date));
  const { scale, ringStyle } = useTickAnimation(checked);
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      aria-label={habit.label}
      onPress={() => {
        if (checked) tapFeedback();
        else successFeedback();
        setChecked(!checked);
      }}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.tileWrap}>
        <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: color }, ringStyle]} />
        <Animated.View style={[styles.tile, { backgroundColor: checked ? color : `${color}26`, transform: [{ scale }] }]}>
          <MaterialIcons name={checked ? 'check' : 'radio-button-unchecked'} size={26} color={checked ? onColor(color) : readableOnWhite(color, 3)} />
        </Animated.View>
      </View>
      <Text style={[styles.label, checked && styles.done]}>{habit.label}</Text>
    </Pressable>
  );
}

export function useDoneCount(habits: HabitRef[], date: string): number {
  // The number of habits is fixed per screen, so calling the hook in a loop is stable.
  let count = 0;
  for (const habit of habits) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [checked] = useStoredBool(dailyKey(habit.prefix, date));
    if (checked) count += 1;
  }
  return count;
}

const styles = StyleSheet.create({
  card: { marginBottom: 24 },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, minHeight: 64 },
  tileWrap: { width: 44, height: 44 },
  ring: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 14, borderWidth: 3 },
  tile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  allDone: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -8, marginBottom: 24, paddingHorizontal: 4 },
  allDoneText: { ...Type.bodyStrong, flex: 1 },
  label: { ...Type.bodyStrong, color: '#1C1B1F', flex: 1 },
  done: { color: '#49454F' },
});
