import { parseDecimal, parseInteger } from '@/utils/numbers';

/** Plausible ranges for the profile fields, shared by the setup and settings screens. */
export const PROFILE_LIMITS = {
  age: { min: 1, max: 120, parse: parseInteger },
  weight: { min: 20, max: 300, parse: parseDecimal },
  height: { min: 100, max: 250, parse: parseDecimal },
} as const;

export type ProfileField = keyof typeof PROFILE_LIMITS;

/** True when the text is filled in but is not a number inside the allowed range. */
export function isOutOfRange(field: ProfileField, text: string): boolean {
  if (!text.trim()) return false;
  const { min, max, parse } = PROFILE_LIMITS[field];
  const value = parse(text.trim());
  return Number.isNaN(value) || value < min || value > max;
}
