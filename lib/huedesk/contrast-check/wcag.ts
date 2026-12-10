// WCAG 2.x relative luminance and contrast ratio, with the rounding rule documented below.
import { compositeOver, parseColor, srgbToLinear, type RGB, type RGBA } from "./color.ts";

/** Relative luminance per WCAG 2.2 (sRGB, 0-1). */
export function luminance(c: RGB): number {
  return 0.2126 * srgbToLinear(c.r) + 0.7152 * srgbToLinear(c.g) + 0.0722 * srgbToLinear(c.b);
}

/** Contrast ratio (1-21) between two opaque colours. Order does not matter. */
export function contrastRatio(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Floors to 2 decimals. WCAG says ratios must not be rounded up: 4.499 does NOT meet 4.5.
 * A tiny epsilon stops float noise turning an exact 4.5 into 4.49.
 */
export function floorRatio(ratio: number): number {
  return Math.floor(ratio * 100 + 1e-7) / 100;
}

export function formatRatio(ratio: number): string {
  return `${floorRatio(ratio).toFixed(2)}:1`;
}

/** Does a ratio meet a threshold (compared unrounded, with float tolerance only). */
export function meets(ratio: number, threshold: number): boolean {
  return ratio >= threshold - 1e-9;
}

export type WcagLevel = "AA" | "AAA";
export const THRESHOLDS = {
  AA: { normal: 4.5, large: 3, ui: 3 },
  AAA: { normal: 7, large: 4.5, ui: 3 },
} as const;

export type WcagResult = {
  ratio: number;
  display: string;
  aaNormal: boolean;
  aaaNormal: boolean;
  aaLarge: boolean;
  aaaLarge: boolean;
  ui: boolean;
};

export function wcagResult(ratio: number): WcagResult {
  return {
    ratio,
    display: formatRatio(ratio),
    aaNormal: meets(ratio, 4.5),
    aaaNormal: meets(ratio, 7),
    aaLarge: meets(ratio, 3),
    aaaLarge: meets(ratio, 4.5),
    ui: meets(ratio, 3),
  };
}

export type Resolved = {
  fg: RGB; // effective foreground after compositing
  bg: RGB; // effective background after compositing
  ratio: number;
  fgAlpha: number;
  bgAlpha: number;
};

/**
 * Resolves fg/bg strings to effective opaque colours. A translucent background is composited over
 * `underlying` first; then a translucent foreground is composited over that background.
 */
export function resolvePair(fgText: string, bgText: string, underlyingText = "#ffffff"): Resolved | null {
  const fg = parseColor(fgText);
  const bg = parseColor(bgText);
  const under = parseColor(underlyingText) ?? { r: 255, g: 255, b: 255, a: 1 };
  if (!fg || !bg) return null;
  const base: RGB = compositeOver(under as RGBA, { r: 255, g: 255, b: 255 });
  const effBg = compositeOver(bg, base);
  const effFg = compositeOver(fg, effBg);
  return { fg: effFg, bg: effBg, ratio: contrastRatio(effFg, effBg), fgAlpha: fg.a, bgAlpha: bg.a };
}
