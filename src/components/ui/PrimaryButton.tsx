import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Colors } from '@/theme';
import { Type } from '@/typography';

export function PrimaryButton({
  label,
  onPress,
  color,
  textColor = Colors.white,
  disabled = false,
  height = 56,
  radius = 12,
  style,
}: {
  label: string;
  onPress: () => void;
  color: string;
  textColor?: string;
  disabled?: boolean;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      disabled={disabled}
      aria-disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: color, minHeight: height, borderRadius: radius, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}>
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  label: {
    color: Colors.white,
    ...Type.bodyStrong,
  },
});
