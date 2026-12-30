export interface CheerfulPreset {
  id: string;
  hex: string;
  labelAr: string;
  labelEn: string;
}

export const CHEERFUL_ACCENT_PRESETS: CheerfulPreset[] = [
  { id: 'mint', hex: '#0f9688', labelAr: 'نعناع تركوازي', labelEn: 'Mint Teal' },
  { id: 'sky', hex: '#2f80c7', labelAr: 'سماوي هادئ', labelEn: 'Calm Sky' },
  { id: 'coral', hex: '#df6b53', labelAr: 'مرجان مشرق', labelEn: 'Cheerful Coral' },
  { id: 'honey', hex: '#d98a1c', labelAr: 'عسل دافئ', labelEn: 'Warm Honey' },
  { id: 'berry', hex: '#b84c82', labelAr: 'توت ناعم', labelEn: 'Soft Berry' },
  { id: 'lavender', hex: '#7457c9', labelAr: 'خزامى مريح', labelEn: 'Gentle Lavender' },
  { id: 'meadow', hex: '#3e8e56', labelAr: 'أخضر ربيعي', labelEn: 'Spring Green' },
  { id: 'mango', hex: '#d96e26', labelAr: 'مانجو لطيف', labelEn: 'Soft Mango' },
];

export const CUSTOM_ACCENT_CSS_KEYS = [
  '--primary',
  '--primary-hover',
  '--primary-soft',
  '--accent',
  '--accent-soft',
  '--accent-text',
  '--topbar-bg',
  '--topbar-text',
  '--banner-grad',
] as const;

export type CustomAccentCssKey = (typeof CUSTOM_ACCENT_CSS_KEYS)[number];

export interface DerivedAccentTheme {
  vars: Record<CustomAccentCssKey, string>;
  adjustedForReadability: boolean;
  contrastWithWhite: number;
  normalizedHex: string;
  companionHex: string;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface HslColor {
  h: number;
  s: number;
  l: number;
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapHue(hue: number): number {
  const mod = hue % 360;
  return mod < 0 ? mod + 360 : mod;
}

function hexToRgb(hex: string): RgbColor {
  const value = hex.replace('#', '');
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: RgbColor): string {
  const toByte = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;

  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }

  return { h: h * 60, s, l };
}

function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hue = wrapHue(h) / 360;
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hueToChannel = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  return {
    r: hueToChannel(hue + 1 / 3) * 255,
    g: hueToChannel(hue) * 255,
    b: hueToChannel(hue - 1 / 3) * 255,
  };
}

function hslToHex(hsl: HslColor): string {
  return rgbToHex(hslToRgb(hsl));
}

