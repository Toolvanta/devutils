// Finding and removing invisible, unusual and dangerous Unicode characters.

import { normaliseTypography } from "./space.ts";

export type InvisibleKind = "space" | "zerowidth" | "joiner" | "bidi" | "variation" | "tag" | "control" | "format";

export type Info = { name: string; kind: InvisibleKind; space?: boolean; risk?: boolean; badge: string };

const INFO = new Map<number, Info>();
const add = (cp: number, name: string, kind: InvisibleKind, badge: string, extra: { space?: boolean; risk?: boolean } = {}) =>
  INFO.set(cp, { name, kind, badge, ...extra });

add(0x00a0, "No-break space", "space", "NBSP", { space: true });
add(0x00ad, "Soft hyphen", "format", "SHY");
add(0x034f, "Combining grapheme joiner", "format", "CGJ");
add(0x061c, "Arabic letter mark", "bidi", "ALM");
add(0x115f, "Hangul choseong filler", "format", "HCF");
add(0x1160, "Hangul jungseong filler", "format", "HJF");
add(0x1680, "Ogham space mark", "space", "OSM", { space: true });
add(0x180e, "Mongolian vowel separator", "zerowidth", "MVS");
add(0x200b, "Zero-width space", "zerowidth", "ZWSP");
add(0x200c, "Zero-width non-joiner", "joiner", "ZWNJ");
add(0x200d, "Zero-width joiner", "joiner", "ZWJ");
add(0x200e, "Left-to-right mark", "bidi", "LRM");
add(0x200f, "Right-to-left mark", "bidi", "RLM");
add(0x2028, "Line separator", "space", "LS", { space: true });
add(0x2029, "Paragraph separator", "space", "PS", { space: true });
add(0x202a, "Left-to-right embedding", "bidi", "LRE", { risk: true });
add(0x202b, "Right-to-left embedding", "bidi", "RLE", { risk: true });
add(0x202c, "Pop directional formatting", "bidi", "PDF", { risk: true });
add(0x202d, "Left-to-right override", "bidi", "LRO", { risk: true });
add(0x202e, "Right-to-left override", "bidi", "RLO", { risk: true });
add(0x202f, "Narrow no-break space", "space", "NNBSP", { space: true });
add(0x205f, "Medium mathematical space", "space", "MMSP", { space: true });
add(0x2060, "Word joiner", "zerowidth", "WJ");
add(0x2061, "Function application", "zerowidth", "FA");
add(0x2062, "Invisible times", "zerowidth", "IT");
add(0x2063, "Invisible separator", "zerowidth", "IS");
add(0x2064, "Invisible plus", "zerowidth", "IP");
add(0x2066, "Left-to-right isolate", "bidi", "LRI", { risk: true });
add(0x2067, "Right-to-left isolate", "bidi", "RLI", { risk: true });
add(0x2068, "First strong isolate", "bidi", "FSI", { risk: true });
add(0x2069, "Pop directional isolate", "bidi", "PDI", { risk: true });
add(0x206a, "Inhibit symmetric swapping", "format", "ISS");
add(0x206b, "Activate symmetric swapping", "format", "ASS");
add(0x206c, "Inhibit Arabic form shaping", "format", "IAFS");
add(0x206d, "Activate Arabic form shaping", "format", "AAFS");
add(0x206e, "National digit shapes", "format", "NADS");
add(0x206f, "Nominal digit shapes", "format", "NODS");
add(0x3000, "Ideographic space", "space", "IDSP", { space: true });
add(0x3164, "Hangul filler", "format", "HF");
add(0xfeff, "Byte order mark / zero-width no-break space", "zerowidth", "BOM");
add(0xffa0, "Halfwidth Hangul filler", "format", "HHF");
for (let cp = 0x2000; cp <= 0x200a; cp++) {
  const names = ["En quad", "Em quad", "En space", "Em space", "Three-per-em space", "Four-per-em space", "Six-per-em space", "Figure space", "Punctuation space", "Thin space", "Hair space"];
  add(cp, names[cp - 0x2000], "space", "SP" + (cp - 0x1fff), { space: true });
}

