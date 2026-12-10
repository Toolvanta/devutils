// OKLab / OKLCH conversion (Bjorn Ottosson's published matrices) and gamut mapping by chroma reduction.
import { clamp, linearToSrgb, srgbToLinear, type RGB } from "./color.ts";

export type OKLCH = { l: number; c: number; h: number }; // l 0-1, c ~0-0.4, h degrees 0-360

export function rgbToOklab(c: RGB): { l: number; a: number; b: number } {
  const r = srgbToLinear(c.r);
  const g = srgbToLinear(c.g);
  const b = srgbToLinear(c.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Linear-light RGB (unclamped, may be outside 0-1) from OKLab. */
function oklabToLinear(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function rgbToOklch(c: RGB): OKLCH {
  const { l, a, b } = rgbToOklab(c);
  const chroma = Math.hypot(a, b);
  const h = chroma < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { l, c: chroma, h };
}

const EPS = 1e-6;

function inGamut(lin: [number, number, number]): boolean {
  return lin.every((v) => v >= -EPS && v <= 1 + EPS);
}

function labFromLch(l: number, c: number, h: number): [number, number, number] {
  const rad = (h * Math.PI) / 180;
  return oklabToLinear(l, c * Math.cos(rad), c * Math.sin(rad));
}

/** OKLCH to sRGB. If out of gamut, chroma is reduced (lightness and hue kept) until it fits. */
export function oklchToRgb(color: OKLCH): RGB {
  const l = clamp(color.l, 0, 1);
  let lin = labFromLch(l, color.c, color.h);
  if (!inGamut(lin)) {
    let lo = 0;
    let hi = color.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(labFromLch(l, mid, color.h))) lo = mid;
      else hi = mid;
    }
    lin = labFromLch(l, lo, color.h);
  }
  return { r: linearToSrgb(lin[0]), g: linearToSrgb(lin[1]), b: linearToSrgb(lin[2]) };
}

/** Rounds each channel to a whole 0-255 value (what a hex colour actually stores). */
export function roundRgb(c: RGB): RGB {
  return { r: Math.round(clamp(c.r, 0, 255)), g: Math.round(clamp(c.g, 0, 255)), b: Math.round(clamp(c.b, 0, 255)) };
}

export function oklchString(c: OKLCH): string {
  return `oklch(${(c.l * 100).toFixed(1)}% ${c.c.toFixed(3)} ${c.h.toFixed(1)})`;
}