function relativeLuminance({ r, g, b }: RgbColor): number {
  const linear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrastRatio(rgbA: RgbColor, rgbB: RgbColor): number {
  const la = relativeLuminance(rgbA);
  const lb = relativeLuminance(rgbB);
  const brighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (brighter + 0.05) / (darker + 0.05);
}

const WHITE_RGB: RgbColor = { r: 255, g: 255, b: 255 };

/**
 * Generates an eye-friendly, contrast-safe set of CSS variables for the entire
 * smart cart UI from any shopper-selected hex color. Ensures buttons and nav
 * items stay joyful and legible in both Light Mode and Night Mode.
 */
export function deriveCustomAccentVars(rawHex: string, darkMode: boolean): DerivedAccentTheme {
  const normalizedHex = normalizeHex(rawHex) ?? '#0f9688';
  const baseHsl = rgbToHsl(hexToRgb(normalizedHex));

  // Keep saturation cheerful without causing harsh neon glare
  const comfortableSat =
    baseHsl.s < 0.08
      ? baseHsl.s
      : clamp(baseHsl.s, 0.34, darkMode ? 0.68 : 0.76);

  // Start from a comfortable lightness target for Light vs Night mode
  let primaryL = darkMode
    ? clamp(baseHsl.l, 0.34, 0.44)
    : clamp(baseHsl.l, 0.28, 0.42);

  let primaryRgb = hslToRgb({ h: baseHsl.h, s: comfortableSat, l: primaryL });
  let ratio = contrastRatio(primaryRgb, WHITE_RGB);

  // Ensure crisp readability for white text on primary buttons/nav (WCAG AA >= 4.5)
  while (ratio < 4.55 && primaryL > 0.16) {
    primaryL -= 0.02;
    primaryRgb = hslToRgb({ h: baseHsl.h, s: comfortableSat, l: primaryL });
    ratio = contrastRatio(primaryRgb, WHITE_RGB);
  }

  const primaryHex = rgbToHex(primaryRgb);
  const adjustedForReadability =
    Math.abs(primaryL - baseHsl.l) > 0.08 || Math.abs(comfortableSat - baseHsl.s) > 0.16;

  // Cheerful companion accent (gentle warm/analogous shift) bright enough for dark ink
  const companionHue = wrapHue(baseHsl.h + (baseHsl.h >= 20 && baseHsl.h <= 95 ? -38 : 38));
  const companionSat = baseHsl.s < 0.08 ? 0.28 : clamp(comfortableSat * 0.92, 0.42, 0.72);
  const companionL = darkMode ? 0.66 : 0.63;
  const companionHex = hslToHex({ h: companionHue, s: companionSat, l: companionL });
  const companionRgb = hexToRgb(companionHex);

  const primaryHoverHex = hslToHex({
    h: baseHsl.h,
    s: comfortableSat,
    l: darkMode ? clamp(primaryL + 0.07, 0.22, 0.56) : clamp(primaryL - 0.07, 0.14, 0.46),
  });

  const primarySoft = darkMode
    ? `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.20)`
    : hslToHex({ h: baseHsl.h, s: clamp(comfortableSat * 0.55, 0.14, 0.42), l: 0.94 });

  const accentSoft = darkMode
    ? `rgba(${companionRgb.r}, ${companionRgb.g}, ${companionRgb.b}, 0.18)`
    : hslToHex({ h: companionHue, s: clamp(companionSat * 0.6, 0.22, 0.55), l: 0.93 });

  const accentText = darkMode
    ? hslToHex({ h: companionHue, s: clamp(companionSat * 0.85, 0.35, 0.78), l: 0.82 })
    : hslToHex({ h: companionHue, s: clamp(companionSat * 0.9, 0.45, 0.78), l: 0.28 });

  const topbarBg = darkMode
    ? hslToHex({ h: baseHsl.h, s: clamp(comfortableSat * 0.45, 0.12, 0.35), l: 0.09 })
    : hslToHex({ h: baseHsl.h, s: clamp(comfortableSat * 0.62, 0.18, 0.52), l: 0.20 });

  const topbarText = hslToHex({ h: baseHsl.h, s: clamp(comfortableSat * 0.35, 0.08, 0.35), l: 0.96 });

  const gradStart = darkMode
    ? hslToHex({ h: baseHsl.h, s: clamp(comfortableSat * 0.55, 0.18, 0.46), l: 0.14 })
    : hslToHex({ h: baseHsl.h, s: clamp(comfortableSat * 0.82, 0.25, 0.68), l: clamp(primaryL - 0.10, 0.18, 0.34) });

  const gradMid = darkMode
    ? hslToHex({ h: baseHsl.h, s: clamp(comfortableSat * 0.72, 0.25, 0.58), l: 0.26 })
    : primaryHex;

  const gradEnd = darkMode
    ? hslToHex({ h: companionHue, s: clamp(companionSat * 0.62, 0.22, 0.52), l: 0.32 })
    : hslToHex({ h: companionHue, s: clamp(companionSat * 0.88, 0.35, 0.74), l: 0.52 });

  return {
    vars: {
      '--primary': primaryHex,
      '--primary-hover': primaryHoverHex,
      '--primary-soft': primarySoft,
      '--accent': companionHex,
      '--accent-soft': accentSoft,
      '--accent-text': accentText,
      '--topbar-bg': topbarBg,
      '--topbar-text': topbarText,
      '--banner-grad': `linear-gradient(130deg, ${gradStart} 0%, ${gradMid} 58%, ${gradEnd} 100%)`,
    },
    adjustedForReadability,
    contrastWithWhite: Number(ratio.toFixed(1)),
    normalizedHex,
    companionHex,
  };
}
