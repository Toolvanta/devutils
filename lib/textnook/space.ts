// Whitespace and line-break clean-up, PDF/email repair and typography normalising.

export type LineEnding = "lf" | "crlf" | "cr";

export type SpaceOptions = {
  /** Treat NBSP and other Unicode spaces as normal spaces (default true). */
  unicodeSpaces?: boolean;
  trimLines?: boolean;
  /** Remove spaces at the end of lines only. */
  trimTrailing?: boolean;
  collapseSpaces?: boolean;
  /** With collapseSpaces: leave leading indentation alone (code). */
  keepIndent?: boolean;
  removeEmptyLines?: boolean;
  /** Runs of blank lines become one blank line. */
  collapseBlankLines?: boolean;
  /** Single line breaks become spaces; blank lines (paragraphs) stay. */
  unwrapParagraphs?: boolean;
  /** Everything becomes one line. */
  joinLines?: boolean;
  /** "exam-\nple" becomes "example". */
  fixHyphenation?: boolean;
  stripQuoteMarkers?: boolean;
  stripListMarkers?: boolean;
  tabs?: "keep" | "toSpaces" | "toTabs";
  tabSize?: number;
  /** Re-indent leading whitespace to this many spaces per level. */
  reindent?: number;
  typography?: boolean;
  lineEnding?: LineEnding;
};

const EOL: Record<LineEnding, string> = { lf: "\n", crlf: "\r\n", cr: "\r" };

/** Unicode spaces other than the ordinary space, tab and line breaks. */
const ODD_SPACES = /[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000\u180e]/g;
const CJK = /[⺀-鿿가-\ud7af豈-\ufaff\uff00-\uffef\u3000-〿]|[\ud840-\ud87f][\udc00-\udfff]/;

export const normaliseNewlines = (t: string) => t.replace(/\r\n?|[\u2028\u2029\u0085]/g, "\n");

export type LineEndingInfo = { kind: "crlf" | "lf" | "cr" | "mixed" | "none"; label: string };

/** Detects the line ending style of a text. */
export function detectLineEnding(text: string): LineEndingInfo {
  const crlf = (text.match(/\r\n/g) ?? []).length;
  const lf = (text.match(/(?<!\r)\n/g) ?? []).length;
  const cr = (text.match(/\r(?!\n)/g) ?? []).length;
  const kinds = [crlf, lf, cr].filter(Boolean).length;
  if (kinds === 0) return { kind: "none", label: "no line breaks" };
  if (kinds > 1) return { kind: "mixed", label: "mixed line endings" };
  if (crlf) return { kind: "crlf", label: "CRLF (Windows)" };
  if (lf) return { kind: "lf", label: "LF (Linux, macOS)" };
  return { kind: "cr", label: "CR (old Mac)" };
}

/** Joins two pieces of text: no space when both sides are CJK. */
function glue(a: string, b: string): string {
  const x = a.trimEnd();
  const y = b.trim();
  if (!x) return y;
  if (!y) return x;
  const lastCh = Array.from(x).at(-1) ?? "";
  const firstCh = Array.from(y)[0] ?? "";
  return CJK.test(lastCh) && CJK.test(firstCh) ? x + y : x + " " + y;
}

/** "exam-\nple" becomes "example" (only when a lowercase letter follows). Soft hyphens at line ends are dropped too. */
export function fixHyphenation(text: string): string {
  return normaliseNewlines(text)
    .replace(/(\p{L})-[ \t]*\n[ \t]*(?=\p{Ll})/gu, "$1")
    .replace(/\u00ad[ \t]*\n[ \t]*/g, "");
}

/** Single line breaks become spaces, blank lines (paragraph breaks) are kept. */
export function unwrapParagraphs(text: string): string {
  const out: string[] = [];
  let current: string | null = null;
  for (const line of normaliseNewlines(text).split("\n")) {
    if (line.trim() === "") {
      if (current !== null) out.push(current);
      current = null;
      out.push("");
    } else current = current === null ? line.trimEnd() : glue(current, line);
  }
  if (current !== null) out.push(current);
  return out.join("\n");
}

/** Everything on one line. */
export function joinAllLines(text: string): string {
  return normaliseNewlines(text)
    .split("\n")
    .reduce((acc, line) => glue(acc, line), "");
}

export type TypographyOptions = { quotes?: boolean; dashes?: boolean; ellipsis?: boolean };

/** Smart quotes to straight quotes, em/en dashes to hyphens, ellipsis character to three dots. */
export function normaliseTypography(text: string, o: TypographyOptions = {}): string {
  let out = text;
  if (o.quotes !== false) out = out.replace(/[‘’‚‛′]/g, "'").replace(/[“”„‟″]/g, '"');
  if (o.dashes !== false) out = out.replace(/[‒–—―−]/g, "-");
  if (o.ellipsis !== false) out = out.replace(/…/g, "...");
  return out;
}

