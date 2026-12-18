import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { Type } from '@/typography';


interface CardTitleProps {
  children: ReactNode;
  color: string;
  style?: StyleProp<TextStyle>;
}

export function CardTitle({ children, color, style }: CardTitleProps) {
  return <Text role="heading" aria-level={3} style={[styles.title, { color: color }, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { ...Type.label, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
});
