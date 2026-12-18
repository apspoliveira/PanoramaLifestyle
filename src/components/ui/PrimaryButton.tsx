import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Colors } from '@/theme';
import { Type } from '@/typography';

export function PrimaryButton({
  label,
  onPress,
  color,
  textColor = Colors.white,
  height = 56,
  radius = 12,
  style,
}: {
  label: string;
  onPress: () => void;
  color: string;
  textColor?: string;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: color, minHeight: height, borderRadius: radius, opacity: pressed ? 0.85 : 1 },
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
