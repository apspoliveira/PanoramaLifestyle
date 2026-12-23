import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

const useNativeDriver = Platform.OS !== 'web';

/**
 * Small reward for ticking a habit: the icon springs up and a ring spreads out and fades.
 * Nothing moves on first render or when the box is cleared, and not at all with Reduce Motion.
 */
export function useTickAnimation(checked: boolean) {
  const [scale] = useState(() => new Animated.Value(1));
  const [ring] = useState(() => new Animated.Value(0));
  const first = useRef(true);
  const previous = useRef(checked);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      previous.current = checked;
      return;
    }
    const justChecked = checked && !previous.current;
    previous.current = checked;
    if (!justChecked || reduceMotion) return;
    scale.setValue(0.7);
    ring.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 160, useNativeDriver }),
      Animated.timing(ring, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver }),
    ]).start();
  }, [checked, reduceMotion, scale, ring]);

  const ringStyle = {
    opacity: ring.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.45, 0] }),
    transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
  };
  return { scale, ringStyle };
}
