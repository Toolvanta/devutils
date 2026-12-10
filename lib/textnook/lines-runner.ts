import {
  addPrefixSuffix,
  duplicatesWithCounts,
  eolOf,
  filterLines,
  fromLines,
  numberLines,
  quoteAndJoin,
  randomSample,
  setOps,
  shuffle,
  sortByColumn,
  sortLines,
  splitByDelimiter,
  toLines,
  trimChars,
  uniqueLines,
  type NumberOptions,
  type SetOp,
  type SortMode,
  type UniqueOptions,
} from "./lines.ts";

export type LineOp =
  | { op: "sort"; mode: SortMode; caseSensitive: boolean; locale: string }
  | { op: "column"; column: number; delimiter: string; numeric: boolean; descending: boolean; locale: string }
  | ({ op: "unique"; showDuplicates: boolean } & UniqueOptions)
  | { op: "shuffle"; nonce?: number }
  | { op: "sample"; count: number; nonce?: number }
  | ({ op: "number"; start: number; separator: string } & NumberOptions)
  | { op: "filter"; needle: string; keep: boolean; caseSensitive: boolean }
  | { op: "affix"; prefix: string; suffix: string }
  | { op: "trim"; first: number; last: number }
  | { op: "quoteJoin"; quote: "'" | '"' | ""; separator: string }
  | { op: "split"; delimiter: string }
  | { op: "sets"; setOp: SetOp; caseSensitive: boolean };

export type LineResult = { output: string; before: number; after: number };

function unescapeSep(s: string): string {
  return s.replace(/\\([ntr\\])/g, (_, ch: string) => (ch === "n" ? "\n" : ch === "t" ? "\t" : ch === "r" ? "\r" : "\\"));
}

export function runLines(text: string, text2: string, p: LineOp): LineResult {
  const eol = eolOf(text);
  const lines = toLines(text);
  let out: string[];
  switch (p.op) {
    case "sort":
      out = sortLines(lines, p.mode, { caseSensitive: p.caseSensitive, locale: p.locale });
      break;
    case "column":
      out = sortByColumn(lines, { ...p, delimiter: unescapeSep(p.delimiter) });
      break;
    case "unique":
      out = p.showDuplicates ? duplicatesWithCounts(lines, p).map((d) => `${d.line}\t×${d.count}`) : uniqueLines(lines, p);
      break;
    case "shuffle":
      out = shuffle(lines);
      break;
    case "sample":
      out = randomSample(lines, p.count);
      break;
    case "number":
      out = numberLines(lines, p.start, unescapeSep(p.separator), p.pad);
      break;
    case "filter":
      out = filterLines(lines, p.needle, p.caseSensitive, p.keep);
      break;
    case "affix":
      out = addPrefixSuffix(lines, unescapeSep(p.prefix), unescapeSep(p.suffix));
      break;
    case "trim":
      out = trimChars(lines, p.first, p.last);
      break;
    case "quoteJoin":
      out = [quoteAndJoin(lines, { quote: p.quote, separator: unescapeSep(p.separator) })];
      break;
    case "split":
      out = splitByDelimiter(text, unescapeSep(p.delimiter));
      break;
    case "sets":
      out = setOps(lines, toLines(text2), p.setOp, p.caseSensitive);
      break;
  }
  return { output: fromLines(out, eol), before: lines.length, after: out.length };
}
