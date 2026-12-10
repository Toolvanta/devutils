"use client";

import { useState, type CSSProperties, type TextareaHTMLAttributes } from "react";

// The shared UI has no textarea style; this matches .tk-field-control.
const areaStyle: CSSProperties = {
  width: "100%",
  minHeight: 140,
  padding: "10px 14px",
  border: "2px solid var(--tk-border)",
  borderRadius: "var(--tk-radius-sm)",
  background: "var(--tk-surface)",
  color: "var(--tk-text)",
  font: "14px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace",
  resize: "vertical",
  boxSizing: "border-box",
};

export function Area({ label, style, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className="tk-field" style={{ margin: "16px 0" }}>
      <span className="tk-field-label">{label}</span>
      <textarea spellCheck={false} style={{ ...areaStyle, ...style }} {...rest} />
    </label>
  );
}

export const mono: CSSProperties = { fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace", overflowWrap: "anywhere" };

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="tk-btn tk-btn-ghost tk-btn-sm"
      disabled={!text}
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            setTimeout(() => setDone(false), 1200);
          },
          () => {},
        )
      }
    >
      {done ? "Copied" : label}
    </button>
  );
}
