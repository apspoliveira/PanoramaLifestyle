import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

export function ScreenScroll({ background, children }: { background: string; children: ReactNode }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: background }}
      contentContainerStyle={styles.content}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 135,
  },
});
