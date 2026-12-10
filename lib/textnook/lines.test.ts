import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addPrefixSuffix,
  duplicatesWithCounts,
  filterLines,
  numberLines,
  quoteAndJoin,
  randomSample,
  secureRandom,
  setOps,
  shuffle,
  sortByColumn,
  sortLines,
  splitByDelimiter,
  splitFields,
  toLines,
  trimChars,
  uniqueLines,
} from "./lines.ts";

test("toLines ignores one trailing newline", () => {
  assert.deepEqual(toLines("a\nb\n"), ["a", "b"]);
  assert.deepEqual(toLines("a\r\nb"), ["a", "b"]);
  assert.deepEqual(toLines(""), []);
  assert.deepEqual(toLines("\n"), [""]);
  assert.deepEqual(toLines("a\n\n"), ["a", ""]);
});

test("sortLines modes", () => {
  const l = ["banana", "Apple", "cherry", "apple2"];
  assert.deepEqual(sortLines(l, "az"), ["Apple", "apple2", "banana", "cherry"]);
  assert.deepEqual(sortLines(l, "za"), ["cherry", "banana", "apple2", "Apple"]);
  assert.deepEqual(sortLines(l, "length"), ["Apple", "apple2", "banana", "cherry"]);
  assert.deepEqual(sortLines(l, "lengthDesc"), ["cherry", "banana", "apple2", "Apple"]);
  assert.deepEqual(sortLines(l, "reverse"), ["apple2", "cherry", "Apple", "banana"]);
  assert.deepEqual(l, ["banana", "Apple", "cherry", "apple2"]);
});

test("natural sort: numbers, leading zeros, decimals", () => {
  assert.deepEqual(sortLines(["file10", "file2", "file1"], "natural"), ["file1", "file2", "file10"]);
  assert.deepEqual(sortLines(["file10", "file2", "file1"], "az"), ["file1", "file10", "file2"]);
  assert.deepEqual(sortLines(["a10", "a010", "a9", "a09"], "natural").slice(0, 2).sort(), ["a09", "a9"]);
  assert.deepEqual(sortLines(["1.10", "1.9", "1.2"], "natural"), ["1.2", "1.9", "1.10"]);
  assert.deepEqual(sortLines(["file10", "file2"], "naturalDesc"), ["file10", "file2"]);
  assert.deepEqual(sortLines(["b", "B", "a"], "az", { caseSensitive: true }).length, 3);
  assert.deepEqual(sortLines([], "az"), []);
});

test("locale option falls back on bad locale and sorts Urdu", () => {
  assert.deepEqual(sortLines(["b", "a"], "az", { locale: "not a locale!!" }), ["a", "b"]);
  assert.deepEqual(sortLines(["ب", "ا", "پ"], "az", { locale: "ur" }), ["ا", "ب", "پ"]);
});

test("splitFields and sortByColumn", () => {
  assert.deepEqual(splitFields('a,"b,c",d', ","), ["a", "b,c", "d"]);
  assert.deepEqual(splitFields('a,"say ""hi""",d', ","), ["a", 'say "hi"', "d"]);
  assert.deepEqual(splitFields("a;b", ";"), ["a", "b"]);
  assert.deepEqual(splitFields("abc", ""), ["abc"]);
  const rows = ["x,10", "y,9", "z,100", "w"];
  assert.deepEqual(sortByColumn(rows, { column: 2, delimiter: ",", numeric: true }), ["y,9", "x,10", "z,100", "w"]);
  assert.deepEqual(sortByColumn(rows, { column: 2, delimiter: ",", numeric: true, descending: true }), ["z,100", "x,10", "y,9", "w"]);
  assert.deepEqual(sortByColumn(["b,1", "a,2"], { column: 1, delimiter: "," }), ["a,2", "b,1"]);
  assert.deepEqual(sortByColumn(["a,n/a", "b,5"], { column: 2, delimiter: ",", numeric: true }), ["b,5", "a,n/a"]);
  assert.deepEqual(sortByColumn(["a\t2", "b\t1"], { column: 2, delimiter: "\t", numeric: true }), ["b\t1", "a\t2"]);
});

test("shuffle is a permutation and uses the injected random", () => {
  const items = [1, 2, 3, 4, 5, 6];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = shuffle(items, rnd);
  assert.deepEqual([...out].sort(), items);
  assert.deepEqual(shuffle(items, () => 0), [2, 3, 4, 5, 6, 1]);
  assert.deepEqual(shuffle(items, () => 0.999999), items);
  assert.deepEqual(shuffle([], rnd), []);
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6]);
  const r = secureRandom();
  for (let i = 0; i < 5000; i++) {
    const v = r();
    assert.ok(v >= 0 && v < 1);
  }
  assert.equal(randomSample(items, 3, rnd).length, 3);
  assert.equal(randomSample(items, 99, rnd).length, 6);
  assert.equal(randomSample(items, -2, rnd).length, 0);
});

