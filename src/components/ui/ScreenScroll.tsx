import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

/** The page background, so titles placed straight on it can pick a readable text colour. */
export const ScreenBackground = createContext<string | undefined>(undefined);
export const useScreenBackground = () => useContext(ScreenBackground);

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
      <ScreenBackground.Provider value={background}>
        <View style={styles.inner}>{children}</View>
      </ScreenBackground.Provider>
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
