import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

export function ScreenScroll({
  background,
  children,
  keyboardShouldPersistTaps,
}: {
  background: string;
  children: ReactNode;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
}) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: background }}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      contentContainerStyle={styles.content}>
      <View style={styles.inner}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 135,
  },
  inner: { width: '100%', maxWidth: 760, alignSelf: 'center' },
});
