"use client";

import { useState } from "react";
import { useLocalState } from "#shared/ui";
import { parseOpaque } from "../../../lib/huedesk/contrast-check/color.ts";
import { focusCheck } from "../../../lib/huedesk/contrast-check/focus.ts";
import { formatRatio } from "../../../lib/huedesk/contrast-check/wcag.ts";
import { ColorField, PassBadge, cssColor } from "./kit.tsx";

type State = { focus: string; adjacent: string; unfocused: string };
const DEFAULTS: State = { focus: "#1d4ed8", adjacent: "#ffffff", unfocused: "#e5e7eb" };

export function FocusCheck() {
  const [s, setS] = useLocalState<State>("contrast-check:focus", DEFAULTS);
  const [size, setSize] = useState({ w: "120", h: "44", t: "2" });
  const patch = (p: Partial<State>) => setS({ ...s, ...p });
  const focus = parseOpaque(s.focus);
  const adjacent = parseOpaque(s.adjacent);
  const unfocused = parseOpaque(s.unfocused);
  const w = Number(size.w);
  const h = Number(size.h);
  const t = Number(size.t);
  const sizeOk = [w, h, t].every((n) => Number.isFinite(n)) && w > 0 && h > 0 && t >= 0;
  const r = focus && adjacent && unfocused && sizeOk ? focusCheck({ focus, adjacent, unfocused, width: w, height: h, thickness: t }) : null;

  const num = (k: "w" | "h" | "t", label: string) => (
    <label className="tk-field">
      <span className="tk-field-label">{label}</span>
      <input className="cc-input" type="number" inputMode="decimal" min={0} step="any" value={size[k]} onChange={(e) => setSize({ ...size, [k]: e.target.value })} />
    </label>
  );

  return (
    <div className="cc-stack">
      <p className="cc-hint">
        Checks a focus indicator against WCAG 2.2 criterion 2.4.13 Focus Appearance (Level AAA): at least 3:1 between focused and unfocused states, 3:1 against adjacent colours, and an area of at least a 2 CSS px thick perimeter around the component. The AA criterion 2.4.7 only requires focus to be visible.
      </p>
      <div className="cc-grid-3">
        <ColorField label="Focus indicator colour" value={s.focus} onChange={(v) => patch({ focus: v })} />
        <ColorField label="Adjacent colour (page background)" value={s.adjacent} onChange={(v) => patch({ adjacent: v })} />
        <ColorField label="Component colour when not focused" value={s.unfocused} onChange={(v) => patch({ unfocused: v })} />
      </div>
      <div className="cc-grid-3">
        {num("w", "Component width (px)")}
        {num("h", "Component height (px)")}
        {num("t", "Outline thickness (px)")}
      </div>
      {!sizeOk && (
        <p className="cc-err" role="alert">
          Width and height must be above 0, and thickness 0 or more.
        </p>
      )}
      <div className="cc-ui-mock" style={{ background: cssColor(s.adjacent, "#fff") }} aria-hidden="true">
        <div
          style={{
            width: Math.min(Math.max(w || 0, 20), 320),
            height: Math.min(Math.max(h || 0, 20), 120),
            background: cssColor(s.unfocused),
            outline: `${Math.min(Math.max(t || 0, 0), 8)}px solid ${cssColor(s.focus)}`,
            borderRadius: 6,
            margin: 8,
          }}
        />
      </div>
      <div role="status" aria-live="polite" className="cc-panel">
        {r ? (
          <div className="cc-table-wrap">
            <table className="cc-table">
              <caption className="tk-sr-only">Focus indicator checks</caption>
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">Value</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Indicator vs adjacent colour (3:1)</th>
                  <td>{formatRatio(r.vsAdjacent)}</td>
                  <td><PassBadge ok={r.vsAdjacentOk} /></td>
                </tr>
                <tr>
                  <th scope="row">Focused vs unfocused component (3:1)</th>
                  <td>{formatRatio(r.vsUnfocused)}</td>
                  <td><PassBadge ok={r.vsUnfocusedOk} /></td>
                </tr>
                <tr>
                  <th scope="row">Indicator area vs minimum (2px perimeter)</th>
                  <td>{r.area.toFixed(0)} px² of {r.minArea.toFixed(0)} px²</td>
                  <td><PassBadge ok={r.areaOk} /></td>
                </tr>
              </tbody>
            </table>
            <p>
              <PassBadge ok={r.allOk} passText="Meets 2.4.13 (as measured here)" failText="Does not meet 2.4.13" />
            </p>
          </div>
        ) : (
          <p className="cc-err">Enter valid colours and sizes.</p>
        )}
      </div>
    </div>
  );
}
