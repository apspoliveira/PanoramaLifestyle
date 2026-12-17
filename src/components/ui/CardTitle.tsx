import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

interface CardTitleProps {
  children: ReactNode;
  color: string;
  style?: StyleProp<TextStyle>;
}

export function CardTitle({ children, color, style }: CardTitleProps) {
  return <Text style={[styles.title, { color }, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
});
