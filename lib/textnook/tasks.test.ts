import test from "node:test";
import assert from "node:assert/strict";
import { runLines, runTask } from "./tasks.ts";

test("runLines keeps CRLF and reports counts", () => {
  const r = runLines("b\r\na\r\nb\r\n", "", { op: "unique", showDuplicates: false });
  assert.equal(r.output, "b\r\na");
  assert.equal(r.before, 3);
  assert.equal(r.after, 2);
});

test("runLines sort modes and empty input", () => {
  assert.equal(runLines("file10\nfile2\nfile1", "", { op: "sort", mode: "natural", caseSensitive: false, locale: "" }).output, "file1\nfile2\nfile10");
  assert.deepEqual(runLines("", "", { op: "sort", mode: "az", caseSensitive: false, locale: "" }), { output: "", before: 0, after: 0 });
});

test("column sort understands escaped tab delimiters", () => {
  const r = runLines("a\t3\nb\t1\nc\t2", "", { op: "column", column: 2, delimiter: "\\t", numeric: true, descending: false, locale: "" });
  assert.equal(r.output, "b\t1\nc\t2\na\t3");
});

test("duplicates with counts, sample and sets", () => {
  assert.equal(runLines("a\nb\na", "", { op: "unique", showDuplicates: true }).output, "a\t×2");
  const s = runLines("1\n2\n3\n4\n5", "", { op: "sample", count: 2 });
  assert.equal(s.after, 2);
  assert.equal(runLines("a\nb\nc", "b\nc\nd", { op: "sets", setOp: "intersection", caseSensitive: true }).output, "b\nc");
});

test("number, quote-join, split and affix use unescaped separators", () => {
  assert.equal(runLines("x\ny", "", { op: "number", start: 1, separator: "\\t", pad: "none" }).output, "1\tx\n2\ty");
  assert.equal(runLines("a\nb", "", { op: "quoteJoin", quote: "'", separator: ", " }).output, "'a', 'b'");
  assert.equal(runLines("a,b,,c", "", { op: "split", delimiter: "," }).output, "a\nb\nc");
  assert.equal(runLines("a", "", { op: "affix", prefix: "- ", suffix: ";" }).output, "- a;");
});

test("runTask dispatches the other tasks", () => {
  assert.equal(runTask<"case">({ task: "case", text: "hello world", to: "camel", opts: {} }), "helloWorld");
  assert.equal(runTask<"case">({ task: "case", text: "cAPS", to: "capsfix", opts: {} }), "Caps");
  assert.equal(runTask<"space">({ task: "space", text: "a  b", opts: { collapseSpaces: true } }), "a b");
  const r = runTask<"regex">({ task: "regex", text: "a1b2", rule: { pattern: "\\d", flags: "g", replacement: "<$&>", mode: "regex" } });
  assert.ok(r.ok && r.output === "a<1>b<2>");
  const rec = runTask<"recipe">({ task: "recipe", text: "a  b", rules: [{ pattern: " {2,}", flags: "g", replacement: "\\t", mode: "regex" }] });
  assert.equal(rec.output, "a\tb");
  assert.equal(runTask<"invisible">({ task: "invisible", text: "a​b" }).length, 1);
});
