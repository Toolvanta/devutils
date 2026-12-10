// Case conversion: every case in CASES, title-case styles (AP, APA, Chicago, MLA, simple),
// protected words, Turkish locale and accidental Caps Lock repair.

export type TitleStyle = "simple" | "ap" | "apa" | "chicago" | "mla";

export const TITLE_STYLES: Record<TitleStyle, string> = {
  simple: "Simple (short words lowercase)",
  ap: "AP",
  apa: "APA",
  chicago: "Chicago",
  mla: "MLA",
};

export type CaseOptions = {
  titleStyle?: TitleStyle;
  /** Words kept exactly as typed in this list (iPhone, NASA, McDonald). */
  protectedWords?: string[];
  /** Title case only: keep words that already mix lower and upper case inside (eBay, iPhone). Default true. */
  keepMixedCase?: boolean;
  /** true: first/last word rules apply to every line; false: to the whole text. Default true. */
  perLine?: boolean;
  /** Turkish dotted/dotless i rules (i to İ, ı to I). */
  turkish?: boolean;
};

export const CASES = {
  upper: "UPPER CASE",
  lower: "lower case",
  title: "Title Case",
  sentence: "Sentence case",
  capitalize: "Capitalize Each Word",
  camel: "camelCase",
  pascal: "PascalCase",
  snake: "snake_case",
  kebab: "kebab-case",
  constant: "CONSTANT_CASE",
  dot: "dot.case",
  path: "path/case",
  train: "Train-Case",
  alternating: "aLtErNaTiNg cAsE",
  inverse: "iNVERSE cASE",
} as const;
export type CaseName = keyof typeof CASES;
export const CASE_NAMES = Object.keys(CASES) as CaseName[];

const SMALL_SPEC = "a an the and but or nor for so yet as at by in of off on per to up via".split(" ");
const SMALL_AP = "a an the and but or nor for at by in of on to up yet".split(" ");
const PREPOSITIONS =
  "about above across after against along among around before behind below beneath beside between beyond down during except from inside into like near onto over past since through throughout toward under underneath until upon with within without".split(
    " ",
  );

/** True when the (lowercased) word stays lowercase in the style, unless it is first, last or after a colon. */
function isMinor(word: string, style: TitleStyle): boolean {
  switch (style) {
    case "simple":
      return SMALL_SPEC.includes(word);
    case "ap":
      return SMALL_AP.includes(word);
    case "apa":
      // APA capitalises every word of four letters or more.
      return SMALL_SPEC.includes(word) && word.length <= 3;
    case "chicago":
    case "mla":
      return SMALL_SPEC.includes(word) || PREPOSITIONS.includes(word);
  }
}

const up = (s: string, tr?: boolean) => s.toLocaleUpperCase(tr ? "tr" : "en");
const low = (s: string, tr?: boolean) => s.toLocaleLowerCase(tr ? "tr" : "en");
const cap = (w: string, tr?: boolean) => {
  const [first = "", ...rest] = Array.from(w);
  return up(first, tr) + low(rest.join(""), tr);
};

/** Splits "helloWorld_foo-bar XMLParser version2Beta" into words for programmer cases. */
export function splitWords(text: string): string[] {
  return text
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .filter(Boolean);
}

