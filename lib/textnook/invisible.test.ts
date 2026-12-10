import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aiCleanup,
  annotate,
  decodeTagMessage,
  defaultSelection,
  describeChar,
  findHomoglyphs,
  findInvisible,
  groupFound,
  hasArabicScript,
  hex,
  removeInvisible,
} from "./invisible.ts";
import { charCount, diffSummary, lineCount } from "./stats.ts";
import { runTask } from "./tasks.ts";

const tag = (s: string) => Array.from(s, (c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join("");

test("findInvisible detects each class", () => {
  const cases: [number, string][] = [
    [0x200b, "zerowidth"],
    [0x2060, "zerowidth"],
    [0xfeff, "zerowidth"],
    [0x00a0, "space"],
    [0x202f, "space"],
    [0x2003, "space"],
    [0x3000, "space"],
    [0x200c, "joiner"],
    [0x200d, "joiner"],
    [0x202e, "bidi"],
    [0x2066, "bidi"],
    [0x200f, "bidi"],
    [0xfe0f, "variation"],
    [0xe0100, "variation"],
    [0xe0041, "tag"],
    [0x0007, "control"],
    [0x007f, "control"],
    [0x00ad, "format"],
  ];
  for (const [cp, kind] of cases) {
    const f = findInvisible("a" + String.fromCodePoint(cp) + "b");
    assert.equal(f.length, 1, hex(cp));
    assert.equal(f[0].kind, kind, hex(cp));
    assert.equal(f[0].codePoint, cp);
  }
  assert.deepEqual(findInvisible("plain text\t\r\n é 😀"), []);
  assert.deepEqual(findInvisible(""), []);
});

test("positions are code points, with lines and columns", () => {
  const text = "ab\u200b\n😀\u200bc\r\nd\u00a0";
  const f = findInvisible(text);
  assert.deepEqual(f.map((x) => [x.line, x.column, x.index, x.offset]), [
    [1, 3, 2, 2],
    [2, 2, 6, 5],
    [3, 2, 11, 10],
  ]);
  assert.equal(text.slice(f[1].index, f[1].index + 1), "\u200b");
});

test("astral tag characters keep consistent positions", () => {
  const msg = tag("hi");
  const text = "x" + msg + "y\u200b";
  const f = findInvisible(text);
  assert.equal(f.length, 3);
  assert.deepEqual(f.map((x) => x.column), [2, 3, 5]);
  assert.deepEqual(f.map((x) => x.index), [1, 3, 6]);
  assert.match(f[0].name, /Tag character "h"/);
  assert.equal(decodeTagMessage(text), "hi");
  assert.equal(decodeTagMessage("nothing"), "");
  assert.equal(removeInvisible(text, new Set(f.map((x) => x.codePoint))), "xy");
});

test("BOM at file start and lone CR lines", () => {
  const f = findInvisible("\ufeffhello\rworld\u200b");
  assert.match(f[0].name, /file start/);
  assert.equal(f[0].column, 1);
  assert.equal(f[1].line, 2);
  assert.equal(f[1].column, 6);
});

test("risk flags and groups", () => {
  const f = findInvisible("a\u202eb\u200b\u200bc\u202e");
  assert.equal(f.filter((x) => x.risk).length, 2);
  const g = groupFound(f);
  assert.deepEqual(g.map((x) => [x.codePoint, x.count]), [[0x200b, 2], [0x202e, 2]]);
  assert.equal(g[1].risk, true);
  assert.equal(groupFound(findInvisible("\u200b".repeat(20)), 3)[0].positions.length, 3);
  assert.equal(hex(0x200b), "U+200B");
  assert.equal(hex(0xe0041), "U+E0041");
});

test("removeInvisible with and without space conversion", () => {
  const text = "a\u00a0b\u200bc\u2003d";
  const all = new Set(findInvisible(text).map((x) => x.codePoint));
  assert.equal(removeInvisible(text, all), "a bc d");
  assert.equal(removeInvisible(text, all, { spacesToSpace: false }), "abcd");
  assert.equal(removeInvisible(text, all, false), "abcd");
  assert.equal(removeInvisible(text, new Set([0x200b])), "a\u00a0bc\u2003d");
  assert.equal(removeInvisible("a\u2028b", new Set([0x2028])), "a\nb");
  assert.equal(removeInvisible("", all), "");
});

test("Arabic-script and emoji joiners are protected", () => {
  assert.equal(hasArabicScript("می\u200cخواهم"), true);
  assert.equal(hasArabicScript("hello \ufeff"), false);
  const urdu = "ہوٹل\u200cکا \u200b";
  const sel = new Set([0x200c, 0x200b]);
  assert.equal(removeInvisible(urdu, sel), "ہوٹل\u200cکا ");
  assert.equal(removeInvisible(urdu, sel, { protectJoiners: false }), "ہوٹلکا ");
  const family = "👨\u200d👩\u200d👧";
  assert.equal(removeInvisible(family, new Set([0x200d])), family);
  assert.equal(removeInvisible(family, new Set([0x200d]), { protectJoiners: false }), "👨👩👧");
  assert.equal(removeInvisible("a\u200db", new Set([0x200d])), "ab");
  assert.equal(removeInvisible("❤\ufe0f", new Set([0xfe0f])), "❤\ufe0f");
  assert.equal(removeInvisible("a\ufe0f", new Set([0xfe0f])), "a");
  const text = "میں\u200c\u200b";
  const found = findInvisible(text);
  const def = defaultSelection(found, text);
  assert.equal(def.has(0x200c), false);
  assert.equal(def.has(0x200b), true);
  const latin = "a\u200cb\ufe0f\u200b";
  const d2 = defaultSelection(findInvisible(latin), latin);
  assert.equal(d2.has(0x200c), true);
  assert.equal(d2.has(0xfe0f), false);
  const emojiText = "👨\u200d👩\u200c";
  assert.equal(defaultSelection(findInvisible(emojiText), emojiText).has(0x200d), false);
});

test("describeChar and annotate", () => {
  assert.equal(describeChar(0x41), undefined);
  assert.equal(describeChar(0x200b)?.badge, "ZWSP");
  assert.equal(describeChar(0xfe00)?.name, "Variation selector-1");
  assert.equal(describeChar(0xe01ef)?.name, "Variation selector-256");
  assert.equal(describeChar(0x2000)?.kind, "space");
  const text = "a\u200bb" + tag("x");
  const segs = annotate(text, findInvisible(text));
  assert.deepEqual(segs.map((s) => !!s.found), [false, true, false, true]);
  assert.equal(segs.map((s) => s.text).join(""), text);
});

test("aiCleanup is honest and optional", () => {
  assert.equal(aiCleanup("it’s\u00a0\u202fok — “fine”\u200b"), "it's  ok — \"fine\"");
  assert.equal(aiCleanup("a — b", { dashes: true }), "a - b");
  assert.equal(aiCleanup("it’s", { quotes: false }), "it’s");
  assert.equal(aiCleanup("\u200bx", { zeroWidth: false }), "\u200bx");
});

test("homoglyph detector flags mixed-script words only", () => {
  const text = "hello pаypal\nпривет world οk";
  const r = findHomoglyphs(text);
  assert.equal(r.length, 2);
  assert.equal(r[0].word, "pаypal");
  assert.equal(r[0].suspects[0].script, "Cyrillic");
  assert.deepEqual([r[0].line, r[0].column], [1, 7]);
  assert.equal(r[1].suspects[0].script, "Greek");
  assert.equal(r[1].line, 2);
  assert.deepEqual(findHomoglyphs("plain latin and русский текст"), []);
  assert.deepEqual(findHomoglyphs(""), []);
});

test("stats", () => {
  assert.equal(charCount("a😀b"), 3);
  assert.equal(charCount(""), 0);
  assert.equal(lineCount("a\nb\r\nc\rd"), 4);
  assert.equal(lineCount(""), 0);
  assert.equal(diffSummary("a\nb\nc", "a"), "−4 characters, −2 lines");
  assert.equal(diffSummary("a", "a\nb"), "+2 characters, +1 line");
  assert.equal(diffSummary("a", "b"), "Same number of characters and lines");
  assert.equal(diffSummary("ab", "a"), "−1 character");
});

test("runTask dispatches every task", () => {
  assert.equal(runTask({ task: "case", text: "ab cd", to: "upper", opts: {} }), "AB CD");
  assert.equal(runTask({ task: "case", text: "cAPS", to: "capsfix", opts: {} }), "Caps");
  assert.equal(runTask({ task: "space", text: " a ", opts: { trimLines: true } }), "a");
  const sorted = runTask({ task: "lines", text: "b\r\na\r\n", text2: "", params: { op: "sort", mode: "az", caseSensitive: false, locale: "" } });
  assert.deepEqual(sorted, { output: "a\r\nb", before: 2, after: 2 });
  const sets = runTask({ task: "lines", text: "a\nb", text2: "b\nc", params: { op: "sets", setOp: "intersection", caseSensitive: true } });
  assert.equal(sets.output, "b");
  const re = runTask({ task: "regex", text: "a b", rule: { pattern: " ", flags: "g", replacement: "\\n", mode: "regex" } });
  assert.ok(re.ok && re.output === "a\nb");
  assert.equal(runTask({ task: "recipe", text: "a", rules: [] }).output, "a");
  assert.equal(runTask({ task: "invisible", text: "a\u200b" }).length, 1);
  const q = runTask({ task: "lines", text: "a\nb", text2: "", params: { op: "quoteJoin", quote: "'", separator: ", " } });
  assert.equal(q.output, "'a', 'b'");
});
