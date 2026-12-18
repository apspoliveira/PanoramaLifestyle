import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n';
import { Card } from '@/components/ui';
import { Colors } from '@/theme';
import { Type } from '@/typography';

interface CounterCardProps {
  color: string;
  value: string;
  goal: string;
  onMinus: () => void;
  onPlus: () => void;
}

/** Big number with −/+ buttons (Fragment_Water glasses, Fragment_Sun minutes). */
export function CounterCard({ color, value, goal, onMinus, onPlus }: CounterCardProps) {
  const { t } = useI18n();
  return (
    <Card padding={24} style={styles.counter}>
      <Text style={[styles.value, { color: color }]}>{value}</Text>
      <View style={styles.buttons}>
        <CounterButton label={t('a11y_decrease')} icon="remove" color={color} outlined onPress={onMinus} />
        <CounterButton label={t('a11y_increase')} icon="add" color={color} onPress={onPlus} />
      </View>
      <Text style={styles.goal}>{goal}</Text>
    </Card>
  );
}

function CounterButton({
  label,
  icon,
  color,
  outlined = false,
  onPress,
}: {
  label: string;
  icon: 'add' | 'remove';
  color: string;
  outlined?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        outlined && styles.outlined,
        outlined ? { borderColor: color } : { backgroundColor: color, marginStart: 32 },
        { opacity: pressed ? (outlined ? 0.7 : 0.85) : 1 },
      ]}>
      <MaterialIcons name={icon} size={30} color={outlined ? color : Colors.white} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  counter: {
    alignItems: 'center',
    marginBottom: 16,
  },
  value: { ...Type.display },
  buttons: {
    flexDirection: 'row',
    marginTop: 24,
  },
  round: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlined: {
    borderWidth: 1.5,
  },
  goal: { ...Type.caption, color: Colors.textLow,
    marginTop: 24 },
});
