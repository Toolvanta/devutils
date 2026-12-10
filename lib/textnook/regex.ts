// Find and replace with plain text or regular expressions, presets and multi-rule recipes.

export type Rule = {
  pattern: string;
  /** Flags among g, i, m, s, u. */
  flags: string;
  replacement: string;
  mode: "regex" | "plain";
  wholeWord?: boolean;
  /** Replacement copies the case of the match (cat to dog keeps Cat to Dog). */
  preserveCase?: boolean;
  /** Output only the matches, one per line, instead of the replaced text. */
  extractOnly?: boolean;
  enabled?: boolean;
};

export type MatchInfo = {
  index: number;
  length: number;
  /** 1-based line and column of the match start. */
  line: number;
  column: number;
  text: string;
  groups: (string | undefined)[];
};

export type RegexResult =
  | { ok: true; output: string; matches: MatchInfo[]; total: number; truncated: boolean }
  | { ok: false; error: string };

export const MAX_LISTED = 10_000;

export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Turns \n, \t and \\ typed in a replacement box into real characters. */
export const unescapeReplacement = (s: string) => s.replace(/\\([nrt\\])/g, (_, c: string) => (c === "n" ? "\n" : c === "r" ? "\r" : c === "t" ? "\t" : "\\"));

export type Compiled = { ok: true; re: RegExp } | { ok: false; error: string };

/** Builds the RegExp (always global) for a rule. */
export function compileRule(rule: Pick<Rule, "pattern" | "flags" | "mode" | "wholeWord">): Compiled {
  const { pattern, flags, mode } = rule;
  if (/[^gimsu]/.test(flags) || new Set(flags).size !== flags.length) {
    return { ok: false, error: "Flags can only be g, i, m, s and u, once each." };
  }
  let source = mode === "plain" ? escapeRegExp(pattern) : pattern;
  let f = flags;
  if (rule.wholeWord) {
    source = `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`;
    if (!f.includes("u")) f += "u";
  }
  if (!f.includes("g")) f += "g";
  try {
    return { ok: true, re: new RegExp(source, f) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.replace(/^Invalid regular expression: /, "") : String(e) };
  }
}

/** Expands $1, $<name>, $&, $`, $' and $$ in a replacement for one match. */
export function expandReplacement(template: string, m: RegExpExecArray, input: string): string {
  return template.replace(/\$(\$|&|`|'|\d{1,2}|<[^>]*>)/g, (all, tok: string) => {
    if (tok === "$") return "$";
    if (tok === "&") return m[0];
    if (tok === "`") return input.slice(0, m.index);
    if (tok === "'") return input.slice(m.index + m[0].length);
    if (tok[0] === "<") return m.groups ? (m.groups[tok.slice(1, -1)] ?? "") : all;
    const groupCount = m.length - 1;
    let n = Number(tok);
    let rest = "";
    if (tok.length === 2 && n > groupCount) {
      n = Number(tok[0]);
      rest = tok[1];
    }
    if (n < 1 || n > groupCount) return all;
    return (m[n] ?? "") + rest;
  });
}

/** Copies the case pattern of `source` onto `replacement`. */
export function matchCase(source: string, replacement: string): string {
  if (!/\p{L}/u.test(source)) return replacement;
  if (source.length > 1 && source === source.toLocaleUpperCase() && source !== source.toLocaleLowerCase()) return replacement.toLocaleUpperCase();
  const [first = "", ...rest] = Array.from(source);
  if (first !== first.toLocaleLowerCase() && rest.join("") === rest.join("").toLocaleLowerCase()) {
    const [r0 = "", ...r] = Array.from(replacement);
    return r0.toLocaleUpperCase() + r.join("");
  }
  return replacement;
}

function lineStarts(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") starts.push(i + 1);
  return starts;
}

/** Applies one rule. Zero-length matches advance, so nothing loops forever. */
export function applyRule(text: string, rule: Rule): RegexResult {
  if (!rule.pattern) return { ok: true, output: text, matches: [], total: 0, truncated: false };
  const c = compileRule(rule);
  if (!c.ok) return c;
  const re = c.re;
  const once = !rule.flags.includes("g");
  const starts = lineStarts(text);
  const matches: MatchInfo[] = [];
  const template = rule.replacement;
  let out = "";
  let last = 0;
  let total = 0;
  const extracted: string[] = [];
  let lineIdx = 0;
  re.lastIndex = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    total++;
    if (matches.length < MAX_LISTED) {
      while (lineIdx + 1 < starts.length && starts[lineIdx + 1] <= m.index) lineIdx++;
      matches.push({ index: m.index, length: m[0].length, line: lineIdx + 1, column: m.index - starts[lineIdx] + 1, text: m[0], groups: m.slice(1) });
    }
    let repl = expandReplacement(template, m, text);
    if (rule.preserveCase) repl = matchCase(m[0], repl);
    if (rule.extractOnly) extracted.push(template ? repl : m[0]);
    else {
      out += text.slice(last, m.index) + repl;
      last = m.index + m[0].length;
    }
    if (m[0] === "") re.lastIndex += re.unicode && /[\ud800-\udbff]/.test(text[re.lastIndex] ?? "") ? 2 : 1;
    if (once) break;
    if (re.lastIndex > text.length) break;
  }
  const output = rule.extractOnly ? extracted.join("\n") : out + text.slice(last);
  return { ok: true, output, matches, total, truncated: total > matches.length };
}

/** Compatibility helper: find and replace with a regex and flags string. */
export function regexReplace(text: string, pattern: string, flags: string, replacement: string): RegexResult {
  return applyRule(text, { pattern, flags, replacement, mode: "regex" });
}