/** Information about one code point, or undefined when it is an ordinary visible character. */
export function describeChar(cp: number): Info | undefined {
  const known = INFO.get(cp);
  if (known) return known;
  if (cp >= 0xfe00 && cp <= 0xfe0f) return { name: `Variation selector-${cp - 0xfe00 + 1}`, kind: "variation", badge: `VS${cp - 0xfe00 + 1}` };
  if (cp >= 0xe0100 && cp <= 0xe01ef) return { name: `Variation selector-${cp - 0xe0100 + 17}`, kind: "variation", badge: `VS${cp - 0xe0100 + 17}` };
  if (cp >= 0xe0000 && cp <= 0xe007f) {
    const ch = cp >= 0xe0020 && cp <= 0xe007e ? String.fromCharCode(cp - 0xe0000) : "";
    return { name: ch ? `Tag character "${ch}"` : cp === 0xe007f ? "Cancel tag" : "Tag character", kind: "tag", badge: ch ? `TAG:${ch}` : "TAG" };
  }
  if ((cp < 0x20 && cp !== 9 && cp !== 10 && cp !== 13) || (cp >= 0x7f && cp <= 0x9f)) {
    return { name: "Control character", kind: "control", badge: "CTL" };
  }
  return undefined;
}

export const KIND_LABELS: Record<InvisibleKind, string> = {
  space: "Unusual spaces",
  zerowidth: "Zero-width",
  joiner: "Joiners (ZWNJ/ZWJ)",
  bidi: "Text direction",
  variation: "Variation selectors",
  tag: "Unicode tags",
  control: "Control codes",
  format: "Other invisible",
};

export type Found = {
  /** UTF-16 index in the text. */
  index: number;
  /** Position in code points from the start of the text. */
  offset: number;
  line: number;
  column: number;
  codePoint: number;
  name: string;
  kind: InvisibleKind;
  space: boolean;
  risk: boolean;
  badge: string;
};

export const hex = (cp: number) => "U+" + cp.toString(16).toUpperCase().padStart(4, "0");

/** Lists every invisible or unusual character with its position (line and column start at 1, counted in code points). */
export function findInvisible(text: string): Found[] {
  const out: Found[] = [];
  let line = 1;
  let col = 1;
  let offset = 0;
  let i = 0;
  while (i < text.length) {
    const cp = text.codePointAt(i) ?? 0;
    const len = cp > 0xffff ? 2 : 1;
    const d = describeChar(cp);
    if (d) {
      const isBomStart = cp === 0xfeff && i === 0;
      out.push({
        index: i,
        offset,
        line,
        column: col,
        codePoint: cp,
        name: isBomStart ? "Byte order mark (file start)" : d.name,
        kind: d.kind,
        space: !!d.space,
        risk: !!d.risk,
        badge: d.badge,
      });
    }
    if (cp === 10 || (cp === 13 && text.charCodeAt(i + 1) !== 10)) {
      line++;
      col = 1;
    } else if (cp !== 13) col++;
    i += len;
    offset++;
  }
  return out;
}

export type Group = { codePoint: number; name: string; kind: InvisibleKind; risk: boolean; space: boolean; count: number; badge: string; positions: { line: number; column: number }[] };

/** Groups findings by code point for the results table. */
export function groupFound(found: Found[], maxPositions = 5): Group[] {
  const map = new Map<number, Group>();
  for (const f of found) {
    let g = map.get(f.codePoint);
    if (!g) {
      g = { codePoint: f.codePoint, name: f.name, kind: f.kind, risk: f.risk, space: f.space, count: 0, badge: f.badge, positions: [] };
      map.set(f.codePoint, g);
    }
    g.count++;
    if (g.positions.length < maxPositions) g.positions.push({ line: f.line, column: f.column });
  }
  return [...map.values()].sort((a, b) => a.codePoint - b.codePoint);
}

const ARABIC = /[\u0600-ۿݐ-ݿࢠ-\u08ffﭐ-﷿ﹰ-\ufefe]/;
const PICTO = /\p{Extended_Pictographic}/u;

/** True when the text contains Arabic-script letters (Arabic, Urdu, Persian...). */
export const hasArabicScript = (text: string) => ARABIC.test(text);

/** Hidden message encoded with Unicode tag characters (U+E0020 to U+E007E map to ASCII). */
export function decodeTagMessage(text: string): string {
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= 0xe0020 && cp <= 0xe007e) out += String.fromCharCode(cp - 0xe0000);
  }
  return out;
}