test("uniqueLines keeps first or last", () => {
  const l = ["a", "B", "a", "b", "c", "A"];
  assert.deepEqual(uniqueLines(l), ["a", "B", "b", "c", "A"]);
  assert.deepEqual(uniqueLines(l, { caseSensitive: false }), ["a", "B", "c"]);
  assert.deepEqual(uniqueLines(l, { keep: "last" }), ["B", "a", "b", "c", "A"]);
  assert.deepEqual(uniqueLines(l, { caseSensitive: false, keep: "last" }), ["b", "c", "A"]);
  assert.deepEqual(uniqueLines(["a ", "a", "", "  "], { trim: true }), ["a ", ""]);
  assert.deepEqual(uniqueLines(["a", "", "a", "  "], { ignoreEmpty: true }), ["a"]);
  assert.deepEqual(uniqueLines([]), []);
});

test("duplicatesWithCounts", () => {
  assert.deepEqual(duplicatesWithCounts(["a", "b", "a", "c", "a", "b"]), [
    { line: "a", count: 3 },
    { line: "b", count: 2 },
  ]);
  assert.deepEqual(duplicatesWithCounts(["x", "y"]), []);
  assert.deepEqual(duplicatesWithCounts(["A", "a"], { caseSensitive: false }), [{ line: "A", count: 2 }]);
});

test("numberLines", () => {
  assert.deepEqual(numberLines(["a", "b"]), ["1. a", "2. b"]);
  assert.deepEqual(numberLines(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"], 1, ") ").slice(0, 1), [" 1) a"]);
  assert.deepEqual(numberLines(["a", "b"], 9, " ", "zero"), ["09 a", "10 b"]);
  assert.deepEqual(numberLines(["a", "b"], 9, " ", "none"), ["9 a", "10 b"]);
  assert.deepEqual(numberLines([], 1), []);
});

test("filterLines", () => {
  const l = ["Apple pie", "banana", "apple tart"];
  assert.deepEqual(filterLines(l, "apple", false, true), ["Apple pie", "apple tart"]);
  assert.deepEqual(filterLines(l, "apple", false, false), ["banana"]);
  assert.deepEqual(filterLines(l, "apple", true, true), ["apple tart"]);
  assert.deepEqual(filterLines(l, ""), l);
});

test("format helpers", () => {
  assert.deepEqual(addPrefixSuffix(["a", "b"], "<", ">"), ["<a>", "<b>"]);
  assert.deepEqual(trimChars(["abcdef", "ab", "😀😀xyz"], 1, 2), ["bcd", "", "😀x"]);
  assert.deepEqual(trimChars(["abc"], 0, 0), ["abc"]);
  assert.equal(quoteAndJoin(["a", "it's", ""], { quote: "'", separator: ", " }), "'a', 'it''s'");
  assert.equal(quoteAndJoin(["a", "b"], { quote: '"', separator: "," }), '"a","b"');
  assert.equal(quoteAndJoin(["a", "b"], { quote: "", separator: " | " }), "a | b");
  assert.equal(quoteAndJoin(["a", ""], { quote: "", separator: ",", skipEmpty: false }), "a,");
  assert.deepEqual(splitByDelimiter("a, b,,c", ","), ["a", " b", "c"]);
  assert.deepEqual(splitByDelimiter("a,b,", ",", false), ["a", "b", ""]);
  assert.deepEqual(splitByDelimiter("a\nb", ""), ["a", "b"]);
});

test("setOps", () => {
  const a = ["a", "b", "c", "c", ""];
  const b = ["B", "c", "d"];
  assert.deepEqual(setOps(a, b, "union"), ["a", "b", "c", "B", "d"]);
  assert.deepEqual(setOps(a, b, "intersection"), ["c"]);
  assert.deepEqual(setOps(a, b, "aMinusB"), ["a", "b"]);
  assert.deepEqual(setOps(a, b, "bMinusA"), ["B", "d"]);
  assert.deepEqual(setOps(a, b, "symmetric"), ["a", "b", "B", "d"]);
  assert.deepEqual(setOps(a, b, "intersection", false), ["b", "c"]);
  assert.deepEqual(setOps([], [], "union"), []);
});

test("a million lines sort and dedupe quickly", () => {
  const lines = Array.from({ length: 1_000_000 }, (_, i) => "line" + ((i * 7919) % 100_000));
  const t = Date.now();
  const u = uniqueLines(lines);
  assert.equal(u.length, 100_000);
  assert.equal(sortLines(u, "natural")[0], "line0");
  assert.ok(Date.now() - t < 20_000);
});
