import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import type { MaterialIconName } from '@/components/ui';
import { Type } from '@/typography';

interface Props extends Omit<TextInputProps, 'style'> {
  label: string;
  color: string;
  icon?: MaterialIconName;
  suffix?: string;
  style?: StyleProp<ViewStyle>;
}

/** Material "outlined" text field, as used on the setup and settings screens. */
export function OutlinedInput({ label, color, icon, suffix, style, onFocus, onBlur, ...inputProps }: Props) {
  const [focused, setFocused] = useState(false);

  const handleFocus: TextInputProps['onFocus'] = (event) => {
    setFocused(true);
    onFocus?.(event);
  };

  const handleBlur: TextInputProps['onBlur'] = (event) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={style}>
      <Text style={[styles.label, { color: focused ? color : '#49454F' }]}>{label}</Text>
      <View style={[styles.box, { borderColor: focused ? color : '#79747E' }]}>
        {icon ? <MaterialIcons name={icon} size={22} color="#49454F" /> : null}
        <TextInput
          {...inputProps}
          aria-label={label}
          placeholderTextColor="#6B6B6B"
          style={[styles.input, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...Type.label, marginBottom: 6,
    marginStart: 4 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 52,
  },
  input: { ...Type.body, flex: 1,
    color: '#1C1B1F',
    paddingVertical: 12,
    minWidth: 0 },
  suffix: { ...Type.body, color: '#49454F' },
});
