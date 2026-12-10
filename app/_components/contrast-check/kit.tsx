"use client";

import { useId, useSyncExternalStore, type CSSProperties } from "react";
import { compositeOver, parseColor, rgbaString, toHex } from "../../../lib/huedesk/contrast-check/color.ts";

interface EyeDropperLike {
  open(): Promise<{ sRGBHex: string }>;
}
type EyeDropperCtor = new () => EyeDropperLike;

const noopSubscribe = () => () => {};
const hasEyeDropper = () => typeof window !== "undefined" && "EyeDropper" in window;

/** Colour input: text (any CSS colour), native picker, optional screen eyedropper, inline validation. */
export function ColorField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  const id = useId();
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const parsed = parseColor(value);
  const invalid = value.trim() !== "" && !parsed;
  const eyedropper = useSyncExternalStore(noopSubscribe, hasEyeDropper, () => false);
  const picker = parsed ? toHex(compositeOver(parsed, { r: 255, g: 255, b: 255 })) : "#000000";

  const pick = async () => {
    try {
      const Ctor = (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper;
      const res = await new Ctor().open();
      onChange(res.sRGBHex);
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="cc-colour-field">
      <label htmlFor={id} className="tk-field-label">
        {label}
      </label>
      <div className="cc-colour-row">
        <input type="color" aria-label={`${label}: colour picker`} value={picker} onChange={(e) => onChange(e.target.value)} />
        <input
          id={id}
          className="cc-input"
          type="text"
          value={value}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-invalid={invalid}
          aria-describedby={[invalid ? errId : "", hint ? hintId : ""].filter(Boolean).join(" ") || undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        {eyedropper && (
          <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" onClick={pick}>
            Pick from screen
          </button>
        )}
      </div>
      {invalid && (
        <p id={errId} className="cc-err" role="alert">
          Not a colour I understand. Try #1a2b3c, rgb(26 43 60), hsl(210 40% 17%), oklch(30% 0.05 250) or a name like tomato.
        </p>
      )}
      {hint && (
        <p id={hintId} className="cc-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

export function PassBadge({ ok, passText = "Pass", failText = "Fail" }: { ok: boolean; passText?: string; failText?: string }) {
  return (
    <span className={ok ? "cc-badge is-pass" : "cc-badge is-fail"}>
      <span aria-hidden="true">{ok ? "✓" : "✕"}</span>
      {ok ? passText : failText}
    </span>
  );
}

export function Swatch({ color, large = false, label }: { color: string; large?: boolean; label?: string }) {
  const style: CSSProperties = { background: color };
  return <span className={large ? "cc-swatch cc-swatch-lg" : "cc-swatch"} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

export function cssColor(text: string, fallback = "transparent"): string {
  const c = parseColor(text);
  return c ? rgbaString(c) : fallback;
}
