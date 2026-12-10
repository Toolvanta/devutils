import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMatrix, matrixCsv, matrixLabel, parsePalette } from "./matrix.ts";
import { analyseRegion } from "./region.ts";
import { focusCheck } from "./focus.ts";

const K = { r: 0, g: 0, b: 0 };
const W = { r: 255, g: 255, b: 255 };

test("matrix labels and palette parsing", () => {
  assert.equal(matrixLabel(21), "AAA");
  assert.equal(matrixLabel(4.5), "AA");
  assert.equal(matrixLabel(3.2), "AA Large");
  assert.equal(matrixLabel(2.99), "Fail");
  const pal = parsePalette("#000, #fff; #FFFFFF, tomato\nnot a colour");
  assert.deepEqual(pal.map((c) => c.hex), ["#000000", "#ffffff", "#ff6347"]);
  const cells = buildMatrix(pal);
  assert.equal(cells[0][1].display, "21.00:1");
  assert.equal(cells[0][1].label, "AAA");
  assert.equal(cells[1][1].same, true);
  const csv = matrixCsv(pal, cells);
  assert.equal(csv.length, 1 + 3 * 2);
  assert.deepEqual(csv[1], ["#000000", "#ffffff", "21.00", "AAA"]);
});

test("region analysis finds the worst pixel", () => {
  const data = new Uint8ClampedArray([255, 255, 255, 255, 40, 40, 40, 255]);
  const full = analyseRegion(data, 2, 1, { x: 0, y: 0, w: 1, h: 1 }, K);
  assert.equal(full.pixels, 2);
  assert.equal(full.worst?.rgb.r, 40);
  assert.equal(full.failAA, 0.5);
  const right = analyseRegion(data, 2, 1, { x: 0.5, y: 0, w: 0.5, h: 1 }, K);
  assert.equal(right.pixels, 1);
  const t = analyseRegion(new Uint8ClampedArray([0, 0, 0, 0]), 1, 1, { x: 0, y: 0, w: 1, h: 1 }, K);
  assert.equal(t.worst?.ratio, 21);
});

test("focus check", () => {
  const base = { focus: K, adjacent: W, unfocused: W, width: 100, height: 40 };
  const ok = focusCheck({ ...base, thickness: 2 });
  assert.equal(ok.minArea, 560);
  assert.ok(ok.area >= 560 && ok.allOk);
  assert.equal(focusCheck({ ...base, thickness: 1 }).areaOk, false);
  const low = focusCheck({ ...base, focus: { r: 200, g: 200, b: 200 }, thickness: 5 });
  assert.equal(low.vsAdjacentOk, false);
});

import { suggestFix as _sf, suggestFixBoth } from "./fix.ts";
import { contrastRatio as _cr, meets as _meets } from "./wcag.ts";

test("fix both: result passes and is never worse than fixing one side", () => {
  const fg = { r: 0x76, g: 0x76, b: 0x76 }; // #767676 on #888888 fails AA
  const bg = { r: 0x88, g: 0x88, b: 0x88 };
  const target = { kind: "ratio" as const, min: 4.5 };
  const both = suggestFixBoth(fg, bg, target);
  assert.ok(both);
  assert.ok(_meets(_cr(both.fg.rgb, both.bg.rgb), 4.5));
  const fgOnly = _sf(fg, bg, "fg", target);
  const bgOnly = _sf(fg, bg, "bg", target);
  for (const single of [fgOnly, bgOnly]) if (single) assert.ok(both.totalDeltaE <= single.deltaE + 1e-6);
});

test("fix both: an already passing pair needs no change", () => {
  const both = suggestFixBoth({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }, { kind: "ratio", min: 7 });
  assert.ok(both);
  assert.equal(both.totalDeltaE, 0);
});
