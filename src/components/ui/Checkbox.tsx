import { MaterialIcons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';
import { successFeedback, tapFeedback } from '@/utils/haptics';
import { useTickAnimation } from './useTickAnimation';


export function Checkbox({
  checked,
  onToggle,
  color,
  label,
  labelStyle,
}: {
  checked: boolean;
  onToggle: (checked: boolean) => void;
  color: string;
  label: string;
  labelStyle?: StyleProp<TextStyle>;
}) {
  const { scale, ringStyle } = useTickAnimation(checked);
  const tint = readableOnWhite(color, 3);
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      onPress={() => {
        if (checked) tapFeedback();
        else successFeedback();
        onToggle(!checked);
      }}
      hitSlop={4}
      style={styles.row}>
      <View style={styles.box}>
        <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: tint }, ringStyle]} />
        <Animated.View style={{ transform: [{ scale }] }}>
          <MaterialIcons name={checked ? 'check-box' : 'check-box-outline-blank'} size={26} color={tint} />
        </Animated.View>
      </View>
      <Text style={[styles.label, labelStyle]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
    minHeight: 44,
  },
  box: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 6, borderWidth: 3 },
  label: { ...Type.bodyStrong, textTransform: 'uppercase', flex: 1 },
});
