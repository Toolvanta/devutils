"use client";

import { useMemo, useRef, useState } from "react";
import { downloadText, toCsv } from "#shared/core";
import { Select, useLocalState } from "#shared/ui";
import { PRESETS, applyRecipe, applyRule, parseRecipes, splitMatches, unescapeReplacement, type Recipe, type Rule } from "../../lib/textnook/regex.ts";
import type { TaskReq } from "../../lib/textnook/tasks.ts";
import { useTask } from "../_components/textnook/useTask.ts";
import { useWorkText } from "../_components/textnook/useWorkText.ts";
import { Check, Panel, TextField } from "../_components/textnook/controls.tsx";
import { Workspace } from "../_components/textnook/Workspace.tsx";

const SAMPLE =
  "Contact sam@example.com or visit https://example.com/pricing?plan=pro for details.\nCall 0300-1234567 or +92 321 7654321.\nThe cat sat on the Cat mat [1] at 12:30.";

const TIMEOUT_MS = 2000;
const HIGHLIGHT_LIMIT = 200_000;
const TABLE_ROWS = 200;
const FLAG_LABELS: { flag: string; label: string; hint: string }[] = [
  { flag: "g", label: "g", hint: "All matches" },
  { flag: "i", label: "i", hint: "Ignore case" },
  { flag: "m", label: "m", hint: "^ and $ match at each line" },
  { flag: "s", label: "s", hint: ". matches line breaks" },
  { flag: "u", label: "u", hint: "Unicode mode" },
];

type Item = Rule & { id: string };
const newId = () => Math.random().toString(36).slice(2, 9);
const blank = (): Item => ({ id: newId(), pattern: "", flags: "g", replacement: "", mode: "plain", enabled: true });
const withIds = (rules: Rule[]): Item[] => rules.map((r) => ({ ...r, enabled: r.enabled !== false, id: newId() }));
const isItem = (v: unknown): v is Item => typeof v === "object" && v !== null && typeof (v as Item).id === "string" && typeof (v as Item).pattern === "string" && typeof (v as Item).flags === "string" && typeof (v as Item).replacement === "string";
const toRule = ({ id: _id, ...rule }: Item): Rule => {
  void _id;
  return rule;
};

const runRecipeLocal = (r: Extract<TaskReq, { task: "recipe" }>) => applyRecipe(r.text, r.rules);
const runRegexLocal = (r: Extract<TaskReq, { task: "regex" }>) =>
  applyRule(r.text, { ...r.rule, replacement: unescapeReplacement(r.rule.replacement) });

