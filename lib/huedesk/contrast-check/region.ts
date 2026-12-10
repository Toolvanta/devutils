// Worst-case contrast of text over an image region.
import { type RGB } from "./color.ts";
import { contrastRatio, meets } from "./wcag.ts";

export type Rect = { x: number; y: number; w: number; h: number }; // fractions 0-1 of the image

export type RegionStats = {
  pixels: number;
  worst: { rgb: RGB; ratio: number } | null;
  best: { rgb: RGB; ratio: number } | null;
  /** Share of sampled pixels (0-1) below 4.5:1 / 3:1. */
  failAA: number;
  failLarge: number;
};

/** RGBA pixel data (like ImageData.data). Transparent pixels are flattened over white. */
export function analyseRegion(data: Uint8ClampedArray, width: number, height: number, rect: Rect, text: RGB): RegionStats {
  const x0 = Math.max(0, Math.min(width - 1, Math.floor(rect.x * width)));
  const y0 = Math.max(0, Math.min(height - 1, Math.floor(rect.y * height)));
  const x1 = Math.max(x0 + 1, Math.min(width, Math.ceil((rect.x + rect.w) * width)));
  const y1 = Math.max(y0 + 1, Math.min(height, Math.ceil((rect.y + rect.h) * height)));
  let worst: RegionStats["worst"] = null;
  let best: RegionStats["best"] = null;
  let n = 0;
  let failAA = 0;
  let failLarge = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4;
      const a = data[i + 3] / 255;
      const rgb = {
        r: data[i] * a + 255 * (1 - a),
        g: data[i + 1] * a + 255 * (1 - a),
        b: data[i + 2] * a + 255 * (1 - a),
      };
      const ratio = contrastRatio(text, rgb);
      n++;
      if (!meets(ratio, 4.5)) failAA++;
      if (!meets(ratio, 3)) failLarge++;
      if (!worst || ratio < worst.ratio) worst = { rgb, ratio };
      if (!best || ratio > best.ratio) best = { rgb, ratio };
    }
  }
  return { pixels: n, worst, best, failAA: n ? failAA / n : 0, failLarge: n ? failLarge / n : 0 };
}
