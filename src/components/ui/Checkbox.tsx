import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { Type } from '@/typography';


export function Checkbox({
  checked,
  onToggle,
  color,
  label,
  labelStyle,
}: {
  checked: boolean;
  onToggle: (checked: boolean) => void;
  color: string;
  label: string;
  labelStyle?: StyleProp<TextStyle>;
}) {
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      onPress={() => onToggle(!checked)}
      hitSlop={4}
      style={styles.row}>
      <MaterialIcons
        name={checked ? 'check-box' : 'check-box-outline-blank'}
        size={26}
        color={color}
      />
      <Text style={[styles.label, labelStyle]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
    minHeight: 44,
  },
  label: { ...Type.bodyStrong, textTransform: 'uppercase', flex: 1 },
});
