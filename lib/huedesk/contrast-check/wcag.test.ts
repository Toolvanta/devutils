import { test } from "node:test";
import assert from "node:assert/strict";
import { parseColor, toHex, extractColors } from "./color.ts";
import { contrastRatio, floorRatio, formatRatio, luminance, meets, resolvePair, wcagResult } from "./wcag.ts";
import { apcaLc, apcaLevel } from "./apca.ts";
import { rgbToOklch, oklchToRgb } from "./oklab.ts";
import { minimalLightnessFix, suggestFix } from "./fix.ts";
import { deltaE2000 } from "./delta.ts";

const rgb = (s: string) => {
  const c = parseColor(s);
  assert.ok(c, s);
  return c;
};

test("parseColor handles formats", () => {
  assert.deepEqual(rgb("#fff"), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(rgb("#336699"), { r: 51, g: 102, b: 153, a: 1 });
  assert.equal(rgb("#33669980").a.toFixed(2), "0.50");
  assert.deepEqual(rgb("rgb(10, 20, 30)"), { r: 10, g: 20, b: 30, a: 1 });
  assert.deepEqual(rgb("rgb(10 20 30 / 50%)"), { r: 10, g: 20, b: 30, a: 0.5 });
  assert.equal(rgb("rgba(0,0,0,.25)").a, 0.25);
  assert.equal(toHex(rgb("hsl(0 100% 50%)")), "#ff0000");
  assert.equal(toHex(rgb("hsl(120, 100%, 25%)")), "#008000");
  assert.equal(toHex(rgb("rebeccapurple")), "#663399");
  assert.equal(toHex(rgb("white")), "#ffffff");
  assert.equal(toHex(rgb("oklch(62.8% 0.2577 29.23)")), "#ff0000");
  assert.equal(toHex(rgb("hwb(0 0% 0%)")), "#ff0000");
  assert.equal(parseColor("#12"), null);
  assert.equal(parseColor("nonsense"), null);
  assert.equal(parseColor("rgb(1,2)"), null);
  assert.equal(parseColor(""), null);
});

test("extractColors finds literals", () => {
  assert.deepEqual(extractColors("#fff, #000 rgb(1,2,3) tomato banana #FFF"), ["#fff", "#000", "rgb(1,2,3)", "tomato"]);
});

test("luminance and known ratios", () => {
  assert.equal(luminance({ r: 255, g: 255, b: 255 }), 1);
  assert.equal(luminance({ r: 0, g: 0, b: 0 }), 0);
  const white = rgb("#fff");
  assert.equal(contrastRatio(rgb("#000"), white).toFixed(2), "21.00");
  assert.equal(contrastRatio(white, white), 1);
  // #767676 on white is the classic lightest grey passing AA: 4.54
  assert.equal(formatRatio(contrastRatio(rgb("#767676"), white)), "4.54:1");
  // #777 on white = 4.48 (4.478 unrounded, so floors to 4.47) and fails AA normal
  const r777 = contrastRatio(rgb("#777"), white);
  assert.ok(r777 > 4.477 && r777 < 4.479, String(r777));
  assert.equal(r777.toFixed(2), "4.48");
  assert.equal(wcagResult(r777).aaNormal, false);
  assert.equal(wcagResult(contrastRatio(rgb("#767676"), white)).aaNormal, true);
  assert.equal(formatRatio(contrastRatio(rgb("#0000ff"), white)), "8.59:1");
  assert.equal(formatRatio(contrastRatio(rgb("#ff0000"), white)), "3.99:1");
});

test("flooring rule: 4.499 fails and is shown as 4.49", () => {
  assert.equal(floorRatio(4.499), 4.49);
  assert.equal(floorRatio(4.5), 4.5);
  assert.equal(floorRatio(2.9999999), 2.99);
  assert.equal(meets(4.499, 4.5), false);
  assert.equal(meets(4.5, 4.5), true);
  assert.equal(meets(4.4999999999999, 4.5), true); // float noise only
  assert.equal(formatRatio(4.499), "4.49:1");
});

test("alpha compositing", () => {
  const half = resolvePair("rgba(0,0,0,0.5)", "#fff");
  assert.ok(half);
  assert.equal(Math.round(half.fg.r), 128);
  assert.equal(half.ratio.toFixed(2), "3.98");
  // translucent bg composited over the underlying colour
  const t = resolvePair("#000", "rgba(255,255,255,0.5)", "#000");
  assert.ok(t);
  assert.equal(Math.round(t.bg.r), 128);
  assert.equal(resolvePair("#abc", "#abc")?.ratio, 1);
  assert.equal(resolvePair("nope", "#fff"), null);
});

test("APCA reference values", () => {
  const W = rgb("#fff");
  const K = rgb("#000");
  assert.ok(Math.abs(apcaLc(K, W) - 106.04) < 0.1, String(apcaLc(K, W)));
  assert.ok(Math.abs(apcaLc(W, K) + 107.88) < 0.1, String(apcaLc(W, K)));
  assert.equal(apcaLc(W, W), 0);
  assert.ok(apcaLc(rgb("#888"), W) > 55 && apcaLc(rgb("#888"), W) < 70);
  assert.ok(apcaLevel(75)?.min === 75);
  assert.equal(apcaLevel(10), null);
});

test("OKLCH round trips and reference", () => {
  const red = rgbToOklch({ r: 255, g: 0, b: 0 });
  assert.ok(Math.abs(red.l - 0.628) < 0.002 && Math.abs(red.c - 0.2577) < 0.002 && Math.abs(red.h - 29.23) < 0.1);
  for (const hex of ["#123456", "#abcdef", "#808080", "#ff8800"]) {
    assert.equal(toHex(oklchToRgb(rgbToOklch(rgb(hex)))), hex);
  }
  // out-of-gamut chroma is reduced, not clipped per channel
  const c = oklchToRgb({ l: 0.5, c: 0.4, h: 150 });
  assert.ok(c.g <= 255 && c.r >= 0 && c.b >= 0);
});

test("fix: minimal lightness change reaches AA and keeps hue", () => {
  const white = rgb("#fff");
  const fixed = suggestFix(rgb("#777"), white, "fg", { kind: "ratio", min: 4.5 });
  assert.ok(fixed);
  assert.ok(meets(contrastRatio(fixed.rgb, white), 4.5));
  assert.ok(fixed.deltaL < 0 && fixed.deltaL > -0.05);
  // one step lighter must fail: the change is minimal
  assert.ok(contrastRatio(fixed.rgb, white) < 4.56);
  const blue = rgb("#6699ff");
  const f2 = suggestFix(blue, white, "fg", { kind: "ratio", min: 7 });
  assert.ok(f2 && meets(contrastRatio(f2.rgb, white), 7));
  assert.ok(Math.abs(rgbToOklch(f2.rgb).h - rgbToOklch(blue).h) < 3);
  // already passing: unchanged
  assert.equal(suggestFix(rgb("#000"), white, "fg", { kind: "ratio", min: 4.5 })?.deltaL, 0);
  // adjusting bg
  const f3 = suggestFix(rgb("#777"), white, "bg", { kind: "ratio", min: 4.5 });
  assert.ok(f3 && f3.deltaL < 0 && meets(contrastRatio(rgb("#777"), f3.rgb), 4.5));
  // lighter direction on dark backgrounds
  const f4 = suggestFix(rgb("#555"), rgb("#111"), "fg", { kind: "ratio", min: 4.5 });
  assert.ok(f4 && f4.deltaL > 0);
  // APCA target
  const f5 = suggestFix(rgb("#999"), white, "fg", { kind: "apca", min: 75 });
  assert.ok(f5 && Math.abs(apcaLc(f5.rgb, white)) >= 75);
  // impossible: mid-grey on mid-grey with only 1 colour to move cannot reach 21
  assert.equal(minimalLightnessFix(rgb("#777"), () => false), null);
});

test("deltaE2000 Sharma reference pairs", () => {
  assert.ok(Math.abs(deltaE2000({ l: 50, a: 2.6772, b: -79.7751 }, { l: 50, a: 0, b: -82.7485 }) - 2.0425) < 0.001);
  assert.ok(Math.abs(deltaE2000({ l: 50, a: 2.5, b: 0 }, { l: 50, a: 0, b: -2.5 }) - 4.3065) < 0.001);
  assert.equal(deltaE2000({ l: 50, a: 10, b: 10 }, { l: 50, a: 10, b: 10 }), 0);
});