/** Code points selected by default: everything found, except characters that are usually legitimate. */
export function defaultSelection(found: Found[], text: string): Set<number> {
  const arabic = hasArabicScript(text);
  const sel = new Set<number>();
  for (const f of found) {
    if (f.kind === "variation") continue;
    if (f.kind === "joiner" && (arabic || /\p{Extended_Pictographic}\u200d|\u200d\p{Extended_Pictographic}/u.test(text))) continue;
    sel.add(f.codePoint);
  }
  return sel;
}

export type RemoveOptions = {
  /** Space-like characters become a normal space instead of being deleted (default true). */
  spacesToSpace?: boolean;
  /** Keep ZWNJ/ZWJ inside Arabic-script words and emoji sequences, and VS16 after emoji (default true). */
  protectJoiners?: boolean;
};

/** Removes the chosen code points. */
export function removeInvisible(text: string, codePoints: Set<number>, o: RemoveOptions | boolean = {}): string {
  const opts: RemoveOptions = typeof o === "boolean" ? { spacesToSpace: o } : o;
  const spacesToSpace = opts.spacesToSpace !== false;
  const protect = opts.protectJoiners !== false;
  const chars = Array.from(text);
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0) ?? 0;
    if (!codePoints.has(cp)) {
      out += ch;
      continue;
    }
    const info = describeChar(cp);
    if (protect && info) {
      const prev = chars[i - 1] ?? "";
      const next = chars[i + 1] ?? "";
      if (info.kind === "joiner" && (ARABIC.test(prev) || ARABIC.test(next) || (PICTO.test(prev) && PICTO.test(next)) || (prev === "\ufe0f" && PICTO.test(next)))) {
        out += ch;
        continue;
      }
      if ((cp === 0xfe0f || cp === 0xfe0e) && (PICTO.test(prev) || /[0-9#*]/.test(prev))) {
        out += ch;
        continue;
      }
    }
    if (spacesToSpace && info?.space) out += cp === 0x2028 || cp === 0x2029 ? "\n" : " ";
  }
  return out;
}

export type Segment = { text: string; found?: Found };

/** Splits text into plain pieces and invisible characters (shown as badges), for the inline view. */
export function annotate(text: string, found: Found[]): Segment[] {
  const out: Segment[] = [];
  let pos = 0;
  for (const f of found) {
    if (f.index > pos) out.push({ text: text.slice(pos, f.index) });
    const len = f.codePoint > 0xffff ? 2 : 1;
    out.push({ text: text.slice(f.index, f.index + len), found: f });
    pos = f.index + len;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}

export type AiCleanupOptions = { spaces?: boolean; quotes?: boolean; dashes?: boolean; zeroWidth?: boolean };

/** Normalises special spaces, curly quotes, dashes and zero-width characters often found in pasted AI output. Does not detect AI text or watermarks. */
export function aiCleanup(text: string, o: AiCleanupOptions = {}): string {
  let out = text;
  if (o.spaces !== false) out = out.replace(/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g, " ");
  if (o.zeroWidth !== false) out = out.replace(/[\u200b\u2060\ufeff\u00ad]/g, "");
  out = normaliseTypography(out, { quotes: o.quotes !== false, dashes: o.dashes === true, ellipsis: false });
  return out;
}

export type Homoglyph = { word: string; index: number; line: number; column: number; suspects: { char: string; codePoint: number; script: "Cyrillic" | "Greek" }[] };

/** Words that mix Latin letters with look-alike Cyrillic or Greek letters (spoofing, copy-paste accidents). */
export function findHomoglyphs(text: string): Homoglyph[] {
  const out: Homoglyph[] = [];
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") lineStarts.push(i + 1);
  let li = 0;
  for (const m of text.matchAll(/[\p{L}\p{M}]+/gu)) {
    const word = m[0];
    if (!/\p{Script=Latin}/u.test(word)) continue;
    const suspects: Homoglyph["suspects"] = [];
    for (const ch of word) {
      if (/\p{Script=Cyrillic}/u.test(ch)) suspects.push({ char: ch, codePoint: ch.codePointAt(0) ?? 0, script: "Cyrillic" });
      else if (/\p{Script=Greek}/u.test(ch)) suspects.push({ char: ch, codePoint: ch.codePointAt(0) ?? 0, script: "Greek" });
    }
    if (!suspects.length) continue;
    while (li + 1 < lineStarts.length && lineStarts[li + 1] <= m.index) li++;
    out.push({ word, index: m.index, line: li + 1, column: m.index - lineStarts[li] + 1, suspects });
  }
  return out;
}
