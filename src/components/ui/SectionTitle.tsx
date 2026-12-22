import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import { onColor } from '@/utils/colors';
import { useScreenBackground } from './ScreenScroll';
import { Type } from '@/typography';

export function SectionTitle({ children, color }: { children: ReactNode; color?: string }) {
  const background = useScreenBackground();
  const textColor = color ?? (background ? onColor(background) : '#FFFFFF');
  return <Text role="heading" aria-level={2} style={[styles.title, { color: textColor }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { ...Type.eyebrow, marginStart: 4,
    marginBottom: 12 },
});
