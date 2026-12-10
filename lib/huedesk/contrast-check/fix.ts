// "Suggest fix": nearest passing colour found by moving OKLCH lightness only (hue and chroma kept,
// chroma reduced only where the colour would otherwise leave the sRGB gamut).
import { toHex, type RGB } from "./color.ts";
import { deltaE2000Rgb } from "./delta.ts";
import { oklchToRgb, rgbToOklch, roundRgb } from "./oklab.ts";
import { apcaLc } from "./apca.ts";
import { contrastRatio, meets } from "./wcag.ts";

export type FixResult = {
  rgb: RGB;
  hex: string;
  /** Lightness change in OKLCH L (0-1 scale; negative = darker). */
  deltaL: number;
  /** CIEDE2000 between the original and the fixed colour. */
  deltaE: number;
};

const STEPS = 200;

/**
 * Finds the passing colour with the smallest lightness change. Searches both lighter and darker,
 * scanning in 0.5% steps until a pass, then bisecting the last step so the change is minimal.
 * Candidates are rounded to whole 0-255 channels before testing, so the result truly passes as a hex.
 * Returns the original colour (deltaL 0) if it already passes, or null if no lightness can pass.
 */
export function minimalLightnessFix(color: RGB, passes: (c: RGB) => boolean): FixResult | null {
  const start = roundRgb(color);
  if (passes(start)) return { rgb: start, hex: toHex(start), deltaL: 0, deltaE: 0 };
  const lch = rgbToOklch(color);
  const at = (l: number) => roundRgb(oklchToRgb({ l, c: lch.c, h: lch.h }));
  let best: FixResult | null = null;
  for (const dir of [1, -1] as const) {
    const end = dir === 1 ? 1 : 0;
    let prev = lch.l;
    let found: number | null = null;
    for (let i = 1; i <= STEPS; i++) {
      const l = lch.l + ((end - lch.l) * i) / STEPS;
      if (passes(at(l))) {
        found = l;
        break;
      }
      prev = l;
    }
    if (found === null) continue;
    let fail = prev;
    let pass = found;
    for (let i = 0; i < 24; i++) {
      const mid = (fail + pass) / 2;
      if (passes(at(mid))) pass = mid;
      else fail = mid;
    }
    const rgb = at(pass);
    const cand: FixResult = { rgb, hex: toHex(rgb), deltaL: pass - lch.l, deltaE: deltaE2000Rgb(color, rgb) };
    if (!best || Math.abs(cand.deltaL) < Math.abs(best.deltaL)) best = cand;
  }
  return best;
}

export type Target = { kind: "ratio"; min: number } | { kind: "apca"; min: number };

export function passesTarget(fg: RGB, bg: RGB, target: Target): boolean {
  return target.kind === "ratio" ? meets(contrastRatio(fg, bg), target.min) : Math.abs(apcaLc(fg, bg)) >= target.min - 1e-9;
}

/** Adjust the foreground or the background so the pair meets the target. */
export function suggestFix(fg: RGB, bg: RGB, adjust: "fg" | "bg", target: Target): FixResult | null {
  return adjust === "fg"
    ? minimalLightnessFix(fg, (c) => passesTarget(c, bg, target))
    : minimalLightnessFix(bg, (c) => passesTarget(fg, c, target));
}

export type BothFix = { fg: FixResult; bg: FixResult; totalDeltaE: number };

/**
 * "Fix both": moves foreground and background lightness together for the smallest total CIEDE2000 change.
 * Scans candidate foreground lightness values (OKLCH L in 2.5% steps, both directions, plus the unchanged colour);
 * for each one, finds the minimal background fix, and keeps the pair with the lowest sum of the two Delta E values.
 * The single-colour fixes are included as candidates, so the result is never worse than adjusting one side.
 */
export function suggestFixBoth(fg: RGB, bg: RGB, target: Target): BothFix | null {
  const lch = rgbToOklch(fg);
  const tryFg = (fgNew: RGB): BothFix | null => {
    const bgFix = minimalLightnessFix(bg, (c) => passesTarget(fgNew, c, target));
    if (!bgFix) return null;
    const fgRounded = roundRgb(fgNew);
    const fgFix: FixResult = { rgb: fgRounded, hex: toHex(fgRounded), deltaL: rgbToOklch(fgRounded).l - lch.l, deltaE: deltaE2000Rgb(fg, fgRounded) };
    return { fg: fgFix, bg: bgFix, totalDeltaE: fgFix.deltaE + bgFix.deltaE };
  };
  let best: BothFix | null = tryFg(fg);
  const only = suggestFix(fg, bg, "fg", target);
  if (only) {
    const bgKeep = roundRgb(bg);
    const cand: BothFix = { fg: only, bg: { rgb: bgKeep, hex: toHex(bgKeep), deltaL: 0, deltaE: 0 }, totalDeltaE: only.deltaE };
    if (!best || cand.totalDeltaE < best.totalDeltaE) best = cand;
  }
  for (let i = 1; i <= 40; i++) {
    for (const dir of [1, -1]) {
      const l = lch.l + dir * i * 0.025;
      if (l < 0 || l > 1) continue;
      const cand = tryFg(oklchToRgb({ l, c: lch.c, h: lch.h }));
      if (cand && (!best || cand.totalDeltaE < best.totalDeltaE - 1e-9)) best = cand;
    }
  }
  return best;
}