export function Tool() {
  const work = useWorkText();
  const [rules, setRules] = useLocalState<Item[]>("tidytext.rules", [blank()]);
  const [recipes, setRecipes] = useLocalState<Recipe[]>("tidytext.recipes", []);
  const [recipeName, setRecipeName] = useState("");
  const [focus, setFocus] = useState(0);
  const [message, setMessage] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const stored = useMemo(() => (Array.isArray(rules) ? rules.filter(isItem) : []), [rules]);
  const safeRules = useMemo(() => (stored.length ? stored : [blank()]), [stored]);
  const focusIdx = Math.min(focus, safeRules.length - 1);
  const plain = useMemo(() => safeRules.map(toRule), [safeRules]);
  const needsWorker = plain.some((r) => r.enabled !== false && r.mode === "regex" && r.pattern !== "");

  const recipeReq = useMemo<Extract<TaskReq, { task: "recipe" }>>(() => ({ task: "recipe", text: work.text, rules: plain }), [work.text, plain]);
  const recipe = useTask<"recipe">(recipeReq, { alwaysWorker: needsWorker, timeoutMs: TIMEOUT_MS, runLocal: runRecipeLocal });

  const focused = plain[focusIdx];
  const matchReq = useMemo<Extract<TaskReq, { task: "regex" }>>(() => ({ task: "regex", text: work.text, rule: { ...focused, extractOnly: false } }), [work.text, focused]);
  const matches = useTask<"regex">(matchReq, { alwaysWorker: focused.mode === "regex" && focused.pattern !== "", timeoutMs: TIMEOUT_MS, runLocal: runRegexLocal });

  const update = (id: string, patch: Partial<Item>) => setRules(safeRules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= safeRules.length) return;
    const next = [...safeRules];
    [next[i], next[j]] = [next[j], next[i]];
    setRules(next);
    setFocus(j);
  };
  const remove = (i: number) => {
    setRules(safeRules.length > 1 ? safeRules.filter((_, k) => k !== i) : [blank()]);
    setFocus(0);
  };
  const setFlag = (r: Item, flag: string, on: boolean) => {
    const set = new Set(r.flags.split(""));
    if (on) set.add(flag);
    else set.delete(flag);
    update(r.id, { flags: "gimsu".split("").filter((f) => set.has(f)).join("") });
  };

  const saveRecipe = () => {
    const name = recipeName.trim();
    if (!name) {
      setMessage("Type a name for the recipe first.");
      return;
    }
    const entry: Recipe = { name: name.slice(0, 80), rules: plain.filter((r) => r.pattern !== "") };
    if (!entry.rules.length) {
      setMessage("Add at least one rule with something to find.");
      return;
    }
    setRecipes([...recipes.filter((r) => r.name !== entry.name), entry]);
    setMessage(`Saved recipe "${entry.name}" in this browser.`);
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const list = parseRecipes(await file.text());
      setRecipes([...recipes.filter((r) => !list.some((n) => n.name === r.name)), ...list]);
      setMessage(`Imported ${list.length} recipe${list.length === 1 ? "" : "s"}.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not read this file.");
    }
  };

  const matchRes = matches.result;
  const tooBig = work.text.length > HIGHLIGHT_LIMIT;
  const pieces = useMemo(() => (matchRes?.ok && !tooBig ? splitMatches(work.text, matchRes.matches) : null), [matchRes, work.text, tooBig]);
  const exportCsv = () => {
    if (!matchRes?.ok) return;
    const width = Math.max(0, ...matchRes.matches.map((m) => m.groups.length));
    const head = ["#", "Line", "Column", "Match", ...Array.from({ length: width }, (_, i) => `Group ${i + 1}`)];
    const rows = matchRes.matches.map((m, i) => [i + 1, m.line, m.column, m.text, ...Array.from({ length: width }, (_, k) => m.groups[k] ?? "")]);
    downloadText(toCsv([head, ...rows]), "matches.csv", "text/csv");
  };

  const errors = recipe.timedOut || matches.timedOut ? "Pattern took too long (over 2 seconds), so it was stopped. Simplify the pattern or avoid nested repeats like (a+)+." : recipe.error;
  const steps = recipe.result?.steps ?? [];

  return (
    <div className="tt-stack">
      <Workspace
        tool="replaced-text"
        work={work}
        output={recipe.result?.output ?? null}
        busy={recipe.busy}
        error={errors}
        onCancel={recipe.cancel}
        sample={SAMPLE}
        optionsTitle="Find and replace rules"
        options={
          <>
            <div className="tt-grid">
              <Select
                label="Start from a preset"
                value=""
                options={[{ value: "", label: "Choose a preset..." }, ...PRESETS.map((p) => ({ value: p.id, label: p.label }))]}
                onChange={(id) => {
                  const p = PRESETS.find((x) => x.id === id);
                  if (p) {
                    setRules(withIds(p.rules));
                    setFocus(0);
                    setMessage(p.note);
                  }
                }}
                hint="Presets fill in the rules below, and you can edit them."
              />
            </div>
            {safeRules.map((r, i) => {
              const step = steps[i];
              const isRegex = r.mode === "regex";
              return (
                <div key={r.id} className={r.enabled === false ? "tt-rule is-off" : "tt-rule"}>
                  <div className="tt-head">
                    <strong>Rule {i + 1}</strong>
                    <div className="tt-actions">
                      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" aria-label={`Move rule ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                        Up
                      </button>
                      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" aria-label={`Move rule ${i + 1} down`} disabled={i === safeRules.length - 1} onClick={() => move(i, 1)}>
                        Down
                      </button>
                      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" aria-label={`Remove rule ${i + 1}`} onClick={() => remove(i)}>
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="tt-grid">
                    <Select
                      label="Mode"
                      value={r.mode}
                      options={[
                        { value: "plain", label: "Plain text" },
                        { value: "regex", label: "Regular expression" },
                      ]}
                      onChange={(v) => update(r.id, { mode: v === "regex" ? "regex" : "plain" })}
                    />
                    <TextField label="Find" value={r.pattern} mono onChange={(v) => update(r.id, { pattern: v })} />
                    <TextField
                      label="Replace with"
                      value={r.replacement}
                      mono
                      onChange={(v) => update(r.id, { replacement: v })}
                      hint={isRegex ? "$1, $<name> and $& work; \\n is a line break, \\t a tab." : "\\n is a line break, \\t a tab."}
                    />
                  </div>
                  <div className="tt-grid">
                    {isRegex ? (
                      <fieldset className="tt-fieldset">
                        <legend>Flags</legend>
                        <div className="tt-cases">
                          {FLAG_LABELS.map((f) => (
                            <label key={f.flag} className="tt-check" title={f.hint}>
                              <input type="checkbox" checked={r.flags.includes(f.flag)} onChange={(e) => setFlag(r, f.flag, e.target.checked)} />
                              <span>
                                {f.label} <small>{f.hint}</small>
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ) : (
                      <>
                        <Check label="Match case" checked={!r.flags.includes("i")} onChange={(v) => setFlag(r, "i", !v)} />
                        <Check label="Whole word only" checked={r.wholeWord === true} onChange={(v) => update(r.id, { wholeWord: v })} />
                        <Check label="Replace first match only" checked={!r.flags.includes("g")} onChange={(v) => setFlag(r, "g", !v)} />
                      </>
                    )}
                    <Check label="Keep the case of each match" hint="Replacing cat with dog turns Cat into Dog." checked={r.preserveCase === true} onChange={(v) => update(r.id, { preserveCase: v })} />
                    <Check label="Extract only" hint="Output just the matches, one per line." checked={r.extractOnly === true} onChange={(v) => update(r.id, { extractOnly: v })} />
                    <Check label="Rule is on" checked={r.enabled !== false} onChange={(v) => update(r.id, { enabled: v })} />
                  </div>
                  {step?.error && (
                    <p className="tt-error" role="alert">
                      {step.error}
                    </p>
                  )}
                  {step && !step.error && r.pattern && r.enabled !== false && (
                    <p className="tt-meta" aria-live="polite">
                      {step.count.toLocaleString("en-US")} match{step.count === 1 ? "" : "es"} in this step.
                    </p>
                  )}
                </div>
              );
            })}
            <div className="tt-actions">
              <button
                type="button"
                className="tk-btn tk-btn-sm"
                onClick={() => {
                  setRules([...safeRules, blank()]);
                  setFocus(safeRules.length);
                }}
              >
                Add a rule
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setRules([blank()])}>
                Reset rules
              </button>
            </div>
            <p className="tt-meta">Rules run in order, and each rule works on the result of the one before. Rules and recipes stay in this browser.</p>
            <fieldset className="tt-fieldset">
              <legend>Recipes</legend>
              <div className="tt-grid">
                <TextField label="Recipe name" value={recipeName} onChange={setRecipeName} placeholder="Clean pasted web text" />
                <div className="tt-actions">
                  <button type="button" className="tk-btn tk-btn-sm" onClick={saveRecipe}>
                    Save recipe
                  </button>
                  <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" disabled={!recipes.length} onClick={() => downloadText(JSON.stringify(recipes, null, 2), "recipes.json", "application/json")}>
                    Export
                  </button>
                  <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => importRef.current?.click()}>
                    Import
                  </button>
                  <input
                    ref={importRef}
                    type="file"
                    accept="application/json,.json"
                    className="tk-sr-only"
                    tabIndex={-1}
                    aria-label="Import recipes from a JSON file"
                    onChange={(e) => {
                      void importFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>
              {recipes.length > 0 && (
                <ul className="tt-recipes">
                  {recipes.map((r) => (
                    <li key={r.name}>
                      <span>
                        {r.name} <small className="tt-meta">({r.rules.length} rule{r.rules.length === 1 ? "" : "s"})</small>
                      </span>
                      <span className="tt-actions">
                        <button
                          type="button"
                          className="tk-btn tk-btn-ghost tk-btn-sm"
                          onClick={() => {
                            setRules(withIds(r.rules));
                            setFocus(0);
                            setMessage(`Loaded recipe "${r.name}".`);
                          }}
                        >
                          Load
                        </button>
                        <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" aria-label={`Delete recipe ${r.name}`} onClick={() => setRecipes(recipes.filter((x) => x.name !== r.name))}>
                          Delete
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {message && (
                <p className="tt-note" role="status">
                  {message}
                </p>
              )}
            </fieldset>
          </>
        }
      />

      <Panel
        title="Matches in your text"
        actions={
          <>
            {safeRules.length > 1 && (
              <Select
                label="Show matches of"
                value={String(focusIdx)}
                options={safeRules.map((_, i) => ({ value: String(i), label: `Rule ${i + 1}` }))}
                onChange={(v) => setFocus(Number(v))}
              />
            )}
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" disabled={!matchRes?.ok || !matchRes.matches.length} onClick={exportCsv}>
              Export matches CSV
            </button>
          </>
        }
      >
        {matchRes && !matchRes.ok && (
          <p className="tt-error" role="alert">
            Rule {focusIdx + 1}: {matchRes.error}
          </p>
        )}
        {matchRes?.ok && (
          <p className="tt-meta" aria-live="polite">
            <strong className="tt-diff">{matchRes.total.toLocaleString("en-US")}</strong> match{matchRes.total === 1 ? "" : "es"} for rule {focusIdx + 1}
            {matchRes.truncated && ` (the first ${matchRes.matches.length.toLocaleString("en-US")} are listed)`}.
          </p>
        )}
        {tooBig && <p className="tt-note">Highlighting is turned off for texts over 200,000 characters. The count, table and result are still exact.</p>}
        {pieces && work.text && (
          <pre className="tt-pre" tabIndex={0} aria-label="Your text with matches highlighted">
            {pieces.map((p, i) => (p.hit ? <mark key={i} className="tt-hit">{p.text}</mark> : p.text))}
          </pre>
        )}
        {matchRes?.ok && matchRes.matches.length > 0 && (
          <div className="tk-table-wrap">
            <table className="tk-table tt-table">
              <caption className="tk-sr-only">First {TABLE_ROWS} matches</caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Line</th>
                  <th scope="col">Column</th>
                  <th scope="col">Match</th>
                  <th scope="col">Groups</th>
                </tr>
              </thead>
              <tbody>
                {matchRes.matches.slice(0, TABLE_ROWS).map((m, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{m.line}</td>
                    <td>{m.column}</td>
                    <td className="tt-mono">{m.text === "" ? "(empty)" : m.text}</td>
                    <td className="tt-mono">{m.groups.map((g) => g ?? "-").join(" | ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
