import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PRESETS,
  applyRecipe,
  applyRule,
  casePreservingReplace,
  matchCase,
  parseRecipes,
  regexReplace,
  splitMatches,
  unescapeReplacement,
  type Rule,
} from "./regex.ts";
import { TIMED_OUT, withTimeout, type Timers } from "./timeout.ts";

const rx = (pattern: string, flags = "g", replacement = "", extra: Partial<Rule> = {}): Rule => ({ pattern, flags, replacement, mode: "regex", ...extra });
const out = (text: string, rule: Rule) => {
  const r = applyRule(text, rule);
  assert.ok(r.ok);
  return r.output;
};

test("regexReplace with groups, named groups and specials", () => {
  const r = regexReplace("John Smith", "(\\w+) (\\w+)", "g", "$2, $1");
  assert.ok(r.ok && r.output === "Smith, John" && r.total === 1);
  assert.equal(out("2024-05-06", rx("(?<y>\\d+)-(?<m>\\d+)-(?<d>\\d+)", "g", "$<d>/$<m>/$<y>")), "06/05/2024");
  assert.equal(out("cat", rx("cat", "g", "[$&]")), "[cat]");
  assert.equal(out("cat", rx("cat", "g", "$$1")), "$1");
  assert.equal(out("abc", rx("b", "g", "[$`|$']")), "a[a|c]c");
  assert.equal(out("ab", rx("(a)", "g", "$10")), "a0b");
  assert.equal(out("ab", rx("(a)", "g", "$2")), "$2b");
  assert.equal(out("aaa", rx("a", "", "b")), "baa");
  assert.equal(out("a1 b2", rx("\\d", "g", "")), "a b");
});

test("invalid regex and flags are reported", () => {
  const bad = regexReplace("x", "(", "g", "");
  assert.ok(!bad.ok && bad.error.length > 3);
  const flags = regexReplace("x", "x", "gz", "");
  assert.ok(!flags.ok && /Flags/.test(flags.error));
  const dup = regexReplace("x", "x", "gg", "");
  assert.ok(!dup.ok);
  const unicode = regexReplace("é", "\\p{L}", "u", "x");
  assert.ok(unicode.ok && unicode.output === "x");
  assert.ok(regexReplace("é", "\\p{L}", "g", "x").ok); // without u, \p is a literal p
  const empty = regexReplace("abc", "", "g", "x");
  assert.ok(empty.ok && empty.output === "abc" && empty.total === 0);
});

test("zero-length matches advance and terminate", () => {
  assert.equal(out("abc", rx("", "g", "-", {})), "abc");
  assert.equal(out("abc", rx("x*", "g", "-")), "-a-b-c-");
  assert.equal(out("a😀", rx("(?:)", "gu", "-")), "-a-😀-");
  assert.equal(out("line1\nline2", rx("^", "gm", "> ")), "> line1\n> line2");
});

test("plain mode escapes, whole word and flags", () => {
  assert.equal(out("a.b a*b", { pattern: "a.b", flags: "g", replacement: "X", mode: "plain" }), "X a*b");
  assert.equal(out("cat concat cat.", { pattern: "cat", flags: "g", replacement: "dog", mode: "plain", wholeWord: true }), "dog concat dog.");
  assert.equal(out("Cat cat", { pattern: "cat", flags: "gi", replacement: "dog", mode: "plain" }), "dog dog");
  assert.equal(out("été", { pattern: "t", flags: "g", replacement: "T", mode: "plain", wholeWord: true }), "été");
  assert.equal(out("(x)", { pattern: "(x)", flags: "g", replacement: "y", mode: "plain" }), "y");
});

test("case-preserving replace", () => {
  assert.equal(matchCase("Cat", "dog"), "Dog");
  assert.equal(matchCase("CAT", "dog"), "DOG");
  assert.equal(matchCase("cat", "Dog"), "Dog");
  assert.equal(matchCase("123", "dog"), "dog");
  assert.equal(matchCase("A", "dog"), "Dog");
  assert.equal(casePreservingReplace("Cat CAT cat cAt", "cat", "dog"), "Dog DOG dog dog");
  assert.equal(casePreservingReplace("category cat", "cat", "dog", true), "category dog");
});

test("match positions, groups and counts", () => {
  const r = applyRule("ab\ncd ab", rx("(a)b"));
  assert.ok(r.ok);
  assert.equal(r.total, 2);
  assert.deepEqual(r.matches.map((m) => [m.index, m.line, m.column, m.text, m.groups[0]]), [
    [0, 1, 1, "ab", "a"],
    [6, 2, 4, "ab", "a"],
  ]);
});

test("extract-only mode", () => {
  assert.equal(out("a@b.com, x y c@d.org", rx("\\S+@\\S+", "g", "", { extractOnly: true })), "a@b.com,\nc@d.org");
  assert.equal(out("k=1, j=2", rx("(\\w)=(\\d)", "g", "$2:$1", { extractOnly: true })), "1:k\n2:j");
  assert.equal(out("nothing", rx("\\d", "g", "", { extractOnly: true })), "");
});

test("a huge number of matches is counted exactly but listed up to the cap", () => {
  const text = "a".repeat(25_000);
  const r = applyRule(text, rx("a", "g", "b"));
  assert.ok(r.ok);
  assert.equal(r.total, 25_000);
  assert.equal(r.matches.length, 10_000);
  assert.ok(r.truncated);
  assert.equal(r.output, "b".repeat(25_000));
});

