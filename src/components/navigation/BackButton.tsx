import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useI18n } from '@/i18n';
import { Colors } from '@/theme';

/** Header back arrow: returns to the screen seen before, as it was left; `fallback` covers a fresh start. */
export function BackButton({ fallback }: { fallback: '/talks' | '/home' }) {
  const { t } = useI18n();
  return (
    <Pressable
      role="button"
      aria-label={t('button_text_back')}
      onPress={() => (router.canGoBack() ? router.back() : router.navigate(fallback))}
      style={styles.button}>
      <MaterialIcons name="arrow-back" size={24} color={Colors.hintCardBg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginStart: 4,
  },
});
