import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SPACE_PRESETS,
  cleanSpaces,
  detectLineEnding,
  fixHyphenation,
  joinAllLines,
  normaliseTypography,
  stripListMarkers,
  stripQuoteMarkers,
  unwrapParagraphs,
  visibleWhitespace,
} from "./space.ts";

test("cleanSpaces: trim, collapse, empty lines", () => {
  assert.equal(cleanSpaces("  a   b  \n\n  c  ", { trimLines: true, collapseSpaces: true }), "a b\n\nc");
  assert.equal(cleanSpaces("a\n\n\nb\n  \nc", { removeEmptyLines: true }), "a\nb\nc");
  assert.equal(cleanSpaces("a\n\n\n\nb\n\nc", { collapseBlankLines: true }), "a\n\nb\n\nc");
  assert.equal(cleanSpaces("a  b.  Next", { collapseSpaces: true }), "a b. Next");
  assert.equal(cleanSpaces("", { trimLines: true }), "");
});

test("cleanSpaces: tabs, indent, line endings", () => {
  assert.equal(cleanSpaces("a\tb", { tabs: "toSpaces", tabSize: 2 }), "a  b");
  assert.equal(cleanSpaces("    x\n      y", { tabs: "toTabs", tabSize: 4 }), "\tx\n\t  y");
  assert.equal(cleanSpaces("  x   y", { collapseSpaces: true, keepIndent: true }), "  x y");
  assert.equal(cleanSpaces("a\nb", { lineEnding: "crlf" }), "a\r\nb");
  assert.equal(cleanSpaces("a\r\nb\rc", {}), "a\nb\nc");
  assert.equal(cleanSpaces("a\nb", { lineEnding: "cr" }), "a\rb");
  assert.equal(cleanSpaces("x  \ny\t", { trimTrailing: true }), "x\ny");
  assert.equal(cleanSpaces("if (a) {\n\tb();\n\t\tc();\n}", { reindent: 2 }), "if (a) {\n  b();\n    c();\n}");
  assert.equal(cleanSpaces("if (a) {\n    b();\n        c();\n}", { reindent: 2 }), "if (a) {\n  b();\n    c();\n}");
});

test("unicode spaces are spaces by default", () => {
  assert.equal(cleanSpaces("a\u00a0\u00a0b\u3000c", { collapseSpaces: true }), "a b c");
  assert.equal(cleanSpaces("a\u00a0b", { unicodeSpaces: false }), "a\u00a0b");
  assert.equal(cleanSpaces("a\u2028b", {}), "a\nb");
});

test("unwrapParagraphs keeps paragraphs", () => {
  assert.equal(unwrapParagraphs("one\ntwo\nthree\n\nfour\nfive"), "one two three\n\nfour five");
  assert.equal(unwrapParagraphs("a\n\n\nb"), "a\n\n\nb");
  assert.equal(unwrapParagraphs("a\r\nb"), "a b");
  assert.equal(unwrapParagraphs(""), "");
  assert.equal(unwrapParagraphs("  a  \n  b "), "  a b");
});

test("joining does not add spaces between CJK characters", () => {
  assert.equal(unwrapParagraphs("这是第一行\n这是第二行"), "这是第一行这是第二行");
  assert.equal(joinAllLines("日本語\nテキスト\nabc\ndef"), "日本語テキスト abc def");
  assert.equal(joinAllLines("hello\n中文"), "hello 中文");
  assert.equal(joinAllLines("یہ ایک\nجملہ ہے"), "یہ ایک جملہ ہے");
  assert.equal(joinAllLines("a\n\nb"), "a b");
});

test("fixHyphenation only when a lowercase letter follows", () => {
  assert.equal(fixHyphenation("exam-\nple"), "example");
  assert.equal(fixHyphenation("exam-  \n  ple"), "example");
  assert.equal(fixHyphenation("well-\nKnown"), "well-\nKnown");
  assert.equal(fixHyphenation("1990-\n2000"), "1990-\n2000");
  assert.equal(fixHyphenation("soft\u00ad\nware"), "software");
  assert.equal(fixHyphenation("a - b"), "a - b");
});

test("normaliseTypography", () => {
  assert.equal(normaliseTypography("“Hi” ‘there’ — a–b … ok"), "\"Hi\" 'there' - a-b ... ok");
  assert.equal(normaliseTypography("“x” — y", { quotes: false }), "“x” - y");
  assert.equal(normaliseTypography("… —", { dashes: false }), "... —");
  assert.equal(normaliseTypography("plain"), "plain");
});

test("quote and list markers", () => {
  assert.equal(stripQuoteMarkers("> hi\n>> deeper\nplain\n> > nested"), "hi\ndeeper\nplain\nnested");
  assert.equal(stripListMarkers("- a\n• b\n1. c\n(2) d\n  3) e\na) f\nplain-text\n2020"), "a\nb\nc\nd\n  e\nf\nplain-text\n2020");
});

test("line ending detection", () => {
  assert.equal(detectLineEnding("a\r\nb\r\n").kind, "crlf");
  assert.equal(detectLineEnding("a\nb").kind, "lf");
  assert.equal(detectLineEnding("a\rb").kind, "cr");
  assert.equal(detectLineEnding("a\r\nb\nc").kind, "mixed");
  assert.equal(detectLineEnding("abc").kind, "none");
  assert.match(detectLineEnding("a\r\nb").label, /Windows/);
});

test("visible whitespace", () => {
  assert.equal(visibleWhitespace("a b\tc\u00a0d\ne"), "a·b→c°d¶\ne");
  assert.equal(visibleWhitespace("a\r\nb"), "a¶\r\nb");
});

test("presets", () => {
  const p = (id: string) => SPACE_PRESETS.find((x) => x.id === id)?.options ?? {};
  assert.equal(cleanSpaces("The exam-\nple of a   PDF\ncopy line.\n\n\n\nNext  para\ngraph.", p("pdf")), "The example of a PDF copy line.\n\nNext para graph.");
  assert.equal(cleanSpaces("> Hi Bob\n> > older\n\n\n\nThanks", p("email")), "Hi Bob\nolder\n\nThanks");
  assert.equal(cleanSpaces("a  b\n c \n\n d", p("oneline")), "a b c d");
  assert.equal(cleanSpaces("function f() {\n\tif (x) {\n\t\ty();  \n\t}\n}", p("code2")), "function f() {\n  if (x) {\n    y();\n  }\n}");
});
