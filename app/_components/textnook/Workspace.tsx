"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { downloadText } from "#shared/core";
import { CopyButton } from "#shared/ui";
import type { WorkText } from "./useWorkText.ts";
import { charCount, diffSummary, lineCount } from "../../../lib/textnook/stats.ts";
import { Panel } from "./controls.tsx";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export type WorkspaceProps = {
  /** Used for the download name, e.g. "case-converter". */
  tool: string;
  work: WorkText;
  /** Plain text of the result (copy, download, "use output as input"). Null while it is not available. */
  output: string | null;
  busy?: boolean;
  error?: string | null;
  onCancel?: () => void;
  /** Options panel content, shown between input and output. */
  options?: ReactNode;
  optionsTitle?: string;
  /** Replaces the default read-only text box (highlighting, tables...). */
  outputView?: ReactNode;
  outputTitle?: string;
  /** Shown above the panes (notes, warnings). */
  notice?: ReactNode;
  placeholder?: string;
  sample?: string;
  /** Extra buttons next to the output actions. */
  outputActions?: ReactNode;
  /** Extra content below the input box (second list, hints). */
  inputExtra?: ReactNode;
  hideDiff?: boolean;
};

/** The shared input, options and live output layout used by all five tools. */
export function Workspace(p: WorkspaceProps) {
  const { work, output } = p;
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  const inChars = useMemo(() => charCount(work.text), [work.text]);
  const inLines = useMemo(() => lineCount(work.text), [work.text]);
  const outChars = useMemo(() => (output === null ? 0 : charCount(output)), [output]);
  const outLines = useMemo(() => (output === null ? 0 : lineCount(output)), [output]);
  const diff = useMemo(() => (output === null || p.hideDiff ? "" : diffSummary(work.text, output)), [work.text, output, p.hideDiff]);

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      work.commit(t);
      setMessage("");
    } catch {
      setMessage("Your browser blocked clipboard access. Press Ctrl+V (or Cmd+V) inside the text box instead.");
    }
  };

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setMessage(`${file.name} is larger than 50 MB. Open a smaller file.`);
      return;
    }
    try {
      work.commit(await file.text());
      setMessage(`Opened ${file.name}. The file stays on your device.`);
    } catch {
      setMessage(`Could not read ${file.name} as text.`);
    }
  };

  return (
    <div className="tt-stack">
      {p.notice}
      <Panel
        title="Your text"
        actions={
          <>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => void paste()}>
              Paste
            </button>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => fileRef.current?.click()}>
              Open file
            </button>
            {p.sample !== undefined && (
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => work.commit(p.sample ?? "")}>
                Sample
              </button>
            )}
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={work.undo} disabled={!work.canUndo}>
              Undo
            </button>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => work.commit("")} disabled={work.text === ""}>
              Clear
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="text/*,.txt,.md,.csv,.tsv,.json,.log,.html,.xml"
              className="tk-sr-only"
              tabIndex={-1}
              aria-label="Open a text file"
              onChange={(e) => {
                void openFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </>
        }
      >
        <textarea
          className="tt-text"
          aria-label="Your text"
          value={work.text}
          placeholder={p.placeholder ?? "Paste or type your text here"}
          spellCheck={false}
          onChange={(e) => work.setText(e.target.value)}
        />
        <p className="tt-meta" aria-live="polite">
          {inChars.toLocaleString("en-US")} characters, {inLines.toLocaleString("en-US")} lines. Your text stays in this browser.
        </p>
        {message && (
          <p className="tt-note" role="status">
            {message}
          </p>
        )}
        {p.inputExtra}
      </Panel>

      {p.options && <Panel title={p.optionsTitle ?? "Options"}>{p.options}</Panel>}

      <Panel
        title={p.outputTitle ?? "Result"}
        actions={
          <>
            <button
              type="button"
              className="tk-btn tk-btn-ghost tk-btn-sm"
              disabled={output === null || output === work.text}
              onClick={() => output !== null && work.commit(output)}
            >
              Use output as input
            </button>
            <CopyButton text={output ?? ""} />
            <button
              type="button"
              className="tk-btn tk-btn-ghost tk-btn-sm"
              disabled={!output}
              onClick={() => output && downloadText(output, `${p.tool}.txt`)}
            >
              Download .txt
            </button>
            {p.outputActions}
          </>
        }
      >
        {p.busy && (
          <p className="tt-note" role="status">
            Working. Large texts and slow patterns can take a moment.{" "}
            {p.onCancel && (
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={p.onCancel}>
                Cancel
              </button>
            )}
          </p>
        )}
        {p.error && (
          <p className="tt-error" role="alert">
            {p.error}
          </p>
        )}
        {p.outputView ?? (
          <textarea className="tt-text" aria-label="Result" readOnly value={output ?? ""} placeholder="The result appears here as you type." />
        )}
        <p className="tt-meta" aria-live="polite">
          {output !== null && (
            <>
              {outChars.toLocaleString("en-US")} characters, {outLines.toLocaleString("en-US")} lines
              {diff && (
                <>
                  {" "}
                  · <span className="tt-diff">{diff}</span>
                </>
              )}
            </>
          )}
        </p>
      </Panel>
    </div>
  );
}
