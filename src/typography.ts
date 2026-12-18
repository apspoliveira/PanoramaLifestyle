import type { TextStyle } from 'react-native';

/**
 * Type scale: base 16, ratio 1.25 (major third), no body text under 16 and nothing under 14
 * except the 12px eyebrow/micro roles, which stay short, bold and lightly tracked (≤ 0.04em).
 * React Native scales every size with the user's system font setting, so these act like `rem`.
 *
 *   14 caption/label   16 body   20 lead   25 title   31 heading   49 display
 */
const style = <T extends TextStyle>(value: T) => value;

/**
 * Families follow newstart.pt: a warm serif (Caudex, the one that site loads from Google Fonts)
 * for headings, and a rounded humanist sans (Nunito Sans, the free relative of its Avenir/Brandon body type).
 * Each weight is its own family because React Native ignores `fontWeight` for custom fonts on Android.
 */
export const Fonts = {
  body: 'NunitoSans_400Regular',
  medium: 'NunitoSans_500Medium',
  semibold: 'NunitoSans_600SemiBold',
  bold: 'NunitoSans_700Bold',
  heading: 'Caudex_700Bold',
  serif: 'Caudex_400Regular',
  serifItalic: 'Caudex_400Regular_Italic',
} as const;

export const Type = {
  /** Short uppercase section labels. 12px is the only size below 14. */
  eyebrow: style({ fontFamily: Fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 0.5, textTransform: 'uppercase' }),
  /** Very short words such as tab names. */
  micro: style({ fontFamily: Fonts.semibold, fontSize: 12, lineHeight: 16 }),
  /** Dates, descriptions, helper text, toasts. */
  caption: style({ fontFamily: Fonts.body, fontSize: 14, lineHeight: 20 }),
  /** Secondary labels and links. */
  label: style({ fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20 }),
  /** Running text. */
  body: style({ fontFamily: Fonts.body, fontSize: 16, lineHeight: 24 }),
  /** List item titles, button labels. */
  bodyStrong: style({ fontFamily: Fonts.bold, fontSize: 16, lineHeight: 24 }),
  /** Screen header titles, card hero titles. */
  lead: style({ fontFamily: Fonts.heading, fontSize: 20, lineHeight: 26 }),
  title: style({ fontFamily: Fonts.heading, fontSize: 25, lineHeight: 30 }),
  heading: style({ fontFamily: Fonts.heading, fontSize: 31, lineHeight: 36 }),
  /** Big numbers (counters); digits keep a fixed width so they don't jitter while changing. */
  display: style({ fontFamily: Fonts.heading, fontSize: 49, lineHeight: 56, fontVariant: ['tabular-nums'] }),
} as const;
