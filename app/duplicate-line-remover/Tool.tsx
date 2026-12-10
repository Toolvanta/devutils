"use client";

import { useMemo, useState } from "react";
import { Select, Tabs, useLocalState, useUrlState } from "#shared/ui";
import type { SetOp, SortMode } from "../../lib/textnook/lines.ts";
import { flagValue, parseChoice, parseFlag, parseInt2 } from "../../lib/textnook/params.ts";
import { runLines, type LineOp } from "../../lib/textnook/lines-runner.ts";
import type { TaskReq } from "../../lib/textnook/tasks.ts";
import { useTask } from "../_components/textnook/useTask.ts";
import { useWorkText } from "../_components/textnook/useWorkText.ts";
import { Check, NumberField, TextField } from "../_components/textnook/controls.tsx";
import { Workspace } from "../_components/textnook/Workspace.tsx";

const SAMPLE = "banana\nApple\nfile10.txt\nfile2.txt\ncherry\napple\nbanana\nfile1.txt\nDate\ncherry\nbanana";

const OPS = ["sort", "column", "unique", "shuffle", "number", "filter", "affix", "quote", "split", "sets"] as const;
type Op = (typeof OPS)[number];
const OP_LABELS: Record<Op, string> = {
  sort: "Sort",
  column: "Sort by column",
  unique: "Remove duplicates",
  shuffle: "Shuffle & sample",
  number: "Number lines",
  filter: "Filter lines",
  affix: "Prefix, suffix & trim",
  quote: "Quote & join",
  split: "Split into lines",
  sets: "Compare two lists",
};

const SORT_MODES: { value: SortMode; label: string }[] = [
  { value: "az", label: "A to Z" },
  { value: "za", label: "Z to A" },
  { value: "natural", label: "Natural (file2 before file10)" },
  { value: "naturalDesc", label: "Natural, descending" },
  { value: "length", label: "Shortest first" },
  { value: "lengthDesc", label: "Longest first" },
  { value: "reverse", label: "Reverse the order" },
];
const SET_OPS: { value: SetOp; label: string }[] = [
  { value: "intersection", label: "In both lists (A ∩ B)" },
  { value: "aMinusB", label: "Only in A (A − B)" },
  { value: "bMinusA", label: "Only in B (B − A)" },
  { value: "union", label: "All lines of A and B (A ∪ B)" },
  { value: "symmetric", label: "In one list but not both" },
];
const LOCALES = [
  { value: "", label: "Browser default" },
  { value: "ur", label: "Urdu (ur)" },
  { value: "ar", label: "Arabic (ar)" },
  { value: "tr", label: "Turkish (tr)" },
  { value: "de", label: "German (de)" },
  { value: "sv", label: "Swedish (sv)" },
  { value: "es", label: "Spanish (es)" },
  { value: "fr", label: "French (fr)" },
];

const DEFAULTS = {
  op: "sort",
  sm: "az",
  cs: "0",
  loc: "",
  col: "2",
  dl: ",",
  numc: "0",
  desc: "0",
  keep: "first",
  ucs: "1",
  utrim: "0",
  uempty: "0",
  dups: "0",
  samp: "0",
  n: "10",
  start: "1",
  sep: ". ",
  pad: "space",
  needle: "",
  fkeep: "1",
  fcs: "0",
  pre: "",
  suf: "",
  first: "0",
  last: "0",
  qt: "'",
  qsep: ", ",
  sdel: ",",
  sop: "intersection",
  scs: "1",
};
type Q = typeof DEFAULTS;

function buildOp(q: Q, op: Op, nonce: number): LineOp {
  const locale = q.loc;
  switch (op) {
    case "sort":
      return { op: "sort", mode: parseChoice(q.sm, SORT_MODES.map((m) => m.value), "az"), caseSensitive: parseFlag(q.cs), locale };
    case "column":
      return { op: "column", column: parseInt2(q.col, 2, 1, 999), delimiter: q.dl, numeric: parseFlag(q.numc), descending: parseFlag(q.desc), locale };
    case "unique":
      return { op: "unique", showDuplicates: parseFlag(q.dups), caseSensitive: parseFlag(q.ucs), keep: q.keep === "last" ? "last" : "first", trim: parseFlag(q.utrim), ignoreEmpty: parseFlag(q.uempty) };
    case "shuffle":
      return parseFlag(q.samp) ? { op: "sample", count: parseInt2(q.n, 10, 0, 1_000_000), nonce } : { op: "shuffle", nonce };
    case "number":
      return { op: "number", start: parseInt2(q.start, 1, -1_000_000_000, 1_000_000_000), separator: q.sep, pad: parseChoice(q.pad, ["none", "space", "zero"] as const, "space") };
    case "filter":
      return { op: "filter", needle: q.needle, keep: parseFlag(q.fkeep), caseSensitive: parseFlag(q.fcs) };
    case "affix":
      return parseInt2(q.first, 0, 0, 100000) > 0 || parseInt2(q.last, 0, 0, 100000) > 0
        ? { op: "trim", first: parseInt2(q.first, 0, 0, 100000), last: parseInt2(q.last, 0, 0, 100000) }
        : { op: "affix", prefix: q.pre, suffix: q.suf };
    case "quote":
      return { op: "quoteJoin", quote: parseChoice(q.qt, ["'", '"', ""] as const, "'"), separator: q.qsep };
    case "split":
      return { op: "split", delimiter: q.sdel };
    case "sets":
      return { op: "sets", setOp: parseChoice(q.sop, SET_OPS.map((s) => s.value), "intersection"), caseSensitive: parseFlag(q.scs) };
  }
}

