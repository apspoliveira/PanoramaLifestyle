import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { useI18n } from '@/i18n';
import { Fonts, Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface CounterCardProps {
  color: string;
  icon: IconName;
  /** Eyebrow above the number (e.g. "Hidratação diária"). */
  title: string;
  value: number;
  goal: number;
  /** Unit shown after the goal ("copos", "min"). */
  unit: string;
  onMinus: () => void;
  onPlus: () => void;
}

/** Today's counter (glasses of water, minutes of sun): big number, −/+ stepper and progress towards the goal. */
export function CounterCard({ color, icon, title, value, goal, unit, onMinus, onPlus }: CounterCardProps) {
  const { t } = useI18n();
  const reached = value >= goal;

  return (
    <Card padding={20} style={styles.card}>
      {/* On its own row: between the icon and the stepper a long title was cut off on phones. */}
      <Text style={styles.eyebrow}>{title}</Text>
      <View style={styles.top}>
        <View style={[styles.tile, { backgroundColor: `${color}26` }]}>
          <MaterialIcons name={icon} size={28} color={readableOnWhite(color, 3)} />
        </View>
        <View style={styles.text}>
          <View style={styles.valueRow} aria-live="polite" aria-label={`${value} / ${goal} ${unit}`}>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.goal}>{`/ ${goal} ${unit}`}</Text>
          </View>
        </View>
        <View style={[styles.stepper, { backgroundColor: `${color}1F` }]}>
          <StepButton icon="remove" label={t('a11y_decrease')} color={color} disabled={value <= 0} onPress={onMinus} />
          <StepButton icon="add" label={t('a11y_increase')} color={color} onPress={onPlus} />
        </View>
      </View>
      <View style={styles.progressRow}>
        <View
          role="progressbar"
          aria-label={title}
          aria-valuetext={`${value} / ${goal} ${unit}`}
          aria-valuenow={Math.min(value, goal)}
          aria-valuemin={0}
          aria-valuemax={goal}
          style={styles.track}>
          <View style={[styles.fill, { backgroundColor: color, width: `${Math.min(1, value / goal) * 100}%` }]} />
        </View>
        {reached && (
          <View style={styles.reached}>
            <MaterialIcons name="check-circle" size={16} color={readableOnWhite(color, 3)} />
            <Text style={[styles.reachedText, { color: readableOnWhite(color) }]}>{t('tracker_goal_reached_short')}</Text>
          </View>
        )}
      </View>
    </Card>
  );
}

function StepButton({ icon, label, color, disabled = false, onPress }: { icon: 'add' | 'remove'; label: string; color: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.step, disabled && { opacity: 0.35 }, pressed && { opacity: 0.7 }]}>
      <MaterialIcons name={icon} size={24} color={readableOnWhite(color, 3)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  eyebrow: { ...Type.eyebrow, color: '#49454F', marginBottom: 12 },
  valueRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 },
  value: { fontFamily: Fonts.heading, fontSize: 36, lineHeight: 42, color: '#1C1B1F', fontVariant: ['tabular-nums'] },
  goal: { ...Type.caption, color: '#49454F' },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, padding: 4, gap: 2 },
  step: { width: 44, height: 44, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(0, 0, 0, 0.08)', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  reached: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  reachedText: { ...Type.caption },
});
