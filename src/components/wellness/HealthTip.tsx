import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { rotatingTips } from '@/data/principles';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { Colors, type SectionId } from '@/theme';
import { Type } from '@/typography';
import { contrastRatio, readableOnWhite } from '@/utils/colors';

export type HintVariant = 'light' | 'translucent' | 'dark';

const useNativeDriver = Platform.OS !== 'web';

interface VariantStyle {
  background: string;
  label?: string;
  text: string;
  labelOpacity: number;
}

const VARIANTS: Record<HintVariant, VariantStyle> = {
  // Android used white text on this near-white card, which was unreadable; text uses a dark slate instead.
  light: {
    background: 'rgba(255, 255, 255, 0.8)',
    text: '#334155',
    labelOpacity: 1,
  },
  translucent: {
    background: 'rgba(255, 255, 255, 0.2)',
    label: Colors.white,
    text: Colors.white,
    labelOpacity: 0.9,
  },
  dark: {
    background: Colors.hintCardBg,
    label: Colors.textMiddle,
    text: Colors.white,
    labelOpacity: 1,
  },
};

interface Props {
  hintKeys: StringKey[];
  /** Time each tip stays on screen. */
  intervalMs?: number;
  /** Adds this pillar's "dicas importantes" to the rotation. */
  section?: SectionId;
  /** Tighter padding for screens where space is at a premium. */
  compact?: boolean;
  /** Extra tips (already translated) added to the rotation. */
  extraTips?: string[];
  variant: HintVariant;
  color: string;
}

/** Rotating "health hint" card (slide in from the left, out to the right). */
export function HealthTip({ hintKeys, intervalMs = 5500, section, extraTips, compact = false, variant, color }: Props) {
  const { t } = useI18n();
  const tips = useMemo(
    () => [...hintKeys.map((key) => t(key)), ...(section ? rotatingTips(section) : []), ...(extraTips ?? [])],
    [hintKeys, section, extraTips, t],
  );
  // Start on a random tip so the first one isn't always the same.
  const [index, setIndex] = useState(() => Math.floor(Math.random() * tips.length));
  const [translateX] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));
  const width = useRef(320);
  const base = VARIANTS[variant];
  // The translucent card sits on the pillar colour; light colours (sun, water, amber) need dark text for AA contrast.
  const darkText = variant === 'translucent' && contrastRatio('#FFFFFF', color) < 4.5;
  const variantStyle = darkText
    ? { ...base, text: '#1C1B1F', label: '#1C1B1F' }
    : variant === 'light'
      ? { ...base, label: readableOnWhite(color) }
      : base;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // WCAG 2.2.2: auto-rotating content stops when the user asks for reduced motion.
    if (reduceMotion) return;
    const id = setInterval(() => {
      Animated.parallel([
        Animated.timing(translateX, { toValue: width.current, duration: 250, useNativeDriver }),
        Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver }),
      ]).start(() => {
        setIndex((i) => (i + 1) % tips.length);
        translateX.setValue(-width.current);
        Animated.parallel([
          Animated.timing(translateX, { toValue: 0, duration: 300, useNativeDriver }),
          Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver }),
        ]).start();
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, tips.length, translateX, opacity, reduceMotion]);

  return (
    <View
      style={[styles.card, compact && styles.compact, { backgroundColor: variantStyle.background }]}
      onLayout={(event) => {
        width.current = event.nativeEvent.layout.width;
      }}>
      <Text
        style={[
          styles.label,
          { color: variantStyle.label ?? color, opacity: variantStyle.labelOpacity },
        ]}>
        {t('health_hint_label')}
      </Text>
      <Animated.Text
        style={[
          styles.text,
          { color: variantStyle.text, opacity, transform: [{ translateX }] },
        ]}>
        {tips[index % tips.length]}
      </Animated.Text>
      {reduceMotion && tips.length > 1 && (
        // Reduce Motion stops the auto-rotation, so the user moves through the tips by hand.
        <Pressable
          role="button"
          aria-label={t('health_hint_next')}
          onPress={() => setIndex((i) => (i + 1) % tips.length)}
          style={({ pressed }) => [styles.next, pressed && { opacity: 0.7 }]}>
          <Text style={[styles.nextText, { color: variantStyle.label ?? color }]}>{t('health_hint_next')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    overflow: 'hidden',
    minHeight: 104,
  },
  compact: { padding: 14, marginBottom: 16, minHeight: 88 },
  label: { ...Type.eyebrow, marginBottom: 8 },
  text: { ...Type.body },
  next: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 4 },
  nextText: { ...Type.label },
});
