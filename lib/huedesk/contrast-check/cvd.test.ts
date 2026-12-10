import { test } from "node:test";
import assert from "node:assert/strict";
import { CVD_TYPES, IDENTITY, confusablePairs, cvdMatrix, daltonizeImageData, simulateImageData, simulateRgb } from "./cvd.ts";
import { srgbToLinear } from "./color.ts";

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

test("matrices preserve white (rows sum to 1) except monochromats which are grey", () => {
  for (const t of CVD_TYPES) {
    const m = cvdMatrix(t.id, 1);
    for (let row = 0; row < 3; row++) {
      assert.ok(near(m[row * 3] + m[row * 3 + 1] + m[row * 3 + 2], 1, 0.0021), `${t.id} row ${row}`);
    }
  }
});

test("severity interpolation", () => {
  assert.deepEqual(cvdMatrix("deuteranomaly", 0), IDENTITY);
  assert.deepEqual(cvdMatrix("deuteranomaly", 1), cvdMatrix("deuteranopia"));
  const half = cvdMatrix("protanomaly", 0.5);
  assert.ok(near(half[0], (1 + 0.152286) / 2, 1e-9));
  // severity does not affect dichromat types
  assert.deepEqual(cvdMatrix("protanopia", 0.2), cvdMatrix("protanopia", 1));
});

test("simulation is applied in linear light with a known reference", () => {
  const red = simulateRgb({ r: 255, g: 0, b: 0 }, "protanopia");
  // linear (1,0,0) -> (0.152286, 0.114503, 0) -> sRGB
  const lin = { r: srgbToLinear(red.r), g: srgbToLinear(red.g), b: srgbToLinear(red.b) };
  assert.ok(near(lin.r, 0.152286, 0.003) && near(lin.g, 0.114503, 0.003) && lin.b < 0.003);
  // greys are unchanged
  const grey = simulateRgb({ r: 128, g: 128, b: 128 }, "deuteranopia");
  assert.ok(near(grey.r, 128, 1) && near(grey.g, 128, 1) && near(grey.b, 128, 1));
  // achromatopsia output is neutral
  const a = simulateRgb({ r: 200, g: 30, b: 90 }, "achromatopsia");
  assert.ok(near(a.r, a.g, 0.01) && near(a.g, a.b, 0.01));
  const white = simulateRgb({ r: 255, g: 255, b: 255 }, "tritanopia");
  assert.ok(near(white.r, 255, 1) && near(white.g, 255, 1) && near(white.b, 255, 1));
});

test("image data simulation keeps alpha and matches the single-colour path", () => {
  const src = new Uint8ClampedArray([255, 0, 0, 77, 10, 200, 90, 255]);
  const out = simulateImageData(src, "deuteranopia");
  assert.equal(out[3], 77);
  assert.equal(out[7], 255);
  const one = simulateRgb({ r: 10, g: 200, b: 90 }, "deuteranopia");
  assert.ok(near(out[4], one.r, 1) && near(out[5], one.g, 1) && near(out[6], one.b, 1));
  assert.equal(simulateImageData(src, "deuteranomaly", 0)[0], 255);
  const d = daltonizeImageData(src, "protanopia");
  assert.equal(d.length, src.length);
  assert.equal(d[3], 77);
});

test("confusable pairs: red vs green under deuteranopia", () => {
  const colors = [
    { r: 200, g: 80, b: 40 },
    { r: 120, g: 140, b: 30 },
    { r: 20, g: 20, b: 200 },
  ];
  const hits = confusablePairs(colors, ["deuteranopia"]);
  assert.ok(hits.some((h) => h.a === 0 && h.b === 1 && !h.alreadySimilar));
  assert.ok(!hits.some((h) => h.b === 2 || h.a === 2));
  assert.equal(confusablePairs(colors, ["deuteranopia"], 1, 0.1).length, 0);
  // identical colours are always flagged and marked as already similar
  const same = confusablePairs([colors[0], colors[0]], ["protanopia"]);
  assert.equal(same[0].alreadySimilar, true);
});
