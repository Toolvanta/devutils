// Line tools: sort, dedupe, shuffle, number, filter, format and compare lists.

export type Random = () => number;

/** Splits text into lines. One trailing line break does not create an empty item. */
export function toLines(text: string): string[] {
  if (text === "") return [];
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.length > 1 && lines.at(-1) === "") lines.pop();
  return lines;
}

export const fromLines = (lines: string[], eol = "\n") => lines.join(eol);

/** Uses CRLF when the text has CRLF line endings, otherwise LF. */
export const eolOf = (text: string) => (text.includes("\r\n") ? "\r\n" : "\n");

function makeCollator(locale: string | undefined, o: Intl.CollatorOptions): Intl.Collator {
  try {
    return new Intl.Collator(locale || undefined, o);
  } catch {
    return new Intl.Collator(undefined, o);
  }
}

export type SortMode = "az" | "za" | "natural" | "naturalDesc" | "length" | "lengthDesc" | "reverse";
export type SortOptions = { caseSensitive?: boolean; locale?: string };

export function sortLines(lines: string[], mode: SortMode, o: SortOptions = {}): string[] {
  if (mode === "reverse") return [...lines].reverse();
  const sensitivity = o.caseSensitive ? "variant" : "base";
  const plain = makeCollator(o.locale, { sensitivity });
  const natural = makeCollator(o.locale, { numeric: true, sensitivity });
  const exact = makeCollator(o.locale, { numeric: mode.startsWith("natural"), sensitivity: "variant" });
  const out = [...lines];
  const by = mode.startsWith("natural") ? natural : plain;
  if (mode === "length" || mode === "lengthDesc") {
    out.sort((a, b) => Array.from(a).length - Array.from(b).length || plain.compare(a, b) || exact.compare(a, b));
  } else {
    out.sort((a, b) => by.compare(a, b) || exact.compare(a, b));
  }
  return mode === "za" || mode === "naturalDesc" || mode === "lengthDesc" ? out.reverse() : out;
}

