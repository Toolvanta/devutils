"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { downloadText } from "#shared/core";
import { useLocalState } from "#shared/ui";

/**
 * Tool options saved in localStorage under devutils:<slug> (never secrets). Stored values are merged over the
 * defaults so new options get their default after an update. reset() keeps the old value for one Undo.
 */
export function useSaved<T extends object>(slug: string, defaults: T) {
  const [stored, setStored] = useLocalState<Partial<T>>(`devutils:${slug}`, defaults);
  const s = { ...defaults, ...stored } as T;
  const undoRef = useRef<T | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const patch = useCallback((p: Partial<T>) => setStored((prev) => ({ ...defaults, ...prev, ...p })), [setStored, defaults]);
  const reset = useCallback(() => {
    undoRef.current = s;
    setStored(defaults);
    setCanUndo(true);
  }, [s, setStored, defaults]);
  const undo = useCallback(() => {
    if (undoRef.current) setStored(undoRef.current);
    undoRef.current = null;
    setCanUndo(false);
  }, [setStored]);
  useEffect(() => {
    if (!canUndo) return;
    const t = setTimeout(() => setCanUndo(false), 10000);
    return () => clearTimeout(t);
  }, [canUndo]);
  return { s, patch, reset, undo, canUndo };
}

/** Reset button plus the one-step Undo toast for tools that are not text tools. */
export function ResetBar({ onReset, onUndo, canUndo, label = "Reset", children }: { onReset: () => void; onUndo: () => void; canUndo: boolean; label?: string; children?: ReactNode }) {
  return (
    <div className="du-resetbar">
      {children}
      <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={onReset}>
        {label}
      </button>
      {canUndo && (
        <span className="du-toast" role="status">
          Reset done.{" "}
          <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={onUndo}>
            Undo
          </button>
        </span>
      )}
    </div>
  );
}

/** A number that ticks up to its value over 300 ms (instantly with reduced motion). */
export function Count({ n, locale = "en-US" }: { n: number; locale?: string }) {
  const [shown, setShown] = useState(n);
  const from = useRef(n);
  useEffect(() => {
    const start = from.current;
    from.current = n;
    if (start === n || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(n);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 300);
      setShown(Math.round(start + (n - start) * (1 - (1 - k) * (1 - k))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return <span className="du-count">{shown.toLocaleString(locale)}</span>;
}

/** The yellow success summary line, announced politely. */
export function Summary({ children }: { children: ReactNode }) {
  return (
    <p className="du-summary" role="status" aria-live="polite">
      {children}
    </p>
  );
}

/** Shown while an on-demand library chunk downloads. */
export function LibLoading({ what, kb }: { what: string; kb: number }) {
  return (
    <p className="tk-muted" role="status">
      Loading the {what} (about {kb} KB). This happens once; later runs are instant.
    </p>
  );
}

export function DownloadButton({ text, name, type = "text/plain", label }: { text: string; name: string; type?: string; label?: string }) {
  return (
    <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" disabled={!text} onClick={() => downloadText(text, name, type)}>
      {label ?? `Download ${name.slice(name.lastIndexOf("."))}`}
    </button>
  );
}

/** Ctrl/Cmd+Enter runs, Ctrl/Cmd+Shift+C copies the main result (README section 4 keyboard rules). */
export function useRunCopyKeys(run: (() => void) | null, copyText: string) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key === "Enter" && run) {
        e.preventDefault();
        run();
      } else if (e.shiftKey && e.key.toLowerCase() === "c" && copyText) {
        e.preventDefault();
        void navigator.clipboard?.writeText(copyText);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [run, copyText]);
}

export function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="du-seg">
      <legend className="tk-field-label">{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value} className={o.value === value ? "is-on" : undefined}>
            <input type="radio" checked={o.value === value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
