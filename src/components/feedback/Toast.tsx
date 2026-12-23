import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Type } from '@/typography';

const useNativeDriver = Platform.OS !== 'web';
const FADE_IN_DURATION_MS = 150;
const FADE_OUT_DURATION_MS = 250;
const VISIBLE_DURATION_MS = 2200;

const ToastContext = createContext<(message: string) => void>(() => {});

/** Lightweight replacement for Android's Toast.makeText(...).show(). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const insets = useSafeAreaInsets();

  const show = useCallback(
    (text: string) => {
      clearTimeout(timer.current);
      setMessage(text);
      Animated.timing(opacity, {
        toValue: 1,
        duration: FADE_IN_DURATION_MS,
        useNativeDriver,
      }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, {
          toValue: 0,
          duration: FADE_OUT_DURATION_MS,
          useNativeDriver,
        }).start(({ finished }) => {
          if (finished) setMessage(null);
        });
      }, VISIBLE_DURATION_MS);
    },
    [opacity],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message !== null && (
        <Animated.View role="alert" aria-live="polite" style={[styles.toast, { bottom: insets.bottom + 48, opacity }]}>
          <Text style={styles.text}>{message}</Text>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '85%',
    backgroundColor: 'rgba(40, 40, 40, 0.92)',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 10,
    pointerEvents: 'none',
  },
  text: { ...Type.caption, color: '#FFFFFF',
    textAlign: 'center' },
});