test("splitMatches", () => {
  assert.deepEqual(splitMatches("abcabc", [{ index: 1, length: 2 }, { index: 4, length: 1 }]), [
    { text: "a", hit: false },
    { text: "bc", hit: true },
    { text: "a", hit: false },
    { text: "b", hit: true },
    { text: "c", hit: false },
  ]);
  assert.deepEqual(splitMatches("abc", []), [{ text: "abc", hit: false }]);
  assert.deepEqual(splitMatches("abc", [{ index: 1, length: 0 }]), [{ text: "a", hit: false }, { text: "bc", hit: false }]);
  assert.deepEqual(splitMatches("", []), []);
});

test("unescapeReplacement", () => {
  assert.equal(unescapeReplacement("a\\nb\\tc\\\\d"), "a\nb\tc\\d");
});

test("applyRecipe runs rules in sequence", () => {
  const r = applyRecipe("Hello   World  foo", [rx(" {2,}", "g", " "), rx("foo", "g", "bar"), rx("zzz", "g", "q"), rx("hello", "gi", "Hi", { enabled: false })]);
  assert.equal(r.output, "Hello World bar");
  assert.deepEqual(r.steps.map((s) => s.count), [2, 1, 0, 0]);
  const order = applyRecipe("a", [rx("a", "g", "b"), rx("b", "g", "c")]);
  assert.equal(order.output, "c");
  const swapped = applyRecipe("a", [rx("b", "g", "c"), rx("a", "g", "b")]);
  assert.equal(swapped.output, "b");
  const bad = applyRecipe("a", [rx("a", "g", "b"), rx("(", "g", "")]);
  assert.match(bad.error ?? "", /Rule 2/);
  assert.equal(bad.output, "b");
  assert.equal(applyRecipe("x", []).output, "x");
  assert.equal(applyRecipe("a\nb", [rx("\\n", "g", "\\n\\t")]).output, "a\n\tb");
});

test("parseRecipes validates input", () => {
  const good = JSON.stringify([{ name: "A", rules: [rx("a", "g", "b"), { bogus: 1 }] }, { name: "B" }]);
  const parsed = parseRecipes(good);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].rules.length, 1);
  assert.throws(() => parseRecipes("not json"), /JSON/);
  assert.throws(() => parseRecipes("[]"), /No recipes/);
  assert.equal(parseRecipes(JSON.stringify({ name: "S", rules: [rx("a", "g", "b")] }))[0].name, "S");
});

test("presets do what they say", () => {
  const run = (id: string, text: string) => applyRecipe(text, (PRESETS.find((p) => p.id === id)?.rules ?? [])).output;
  assert.equal(run("urls", "see https://a.com/x?y=1 and www.b.org, ok (http://c.d)"), "see  and , ok ()");
  assert.equal(run("emails", "mail a.b+c@x-y.co.uk now"), "mail  now");
  assert.equal(run("x-emails", "a@b.com and c@d.org"), "a@b.com\nc@d.org");
  assert.equal(run("x-urls", "go to https://a.com/p. then www.b.org"), "https://a.com/p\nwww.b.org");
  assert.equal(run("x-phones", "call +1 (555) 123-4567 or 0300-1234567 now"), "+1 (555) 123-4567\n0300-1234567");
  assert.equal(run("pk-mobile", "0300-1234567, 03001234567, +92 300 1234567, 12345"), "0300-1234567\n03001234567\n+92 300 1234567");
  assert.equal(run("html", "<p class='a'>Hi <b>there</b></p><!-- x -->"), "Hi there");
  assert.equal(run("citations", "Fact[1] and more[12], also[3, 4] [a]."), "Fact and more, also [a].");
  assert.equal(run("timestamps", "[00:01:02] Hello 12:30 world (4:05) ok"), "Hello world ok");
  assert.equal(run("spaces", "a   b  c d"), "a b c d");
  assert.equal(run("linebreaks", "a\nb\r\n\nc"), "a b c");
  assert.equal(run("curly", `He said "hi" and it's 'fine'.`), "He said “hi” and it’s ‘fine’.");
});

test("timeout wrapper with a fake clock", async () => {
  const tasks: { fn: () => void; ms: number; id: number; cleared: boolean }[] = [];
  const timers: Timers = {
    set: (fn, ms) => {
      const t = { fn, ms, id: tasks.length, cleared: false };
      tasks.push(t);
      return t.id;
    },
    clear: (id) => {
      tasks[id as number].cleared = true;
    },
  };
  let killed = 0;
  // Work that never finishes: the fake clock fires the deadline.
  const hung = withTimeout(new Promise<number>(() => {}), 2000, () => killed++, timers);
  assert.equal(tasks[0].ms, 2000);
  tasks[0].fn();
  assert.equal(await hung, TIMED_OUT);
  assert.equal(killed, 1);
  // Work that finishes first clears the timer and never kills.
  const done = withTimeout(Promise.resolve(42), 2000, () => killed++, timers);
  assert.equal(await done, 42);
  assert.ok(tasks[1].cleared);
  tasks[1].fn();
  assert.equal(killed, 1);
  // Rejection passes through.
  await assert.rejects(withTimeout(Promise.reject(new Error("boom")), 10, () => {}, timers), /boom/);
  // Rejection after the timeout is ignored.
  let rejectLate: (e: Error) => void = () => {};
  const late = withTimeout(new Promise<number>((_, rej) => (rejectLate = rej)), 5, () => {}, timers);
  tasks.at(-1)?.fn();
  assert.equal(await late, TIMED_OUT);
  rejectLate(new Error("late"));
});