const perLine = (text: string, fn: (line: string) => string) =>
  text
    .split(/(\r\n|\r|\n)/)
    .map((p, i) => (i % 2 ? p : fn(p)))
    .join("");

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Puts protected words back exactly as typed in the list. */
export function restoreProtected(text: string, words: string[] | undefined): string {
  const list = (words ?? []).map((w) => w.trim()).filter(Boolean);
  if (!list.length) return text;
  const map = new Map(list.map((w) => [w.toLocaleLowerCase(), w]));
  const alt = list
    .slice()
    .sort((a, b) => b.length - a.length)
    .map(escapeRe)
    .join("|");
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${alt})(?![\\p{L}\\p{N}])`, "giu");
  return text.replace(re, (m) => map.get(m.toLocaleLowerCase()) ?? m);
}

const isLink = (t: string) =>
  /^(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S+$/i.test(t) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t);
const hasInnerCaps = (t: string) => /\p{Ll}\p{Lu}/u.test(t);

function titleBlock(block: string, style: TitleStyle, o: CaseOptions): string {
  const parts = block.split(/(\s+)/);
  const wordIdx = parts.map((p, i) => (i % 2 === 0 && p ? i : -1)).filter((i) => i >= 0);
  const first = wordIdx[0];
  const last = wordIdx.at(-1);
  const keepMixed = o.keepMixedCase !== false;
  const tr = o.turkish;
  return parts
    .map((p, i) => {
      if (i % 2 || !p) return p;
      if (isLink(p) || (keepMixed && hasInnerCaps(p))) return p;
      const m = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/su.exec(p);
      if (!m) return p;
      const [, pre, core, post] = m;
      if (!core) return p;
      const prev = i >= 2 ? parts[i - 2] : "";
      const afterBreak = /[:?!.]$/.test(prev) || /^[—–-]$/.test(prev);
      const mustCap = i === first || i === last || afterBreak;
      const out = core.split("-").map((seg, k) => {
        const lower = low(seg, tr);
        if (!lower) return seg;
        const minor = isMinor(lower, style);
        // Chicago and MLA lowercase minor parts after a hyphen; other styles capitalise every part.
        if (k > 0 && (style === "chicago" || style === "mla") && minor) return lower;
        if (k === 0 && minor && !mustCap) return lower;
        return cap(seg, tr);
      });
      return pre + out.join("-") + post;
    })
    .join("");
}

/** Title case in the chosen style. */
export function titleCase(text: string, style: TitleStyle = "simple", o: CaseOptions = {}): string {
  const run = (t: string) => restoreProtected(titleBlock(t, style, o), o.protectedWords);
  return o.perLine === false ? run(text) : perLine(text, run);
}

function sentenceCase(text: string, o: CaseOptions): string {
  const tr = o.turkish;
  const out = low(text, tr).replace(
    /(^\s*|[.!?؟۔。]\s+|\n\s*)([^\p{L}]*)(\p{L})/gu,
    (_, a: string, b: string, c: string) => a + b + up(c, tr),
  );
  const withI = tr ? out : out.replace(/(?<![\p{L}\p{N}])i(?![\p{L}\p{N}])/gu, "I");
  return restoreProtected(withI, o.protectedWords);
}

export function convertCase(text: string, to: CaseName, o: CaseOptions = {}): string {
  const tr = o.turkish;
  switch (to) {
    case "upper":
      return up(text, tr);
    case "lower":
      return restoreProtected(low(text, tr), o.protectedWords);
    case "title":
      return titleCase(text, o.titleStyle ?? "simple", o);
    case "sentence":
      return sentenceCase(text, o);
    case "capitalize":
      return restoreProtected(
        text.replace(/[\p{L}\p{M}\p{N}'’]+/gu, (w) => cap(w, tr)),
        o.protectedWords,
      );
    case "camel":
      return perLine(text, (l) => splitWords(l).map((w, i) => (i ? cap(w, tr) : low(w, tr))).join(""));
    case "pascal":
      return perLine(text, (l) => splitWords(l).map((w) => cap(w, tr)).join(""));
    case "snake":
      return perLine(text, (l) => low(splitWords(l).join("_"), tr));
    case "kebab":
      return perLine(text, (l) => low(splitWords(l).join("-"), tr));
    case "constant":
      return perLine(text, (l) => up(splitWords(l).join("_"), tr));
    case "dot":
      return perLine(text, (l) => low(splitWords(l).join("."), tr));
    case "path":
      return perLine(text, (l) => low(splitWords(l).join("/"), tr));
    case "train":
      return perLine(text, (l) => splitWords(l).map((w) => cap(w, tr)).join("-"));
    case "alternating": {
      let n = 0;
      return Array.from(text, (c) => (/\p{L}/u.test(c) ? (n++ % 2 ? up(c, tr) : low(c, tr)) : c)).join("");
    }
    case "inverse":
      return Array.from(text, (c) => {
        const u = up(c, tr);
        return c === u ? low(c, tr) : u;
      }).join("");
  }
}

/** Fixes accidental Caps Lock: "cAPS lOCK" and "tHIS IS WRONG" become "Caps Lock" and "This is wrong". */
export function fixCapsLock(text: string): string {
  const flipped = (w: string) => /^\p{Ll}\p{Lu}+$/u.test(w);
  const normalCap = (w: string) => /^\p{Lu}\p{Ll}+$/u.test(w);
  const swap = (s: string) =>
    Array.from(s, (c) => (c === c.toLocaleUpperCase() ? c.toLocaleLowerCase() : c.toLocaleUpperCase())).join("");
  return perLine(text, (line) => {
    const words = line.match(/[\p{L}\p{M}]+/gu) ?? [];
    if (!words.some(flipped)) return line;
    if (!words.some(normalCap)) return swap(line);
    return line.replace(/[\p{L}\p{M}]+/gu, (w) => (flipped(w) ? cap(w) : w));
  });
}

/** What to tell the user about scripts without letter case (Arabic, Urdu, Hebrew, CJK...). */
export function caseNote(text: string): string | null {
  const letters = text.match(/\p{L}/gu);
  if (!letters) return null;
  const cased = letters.filter((c) => c.toLocaleLowerCase() !== c.toLocaleUpperCase()).length;
  if (cased === letters.length) return null;
  if (cased === 0) {
    return "This text has no letter case (Arabic, Urdu, Hebrew, Chinese and similar scripts), so case buttons leave it unchanged.";
  }
  return "Some letters (Arabic, Urdu, Hebrew, CJK or similar scripts) have no case and are left unchanged.";
}
