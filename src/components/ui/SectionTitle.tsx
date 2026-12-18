import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Colors } from '@/theme';
import { Type } from '@/typography';

export function SectionTitle({ children, color = Colors.white }: { children: ReactNode; color?: string }) {
  return <Text role="heading" aria-level={2} style={[styles.title, { color }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { ...Type.eyebrow, marginStart: 4,
    marginBottom: 12 },
});