/** Removes leading ">" quote markers (email replies), however deeply nested. */
export const stripQuoteMarkers = (text: string) => text.replace(/^[ \t]*(?:>[ \t]?)+/gm, "");

/** Removes bullets and list numbering at the start of lines ("1.", "2)", "(a)", "-", "•"). */
export const stripListMarkers = (text: string) =>
  text.replace(/^([ \t]*)(?:[-*•‣◦▪·–—]|\(?\d{1,4}[.)]|\(?[a-zA-Z][.)])[ \t]+/gm, "$1");

/** Shows spaces as ·, tabs as →, non-breaking spaces as ° and line ends as ¶. */
export function visibleWhitespace(text: string): string {
  return text
    .replace(/ /g, "·")
    .replace(/\t/g, "→")
    .replace(/\u00a0/g, "°")
    .replace(/\r\n|\n|\r/g, (m) => "¶" + m);
}

function reindentLines(lines: string[], to: number, tabSize: number): string[] {
  const indents = lines.map((l) => {
    const lead = /^[ \t]*/.exec(l)?.[0] ?? "";
    return lead.replace(/\t/g, " ".repeat(tabSize)).length;
  });
  const positives = indents.filter((n, i) => n > 0 && lines[i].trim() !== "");
  if (!positives.length) return lines;
  const unit = Math.max(2, Math.min(...positives));
  return lines.map((l, i) => {
    if (l.trim() === "") return l;
    return " ".repeat(Math.round(indents[i] / unit) * to) + l.replace(/^[ \t]*/, "");
  });
}

/** Whitespace clean-up in a fixed order. Line endings are written in the chosen style (LF by default). */
export function cleanSpaces(text: string, o: SpaceOptions): string {
  const size = Math.max(1, Math.floor(o.tabSize ?? 4));
  let t = normaliseNewlines(text);
  if (o.unicodeSpaces !== false) t = t.replace(ODD_SPACES, " ");
  if (o.stripQuoteMarkers) t = stripQuoteMarkers(t);
  if (o.stripListMarkers) t = stripListMarkers(t);
  if (o.fixHyphenation) t = fixHyphenation(t);
  if (o.unwrapParagraphs) t = unwrapParagraphs(t);
  if (o.joinLines) t = joinAllLines(t);
  let lines = t.split("\n");
  if (o.reindent) lines = reindentLines(lines, Math.max(1, Math.floor(o.reindent)), size);
  if (o.tabs === "toSpaces") lines = lines.map((l) => l.replace(/\t/g, " ".repeat(size)));
  if (o.tabs === "toTabs") {
    lines = lines.map((l) => {
      const lead = /^ */.exec(l)?.[0].length ?? 0;
      return "\t".repeat(Math.floor(lead / size)) + " ".repeat(lead % size) + l.slice(lead);
    });
  }
  if (o.collapseSpaces) {
    lines = lines.map((l) => {
      const lead = o.keepIndent ? (/^[ \t]*/.exec(l)?.[0] ?? "") : "";
      return lead + l.slice(lead.length).replace(/[ \t]{2,}/g, " ");
    });
  }
  if (o.trimLines) lines = lines.map((l) => l.trim());
  else if (o.trimTrailing) lines = lines.map((l) => l.trimEnd());
  if (o.removeEmptyLines) lines = lines.filter((l) => l.trim() !== "");
  else if (o.collapseBlankLines) lines = lines.filter((l, i) => l.trim() !== "" || (i > 0 && lines[i - 1].trim() !== ""));
  let result = lines.join(EOL[o.lineEnding ?? "lf"]);
  if (o.typography) result = normaliseTypography(result);
  return result;
}

export type SpacePreset = { id: string; label: string; hint: string; options: SpaceOptions };

export const SPACE_PRESETS: SpacePreset[] = [
  {
    id: "pdf",
    label: "Clean PDF copy",
    hint: "Fixes split words, joins hard-wrapped lines, keeps paragraphs.",
    options: { unicodeSpaces: true, fixHyphenation: true, unwrapParagraphs: true, collapseSpaces: true, trimLines: true, collapseBlankLines: true },
  },
  {
    id: "email",
    label: "Clean email reply",
    hint: "Removes > quote markers and tidies blank lines.",
    options: { unicodeSpaces: true, stripQuoteMarkers: true, trimLines: true, collapseBlankLines: true },
  },
  {
    id: "oneline",
    label: "Make one line",
    hint: "Everything on a single line with single spaces.",
    options: { unicodeSpaces: true, joinLines: true, collapseSpaces: true, trimLines: true },
  },
  {
    id: "code2",
    label: "Code indentation to 2 spaces",
    hint: "Tabs or 4-space levels become 2 spaces; trailing spaces removed.",
    options: { unicodeSpaces: false, reindent: 2, tabs: "toSpaces", tabSize: 4, trimTrailing: true },
  },
];
