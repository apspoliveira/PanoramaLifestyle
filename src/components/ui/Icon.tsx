import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { type IconSpec } from '@/theme';

export type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

interface IconProps {
  icon: IconSpec;
  size?: number;
  color: string;
}

export function Icon({ icon, size = 24, color }: IconProps) {
  if (icon.family === 'community') {
    const name = icon.name as ComponentProps<typeof MaterialCommunityIcons>['name'];
    return <MaterialCommunityIcons name={name} size={size} color={color} />;
  }
  return <MaterialIcons name={icon.name as MaterialIconName} size={size} color={color} />;
}
