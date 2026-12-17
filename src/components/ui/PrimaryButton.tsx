import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Colors } from '@/theme';

export function PrimaryButton({
  label,
  onPress,
  color,
  height = 56,
  radius = 12,
  fontSize = 16,
  style,
}: {
  label: string;
  onPress: () => void;
  color: string;
  height?: number;
  radius?: number;
  fontSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: color, height, borderRadius: radius, opacity: pressed ? 0.85 : 1 },
        style,
      ]}>
      <Text style={[styles.label, { fontSize }]}>{label}</Text>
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
    fontWeight: '700',
  },
});
