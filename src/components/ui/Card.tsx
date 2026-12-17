import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors } from '@/theme';

export function Card({
  children,
  style,
  radius = 24,
  padding = 16,
  color = Colors.white,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  padding?: number;
  color?: string;
}) {
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: color, borderRadius: radius, padding },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.08)',
  },
});
