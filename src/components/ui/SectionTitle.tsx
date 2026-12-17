import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Colors } from '@/theme';

export function SectionTitle({ children, color = Colors.white }: { children: ReactNode; color?: string }) {
  return <Text style={[styles.title, { color }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginStart: 4,
    marginBottom: 12,
  },
});