/** Splits a line into fields. Quotes are honoured (a "," inside "..." does not split). */
export function splitFields(line: string, delimiter: string): string[] {
  if (!delimiter) return [line];
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && line.startsWith(delimiter, i)) {
      out.push(cur);
      cur = "";
      i += delimiter.length - 1;
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

export type ColumnSortOptions = { column: number; delimiter: string; numeric?: boolean; descending?: boolean; locale?: string };

/** Sorts lines by the Nth (1-based) field. Lines without that field go last. */
export function sortByColumn(lines: string[], o: ColumnSortOptions): string[] {
  const col = Math.max(1, Math.floor(o.column)) - 1;
  const collator = makeCollator(o.locale, { numeric: true, sensitivity: "base" });
  const keyed = lines.map((line, i) => {
    const f = splitFields(line, o.delimiter);
    return { line, i, has: col < f.length, key: (f[col] ?? "").trim() };
  });
  const num = (s: string) => Number(s.replace(/[,\s]/g, ""));
  keyed.sort((a, b) => {
    if (a.has !== b.has) return a.has ? -1 : 1;
    let c: number;
    if (o.numeric) {
      const x = num(a.key);
      const y = num(b.key);
      const nx = Number.isNaN(x);
      const ny = Number.isNaN(y);
      c = nx || ny ? (nx === ny ? 0 : nx ? 1 : -1) : x - y;
      if (o.descending && !(nx || ny)) c = -c;
    } else {
      c = collator.compare(a.key, b.key);
      if (o.descending) c = -c;
    }
    return c || a.i - b.i;
  });
  return keyed.map((k) => k.line);
}

/** Random numbers in [0, 1) from crypto.getRandomValues (buffered). Falls back to Math.random. */
export function secureRandom(): Random {
  const cryptoObj = typeof crypto !== "undefined" ? crypto : undefined;
  if (!cryptoObj?.getRandomValues) return Math.random;
  const buf = new Uint32Array(2048);
  let pos = buf.length;
  return () => {
    if (pos >= buf.length) {
      cryptoObj.getRandomValues(buf);
      pos = 0;
    }
    return buf[pos++] / 4294967296;
  };
}

/** Fisher–Yates shuffle. `random` is injectable for tests. */
export function shuffle<T>(items: T[], random: Random = secureRandom()): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** N random lines (original order is not kept). */
export function randomSample<T>(items: T[], n: number, random: Random = secureRandom()): T[] {
  return shuffle(items, random).slice(0, Math.max(0, Math.floor(n)));
}

export type UniqueOptions = {
  caseSensitive?: boolean;
  keep?: "first" | "last";
  /** Compare lines after trimming (output lines are not changed). */
  trim?: boolean;
  /** Drop empty lines before comparing. */
  ignoreEmpty?: boolean;
};

const keyOf = (l: string, o: UniqueOptions) => {
  const t = o.trim ? l.trim() : l;
  return o.caseSensitive === false ? t.toLocaleLowerCase() : t;
};

/** Removes duplicate lines, keeping the first (default) or last copy. */
export function uniqueLines(lines: string[], o: UniqueOptions = {}): string[] {
  const src = o.ignoreEmpty ? lines.filter((l) => l.trim() !== "") : lines;
  if (o.keep === "last") {
    const lastIndex = new Map<string, number>();
    src.forEach((l, i) => lastIndex.set(keyOf(l, o), i));
    return src.filter((l, i) => lastIndex.get(keyOf(l, o)) === i);
  }
  const seen = new Set<string>();
  return src.filter((l) => {
    const k = keyOf(l, o);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Lines that appear more than once, with how many times (most frequent first). */
export function duplicatesWithCounts(lines: string[], o: UniqueOptions = {}): { line: string; count: number }[] {
  const src = o.ignoreEmpty ? lines.filter((l) => l.trim() !== "") : lines;
  const counts = new Map<string, { line: string; count: number }>();
  for (const l of src) {
    const k = keyOf(l, o);
    const e = counts.get(k);
    if (e) e.count++;
    else counts.set(k, { line: l, count: 1 });
  }
  return [...counts.values()].filter((e) => e.count > 1).sort((a, b) => b.count - a.count);
}

export type NumberOptions = { start?: number; separator?: string; pad?: "none" | "space" | "zero" };

export function numberLines(lines: string[], start = 1, separator = ". ", pad: NumberOptions["pad"] = "space"): string[] {
  const last = start + lines.length - 1;
  const width = Math.max(String(start).length, String(last).length);
  return lines.map((l, i) => {
    const n = String(start + i);
    const label = pad === "none" ? n : n.padStart(width, pad === "zero" ? "0" : " ");
    return `${label}${separator}${l}`;
  });
}

/** Removes lines containing `needle` (or keeps only them when keep = true). */
export function filterLines(lines: string[], needle: string, caseSensitive = false, keep = false): string[] {
  if (!needle) return lines;
  const n = caseSensitive ? needle : needle.toLocaleLowerCase();
  return lines.filter((l) => (caseSensitive ? l : l.toLocaleLowerCase()).includes(n) === keep);
}

export const addPrefixSuffix = (lines: string[], prefix: string, suffix: string) => lines.map((l) => prefix + l + suffix);

/** Removes the first/last N characters (code points) of every line. */
export function trimChars(lines: string[], first: number, last: number): string[] {
  const a = Math.max(0, Math.floor(first) || 0);
  const b = Math.max(0, Math.floor(last) || 0);
  return lines.map((l) => {
    const cps = Array.from(l);
    return cps.slice(a, Math.max(a, cps.length - b)).join("");
  });
}

export type QuoteJoinOptions = { quote: "'" | '"' | ""; separator: string; skipEmpty?: boolean };

/** Wraps each line in quotes and joins them, for example into SQL IN lists: 'a', 'b', 'c'. Quote characters inside are escaped. */
export function quoteAndJoin(lines: string[], o: QuoteJoinOptions): string {
  const src = o.skipEmpty === false ? lines : lines.filter((l) => l.trim() !== "");
  const wrap = (l: string) => (o.quote === "'" ? `'${l.replace(/'/g, "''")}'` : o.quote === '"' ? `"${l.replace(/"/g, '""')}"` : l);
  return src.map(wrap).join(o.separator);
}

/** Splits text into lines at a delimiter (literal text, not a pattern). Empty pieces are dropped when skipEmpty. */
export function splitByDelimiter(text: string, delimiter: string, skipEmpty = true): string[] {
  if (!delimiter) return toLines(text);
  const parts = text.split(delimiter).map((p) => p.replace(/^\r?\n|\r?\n$/g, ""));
  return skipEmpty ? parts.filter((p) => p.trim() !== "") : parts;
}

export type SetOp = "union" | "intersection" | "aMinusB" | "bMinusA" | "symmetric";

/** Compares two lists (blank lines ignored). Result keeps first-seen order and has no duplicates. */
export function setOps(a: string[], b: string[], op: SetOp, caseSensitive = true): string[] {
  const k = (l: string) => (caseSensitive ? l.trim() : l.trim().toLocaleLowerCase());
  const clean = (l: string[]) => l.filter((x) => x.trim() !== "");
  const A = clean(a);
  const B = clean(b);
  const inA = new Set(A.map(k));
  const inB = new Set(B.map(k));
  const dedupe = (l: string[]) => uniqueLines(l, { caseSensitive, trim: true });
  switch (op) {
    case "union":
      return dedupe([...A, ...B]);
    case "intersection":
      return dedupe(A.filter((l) => inB.has(k(l))));
    case "aMinusB":
      return dedupe(A.filter((l) => !inB.has(k(l))));
    case "bMinusA":
      return dedupe(B.filter((l) => !inA.has(k(l))));
    case "symmetric":
      return dedupe([...A.filter((l) => !inB.has(k(l))), ...B.filter((l) => !inA.has(k(l)))]);
  }
}
