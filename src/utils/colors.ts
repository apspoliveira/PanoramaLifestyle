/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const cache = new Map<string, string>();

/**
 * The pillar colour, darkened just enough to reach `min` contrast on white (4.5 = WCAG AA for body text).
 * Pillar colours stay as they are for fills and icons; this is for text on light cards.
 */
export function readableOnWhite(hex: string, min = 4.5): string {
  const key = `${hex}:${min}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const h = hex.replace('#', '');
  const base = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  let out = hex;
  for (let k = 0; k <= 20 && contrastRatio('#FFFFFF', out) < min; k++) {
    const f = 1 - (k + 1) * 0.04;
    out = '#' + base.map((v) => Math.round(v * f).toString(16).padStart(2, '0')).join('');
  }
  cache.set(key, out);
  return out;
}

/** White text on dark/saturated backgrounds, near-black on light ones (sun, water, amber...), whichever reaches AA. */
export function onColor(background: string): string {
  return contrastRatio('#FFFFFF', background) >= 4.5 ? '#FFFFFF' : '#1C1B1F';
}