const runLinesLocal = (r: Extract<TaskReq, { task: "lines" }>) => runLines(r.text, r.text2, r.params);

export function Tool() {
  const work = useWorkText();
  const [q, setQ] = useUrlState(DEFAULTS);
  const [list2, setList2] = useLocalState("tidytext.list2", "");
  const [nonce, setNonce] = useState(0);
  const op = parseChoice<Op>(q.op, OPS, "sort");

  const req = useMemo<Extract<TaskReq, { task: "lines" }>>(
    () => ({ task: "lines", text: work.text, text2: op === "sets" ? list2 : "", params: buildOp(q, op, nonce) }),
    [work.text, list2, op, nonce, q],
  );
  const task = useTask<"lines">(req, { runLocal: runLinesLocal });
  const res = task.result;

  const panel = (id: Op) => {
    switch (id) {
      case "sort":
        return (
          <div className="tt-grid">
            <Select label="Sort order" value={q.sm} options={SORT_MODES} onChange={(v) => setQ({ sm: v })} />
            <Select label="Language (collation)" value={q.loc} options={LOCALES} onChange={(v) => setQ({ loc: v })} hint="Urdu uses its own alphabetical order." />
            <Check label="Case-sensitive" hint="Off: apple and Apple sort together." checked={parseFlag(q.cs)} onChange={(v) => setQ({ cs: flagValue(v) })} />
          </div>
        );
      case "column":
        return (
          <div className="tt-grid">
            <NumberField label="Column number (1 = first)" min={1} value={parseInt2(q.col, 2, 1, 999)} onChange={(n) => setQ({ col: String(parseInt2(String(n), 2, 1, 999)) })} />
            <TextField label="Delimiter" value={q.dl} mono onChange={(v) => setQ({ dl: v })} hint={'A comma, semicolon, | or \\t for a tab. Quoted "fields, like this" are respected.'} />
            <Select label="Language (collation)" value={q.loc} options={LOCALES} onChange={(v) => setQ({ loc: v })} />
            <Check label="Numeric sort" hint="Sorts by number value; lines with no number go last." checked={parseFlag(q.numc)} onChange={(v) => setQ({ numc: flagValue(v) })} />
            <Check label="Descending" checked={parseFlag(q.desc)} onChange={(v) => setQ({ desc: flagValue(v) })} />
          </div>
        );
      case "unique":
        return (
          <div className="tt-grid">
            <Select
              label="Keep"
              value={q.keep}
              options={[
                { value: "first", label: "First copy" },
                { value: "last", label: "Last copy" },
              ]}
              onChange={(v) => setQ({ keep: v })}
            />
            <Check label="Case-sensitive" checked={parseFlag(q.ucs)} onChange={(v) => setQ({ ucs: flagValue(v) })} />
            <Check label="Ignore spaces around lines when comparing" checked={parseFlag(q.utrim)} onChange={(v) => setQ({ utrim: flagValue(v) })} />
            <Check label="Drop empty lines first" checked={parseFlag(q.uempty)} onChange={(v) => setQ({ uempty: flagValue(v) })} />
            <Check label="Show only duplicates, with counts" hint="Output is: line, tab, then ×count." checked={parseFlag(q.dups)} onChange={(v) => setQ({ dups: flagValue(v) })} />
          </div>
        );
      case "shuffle":
        return (
          <div className="tt-grid">
            <Check label="Pick a random sample instead" checked={parseFlag(q.samp)} onChange={(v) => setQ({ samp: flagValue(v) })} />
            {parseFlag(q.samp) && <NumberField label="Number of lines" min={0} value={parseInt2(q.n, 10, 0, 1_000_000)} onChange={(n) => setQ({ n: String(parseInt2(String(n), 10, 0, 1_000_000)) })} />}
            <div>
              <button type="button" className="tk-btn tk-btn-sm" onClick={() => setNonce((n) => n + 1)}>
                Shuffle again
              </button>
              <p className="tt-meta">Uses your browser&apos;s secure random numbers.</p>
            </div>
          </div>
        );
      case "number":
        return (
          <div className="tt-grid">
            <NumberField label="Start at" value={parseInt2(q.start, 1, -1_000_000_000, 1_000_000_000)} onChange={(n) => setQ({ start: String(Math.trunc(n)) })} />
            <TextField label="Separator" value={q.sep} mono onChange={(v) => setQ({ sep: v })} hint="Put a number, then this text, then the line." />
            <Select
              label="Align numbers"
              value={q.pad}
              options={[
                { value: "space", label: "Pad with spaces" },
                { value: "zero", label: "Pad with zeros (001)" },
                { value: "none", label: "No padding" },
              ]}
              onChange={(v) => setQ({ pad: v })}
            />
          </div>
        );
      case "filter":
        return (
          <div className="tt-grid">
            <TextField label="Text to look for" value={q.needle} onChange={(v) => setQ({ needle: v })} />
            <Select
              label="Action"
              value={q.fkeep}
              options={[
                { value: "1", label: "Keep only lines containing it" },
                { value: "0", label: "Remove lines containing it" },
              ]}
              onChange={(v) => setQ({ fkeep: v })}
            />
            <Check label="Case-sensitive" checked={parseFlag(q.fcs)} onChange={(v) => setQ({ fcs: flagValue(v) })} />
          </div>
        );
      case "affix":
        return (
          <div className="tt-grid">
            <TextField label="Add at the start of each line" value={q.pre} mono onChange={(v) => setQ({ pre: v })} />
            <TextField label="Add at the end of each line" value={q.suf} mono onChange={(v) => setQ({ suf: v })} />
            <NumberField label="Or remove first N characters" min={0} value={parseInt2(q.first, 0, 0, 100000)} onChange={(n) => setQ({ first: String(parseInt2(String(n), 0, 0, 100000)) })} />
            <NumberField
              label="Or remove last N characters"
              min={0}
              value={parseInt2(q.last, 0, 0, 100000)}
              onChange={(n) => setQ({ last: String(parseInt2(String(n), 0, 0, 100000)) })}
              hint="If either number is above 0, characters are removed and prefix and suffix are ignored."
            />
          </div>
        );
      case "quote":
        return (
          <div className="tt-grid">
            <Select
              label="Wrap each line in"
              value={q.qt}
              options={[
                { value: "'", label: "Single quotes ('a')" },
                { value: '"', label: 'Double quotes ("a")' },
                { value: "", label: "Nothing" },
              ]}
              onChange={(v) => setQ({ qt: v })}
            />
            <TextField label="Join with" value={q.qsep} mono onChange={(v) => setQ({ qsep: v })} hint="For an SQL IN list: 'a', 'b', 'c'. Empty lines are skipped." />
          </div>
        );
      case "split":
        return <TextField label="Split the text at" value={q.sdel} mono onChange={(v) => setQ({ sdel: v })} hint="Each piece becomes a line. \n and \t mean a line break and a tab." />;
      case "sets":
        return (
          <div className="tt-grid">
            <Select label="Show" value={q.sop} options={SET_OPS} onChange={(v) => setQ({ sop: v })} />
            <Check label="Case-sensitive" checked={parseFlag(q.scs)} onChange={(v) => setQ({ scs: flagValue(v) })} />
            <label className="tk-field">
              <span className="tk-field-label">List B (the text box above is list A)</span>
              <textarea className="tt-text" aria-label="List B" value={list2} onChange={(e) => setList2(e.target.value)} placeholder="Paste the second list here" spellCheck={false} />
            </label>
          </div>
        );
    }
  };

  return (
    <Workspace
      tool="lines"
      work={work}
      output={res?.output ?? null}
      busy={task.busy}
      error={task.error}
      onCancel={task.cancel}
      sample={SAMPLE}
      outputTitle={res ? `Result: ${res.before.toLocaleString("en-US")} → ${res.after.toLocaleString("en-US")} lines` : "Result"}
      options={
        <Tabs
          label="Line operations"
          value={op}
          onChange={(id) => setQ({ op: id })}
          items={OPS.map((id) => ({ id, label: OP_LABELS[id], content: id === op ? panel(id) : null }))}
        />
      }
    />
  );
}
