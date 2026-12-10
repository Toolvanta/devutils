// APCA lightness contrast (Lc), informational only ("WCAG 3 draft").
// Implemented independently from the published SAPC-8 / APCA 0.0.98G-4g constants and formula.
// The apca-w3 package is NOT bundled and none of its code or lookup tables is copied; its licence
// terms were not confirmed for this project. Lc ranges are used as general guidance, not as a standard.
import { type RGB } from "./color.ts";

const MAIN_TRC = 2.4;
const COEF = { r: 0.2126729, g: 0.7151522, b: 0.072175 } as const;
const NORM_BG = 0.56;
const NORM_TXT = 0.57;
const REV_TXT = 0.62;
const REV_BG = 0.65;
const BLK_THRS = 0.022;
const BLK_CLMP = 1.414;
const SCALE = 1.14;
const OFFSET = 0.027;
const DELTA_Y_MIN = 0.0005;
const LO_CLIP = 0.1;

/** APCA "screen luminance" Y (simple 2.4 exponent, not the piecewise sRGB curve). */
export function apcaY(c: RGB): number {
  const f = (v: number) => Math.pow(Math.min(255, Math.max(0, v)) / 255, MAIN_TRC);
  return COEF.r * f(c.r) + COEF.g * f(c.g) + COEF.b * f(c.b);
}

/**
 * Lc for text colour on a background. Positive = dark text on light background,
 * negative = light text on dark background. Magnitude roughly 0-108.
 */
export function apcaLc(text: RGB, background: RGB): number {
  let yTxt = apcaY(text);
  let yBg = apcaY(background);
  if (yTxt < BLK_THRS) yTxt += Math.pow(BLK_THRS - yTxt, BLK_CLMP);
  if (yBg < BLK_THRS) yBg += Math.pow(BLK_THRS - yBg, BLK_CLMP);
  if (Math.abs(yBg - yTxt) < DELTA_Y_MIN) return 0;
  let out: number;
  if (yBg > yTxt) {
    const sapc = (Math.pow(yBg, NORM_BG) - Math.pow(yTxt, NORM_TXT)) * SCALE;
    out = sapc < LO_CLIP ? 0 : sapc - OFFSET;
  } else {
    const sapc = (Math.pow(yBg, REV_BG) - Math.pow(yTxt, REV_TXT)) * SCALE;
    out = sapc > -LO_CLIP ? 0 : sapc + OFFSET;
  }
  return out * 100;
}

export type ApcaUse = { min: number; label: string };

/** General reading of Lc levels (from public APCA guidance); not normative. */
export const APCA_LEVELS: ApcaUse[] = [
  { min: 90, label: "Preferred for body text, any weight" },
  { min: 75, label: "Minimum for body text (about 18 px regular or 14 px bold and up)" },
  { min: 60, label: "Content text such as labels and captions at larger sizes (about 24 px regular, 16 px bold)" },
  { min: 45, label: "Large headlines (about 36 px regular, 24 px bold); not for body text" },
  { min: 30, label: "Spot text and placeholders only; do not rely on it for reading" },
  { min: 15, label: "Non-text only (borders, decorative); not suitable for text" },
];

export function apcaLevel(lc: number): ApcaUse | null {
  const v = Math.abs(lc);
  return APCA_LEVELS.find((l) => v >= l.min) ?? null;
}

/**
 * Minimum Lc by font size/weight as a simple guide (px): [size, weight] to Lc.
 * Derived from the coarse APCA bronze guidance, rounded to the levels above.
 */
const FONT_GUIDE: { size: number; w400: number; w700: number }[] = [
  { size: 12, w400: 90, w700: 75 },
  { size: 14, w400: 90, w700: 75 },
  { size: 16, w400: 90, w700: 75 },
  { size: 18, w400: 75, w700: 60 },
  { size: 24, w400: 60, w700: 45 },
  { size: 32, w400: 50, w700: 45 },
  { size: 48, w400: 45, w700: 30 },
];

export function apcaFontTable(lc: number): { size: number; w400: boolean; w700: boolean; need400: number; need700: number }[] {
  const v = Math.abs(lc);
  return FONT_GUIDE.map((r) => ({
    size: r.size,
    need400: r.w400,
    need700: r.w700,
    w400: v >= r.w400,
    w700: v >= r.w700,
  }));
}