/** Replace "cat" with "dog" and keep Cat to Dog, CAT to DOG. */
export function casePreservingReplace(text: string, find: string, replacement: string, wholeWord = false): string {
  const r = applyRule(text, { pattern: find, flags: "gi", replacement, mode: "plain", wholeWord, preserveCase: true });
  return r.ok ? r.output : text;
}

/** Pieces of text with `hit` marking regex matches, for highlighting. */
export function splitMatches(text: string, matches: { index: number; length: number }[]): { text: string; hit: boolean }[] {
  const out: { text: string; hit: boolean }[] = [];
  let pos = 0;
  for (const m of matches) {
    if (m.index < pos) continue;
    if (m.index > pos) out.push({ text: text.slice(pos, m.index), hit: false });
    if (m.length) out.push({ text: text.slice(m.index, m.index + m.length), hit: true });
    pos = m.index + m.length;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), hit: false });
  return out;
}

export type RecipeResult = {
  output: string;
  steps: { index: number; count: number; error?: string }[];
  error?: string;
};

/** Runs enabled rules one after another; each rule sees the output of the previous one. */
export function applyRecipe(text: string, rules: Rule[]): RecipeResult {
  let current = text;
  const steps: RecipeResult["steps"] = [];
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    if (rule.enabled === false || !rule.pattern) {
      steps.push({ index: i, count: 0 });
      continue;
    }
    const r = applyRule(current, { ...rule, replacement: unescapeReplacement(rule.replacement) });
    if (!r.ok) {
      steps.push({ index: i, count: 0, error: r.error });
      return { output: current, steps, error: `Rule ${i + 1}: ${r.error}` };
    }
    steps.push({ index: i, count: r.total });
    current = r.output;
  }
  return { output: current, steps };
}

export type Recipe = { name: string; rules: Rule[] };

const isRule = (v: unknown): v is Rule => {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return typeof r.pattern === "string" && typeof r.flags === "string" && typeof r.replacement === "string" && (r.mode === "regex" || r.mode === "plain");
};

/** Parses an exported recipes file. Invalid entries are skipped. */
export function parseRecipes(json: string): Recipe[] {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("This is not valid JSON.");
  }
  const list = Array.isArray(data) ? data : [data];
  const out: Recipe[] = [];
  for (const item of list) {
    if (typeof item !== "object" || item === null) continue;
    const r = item as Record<string, unknown>;
    if (typeof r.name === "string" && Array.isArray(r.rules)) {
      const rules = r.rules.filter(isRule).map((x) => ({ ...x }));
      if (rules.length) out.push({ name: r.name.slice(0, 80), rules });
    }
  }
  if (!out.length) throw new Error("No recipes found in this file.");
  return out;
}

export type Preset = { id: string; label: string; note: string; rules: Rule[] };

const rule = (pattern: string, flags: string, replacement: string, extra: Partial<Rule> = {}): Rule => ({ pattern, flags, replacement, mode: "regex", ...extra });

/** http(s) and www addresses; trailing punctuation such as a full stop is not part of the link. */
const URL_PATTERN = String.raw`(?:https?:\/\/|www\.)[^\s<>"')\]]*[^\s<>"')\].,;:!?]`;

export const PRESETS: Preset[] = [
  { id: "urls", label: "Remove URLs", note: "Web addresses starting with http, https or www.", rules: [rule(URL_PATTERN, "gi", "")] },
  { id: "emails", label: "Remove emails", note: "Email addresses.", rules: [rule(String.raw`[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}`, "giu", "")] },
  { id: "x-emails", label: "Extract emails", note: "Lists every email address, one per line.", rules: [rule(String.raw`[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}`, "giu", "", { extractOnly: true })] },
  { id: "x-urls", label: "Extract URLs", note: "Lists every web address, one per line.", rules: [rule(URL_PATTERN, "gi", "", { extractOnly: true })] },
  { id: "x-phones", label: "Extract phone numbers", note: "International and local number formats.", rules: [rule(String.raw`\+?\d[\d\s().-]{7,}\d`, "g", "", { extractOnly: true })] },
  { id: "pk-mobile", label: "Pakistani mobile numbers", note: "03xx-xxxxxxx, 03xxxxxxxxx and +92 3xx xxxxxxx.", rules: [rule(String.raw`(?<!\d)(?:\+92[ -]?|0092[ -]?|0)?3\d{2}[- ]?\d{7}(?!\d)`, "g", "", { extractOnly: true })] },
  { id: "html", label: "Remove HTML tags", note: "Tags and comments; text between tags stays.", rules: [rule(String.raw`<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>`, "g", "")] },
  { id: "citations", label: "Remove [1] citation markers", note: "Markers like [1], [12] and [3, 4].", rules: [rule(String.raw`\[\d+(?:\s*[,–-]\s*\d+)*\]`, "g", "")] },
  { id: "timestamps", label: "Remove timestamps", note: "Times like 12:30, [01:02:03] and (4:05).", rules: [rule(String.raw`[\[(]?\b\d{1,2}:\d{2}(?::\d{2})?(?:\.\d{1,3})?\b[\])]?[ \t]*`, "g", "")] },
  { id: "spaces", label: "Double space to single", note: "Two or more spaces become one.", rules: [rule(" {2,}", "g", " ")] },
  { id: "linebreaks", label: "Line breaks to spaces", note: "Replaces each line break with a space.", rules: [rule(String.raw`\r?\n+`, "g", " ")] },
  {
    id: "curly",
    label: "Straight to curly quotes",
    note: "Two rules: opening quotes first, then closing quotes.",
    rules: [
      rule(String.raw`(^|[\s(\[{—–-])"`, "gm", "$1“"),
      rule('"', "g", "”"),
      rule(String.raw`(^|[\s(\[{—–-])'`, "gm", "$1‘"),
      rule("'", "g", "’"),
    ],
  },
];
