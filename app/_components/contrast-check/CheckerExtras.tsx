"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyButton, Select } from "#shared/ui";
import { toHex, type RGB } from "../../../lib/huedesk/contrast-check/color.ts";
import { apcaFontTable, apcaLc, apcaLevel } from "../../../lib/huedesk/contrast-check/apca.ts";
import { CVD_TYPES, simulateRgb } from "../../../lib/huedesk/contrast-check/cvd.ts";
import { suggestFix, suggestFixBoth, type Target } from "../../../lib/huedesk/contrast-check/fix.ts";
import { contrastRatio, formatRatio, wcagResult } from "../../../lib/huedesk/contrast-check/wcag.ts";
import { PassBadge, Swatch } from "./kit.tsx";

export type Adjust = "fg" | "bg" | "both";

const TARGETS: { value: string; label: string; target: Target }[] = [
  { value: "aa-normal", label: "WCAG AA, normal text (4.5:1)", target: { kind: "ratio", min: 4.5 } },
  { value: "aaa-normal", label: "WCAG AAA, normal text (7:1)", target: { kind: "ratio", min: 7 } },
  { value: "aa-large", label: "WCAG AA, large text (3:1)", target: { kind: "ratio", min: 3 } },
  { value: "aaa-large", label: "WCAG AAA, large text (4.5:1)", target: { kind: "ratio", min: 4.5 } },
  { value: "ui", label: "UI components and graphics (3:1)", target: { kind: "ratio", min: 3 } },
  { value: "apca-60", label: "APCA Lc 60 (content text)", target: { kind: "apca", min: 60 } },
  { value: "apca-75", label: "APCA Lc 75 (body text)", target: { kind: "apca", min: 75 } },
];

const CVD_SHOWN = ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const;

/**
 * The heavier parts of the Checker tab (APCA table, colour-vision simulation, fix finder),
 * loaded after the page is interactive so the first-load bundle stays small.
 */
export default function CheckerExtras({
  fg,
  bg,
  adjust,
  target,
  onAdjust,
  onTarget,
  onApply,
}: {
  fg: RGB;
  bg: RGB;
  adjust: Adjust;
  target: string;
  onAdjust: (a: Adjust) => void;
  onTarget: (t: string) => void;
  onApply: (p: { fg?: string; bg?: string }, message: string) => void;
}) {
  const lc = apcaLc(fg, bg);
  const level = apcaLevel(lc);
  const tgt = TARGETS.find((t) => t.value === target) ?? TARGETS[0];
  const single = useMemo(() => (adjust === "both" ? null : suggestFix(fg, bg, adjust, tgt.target)), [fg, bg, adjust, tgt]);
  const both = useMemo(() => (adjust === "both" ? suggestFixBoth(fg, bg, tgt.target) : null), [fg, bg, adjust, tgt]);
  const [help, setHelp] = useState(false);

  const fixHex = adjust === "both" ? (both ? `${both.fg.hex} on ${both.bg.hex}` : "") : (single?.hex ?? "");
  const apply = () => {
    if (adjust === "both" && both) onApply({ fg: both.fg.hex, bg: both.bg.hex }, `Applied ${both.fg.hex} on ${both.bg.hex}.`);
    else if (single && adjust !== "both") onApply(adjust === "fg" ? { fg: single.hex } : { bg: single.hex }, `Applied ${single.hex} as the ${adjust === "fg" ? "foreground" : "background"}.`);
  };

  // Alt+C copies the suggested fix (Alt+S, swap, is handled by the Checker itself).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyC" && fixHex) {
        e.preventDefault();
        void navigator.clipboard?.writeText(fixHex);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [fixHex]);

  const fixRatio = adjust === "both" ? (both ? contrastRatio(both.fg.rgb, both.bg.rgb) : undefined) : single ? (adjust === "fg" ? contrastRatio(single.rgb, bg) : contrastRatio(fg, single.rgb)) : undefined;
  const noChange = adjust === "both" ? both?.totalDeltaE === 0 : single?.deltaL === 0;

  return (
    <>
      <section className="cc-panel" aria-labelledby="fix-h">
        <h3 id="fix-h">Suggest a fix</h3>
        <p className="cc-hint">
          Moves OKLCH lightness only, keeping hue and chroma, to the nearest colour that passes. Fix both moves the two colours together for the smallest total CIEDE2000 change.
        </p>
        <div className="cc-grid-2">
          <div className="cc-colour-field">
            <span className="tk-field-label" id="adjust-lbl">
              Adjust
            </span>
            <div className="cc-seg" role="radiogroup" aria-labelledby="adjust-lbl">
              {(["fg", "bg", "both"] as const).map((v) => (
                <label key={v}>
                  <input type="radio" name="adjust" value={v} checked={adjust === v} onChange={() => onAdjust(v)} />
                  {v === "fg" ? "Foreground" : v === "bg" ? "Background" : "Fix both"}
                </label>
              ))}
            </div>
          </div>
          <Select label="Target" value={target} options={TARGETS.map((t) => ({ value: t.value, label: t.label }))} onChange={onTarget} />
        </div>
        <div role="status" aria-live="polite">
          {(adjust === "both" ? !both : !single) ? (
            <p className="cc-err">No lightness reaches the target with this setting. Try adjusting the other colour or Fix both.</p>
          ) : noChange ? (
            <p>
              <PassBadge ok passText="Already meets this target" /> No change needed.
            </p>
          ) : (
            <div className="cc-fixrow">
              {adjust === "both" && both ? (
                <>
                  <span className="cc-pair">
                    <Swatch color={both.fg.hex} label="Suggested foreground" /> {both.fg.hex}
                  </span>
                  <span className="cc-pair">
                    <Swatch color={both.bg.hex} label="Suggested background" /> {both.bg.hex}
                  </span>
                  <span>
                    {fixRatio ? <strong>{formatRatio(fixRatio)}</strong> : null} · total {"Δ"}E2000 {both.totalDeltaE.toFixed(1)} (text {both.fg.deltaE.toFixed(1)}, background {both.bg.deltaE.toFixed(1)})
                  </span>
                </>
              ) : single ? (
                <>
                  <span className="cc-pair">
                    <Swatch color={toHex(adjust === "fg" ? fg : bg)} label="Current colour" /> {toHex(adjust === "fg" ? fg : bg)}
                  </span>
                  <span aria-hidden="true">{"→"}</span>
                  <span className="cc-pair">
                    <Swatch color={single.hex} label="Suggested colour" /> {single.hex}
                  </span>
                  <span>
                    {fixRatio ? <strong>{formatRatio(fixRatio)}</strong> : null} · lightness {single.deltaL > 0 ? "+" : ""}
                    {(single.deltaL * 100).toFixed(1)} · {"Δ"}E2000 {single.deltaE.toFixed(1)}
                  </span>
                </>
              ) : null}
              <button type="button" className="tk-btn tk-btn-sm cc-btn-min" onClick={apply}>
                Use this colour
              </button>
              <CopyButton text={fixHex} label="Copy hex" />
            </div>
          )}
        </div>
        <div className="cc-row-actions">
          <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" aria-expanded={help} onClick={() => setHelp(!help)}>
            Keyboard shortcuts
          </button>
        </div>
        {help && (
          <ul className="cc-hint">
            <li>
              <kbd>Alt</kbd> + <kbd>S</kbd>: swap foreground and background
            </li>
            <li>
              <kbd>Alt</kbd> + <kbd>C</kbd>: copy the suggested fix
            </li>
          </ul>
        )}
      </section>

      <section className="cc-panel" aria-labelledby="cvd-h">
        <h3 id="cvd-h">How people with colour-vision differences see this pair</h3>
        <p className="cc-hint">
          Simulated with the Machado, Oliveira and Fernandes (2009) model in linear RGB. A model, not a diagnosis; the WCAG ratio itself is the same for everyone because it uses luminance.
        </p>
        <div className="cc-table-wrap">
          <table className="cc-table">
            <caption className="tk-sr-only">Simulated colour pairs and their contrast ratio</caption>
            <thead>
              <tr>
                <th scope="col">Vision</th>
                <th scope="col">Sample</th>
                <th scope="col">Ratio as seen</th>
              </tr>
            </thead>
            <tbody>
              {CVD_SHOWN.map((id) => {
                const info = CVD_TYPES.find((c) => c.id === id)!;
                const sf = simulateRgb(fg, id);
                const sb = simulateRgb(bg, id);
                const r = contrastRatio(sf, sb);
                return (
                  <tr key={id}>
                    <th scope="row">{info.label}</th>
                    <td>
                      <span className="cc-cvd-sample" style={{ background: toHex(sb), color: toHex(sf) }}>
                        Sample text
                      </span>
                    </td>
                    <td>
                      {formatRatio(r)} {wcagResult(r).aaNormal ? "" : "(below 4.5:1)"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="cc-panel" aria-labelledby="apca-h">
        <h3 id="apca-h">APCA lightness contrast (informational)</h3>
        <p>
          <strong>Lc {lc.toFixed(1)}</strong> {lc < 0 ? "(light text on a dark background)" : "(dark text on a light background)"}.{" "}
          {level ? level.label + "." : "Below Lc 15: not usable for text or meaningful graphics."}
        </p>
        <p className="cc-hint">APCA is part of the WCAG 3 drafts and is not a legal or WCAG 2.2 requirement. WCAG 2.2 AA and AAA above are what audits use today.</p>
        <div className="cc-table-wrap">
          <table className="cc-table">
            <caption className="tk-sr-only">Whether this Lc value meets the rough guidance by font size and weight</caption>
            <thead>
              <tr>
                <th scope="col">Font size</th>
                <th scope="col">Regular (400)</th>
                <th scope="col">Bold (700)</th>
              </tr>
            </thead>
            <tbody>
              {apcaFontTable(lc).map((r) => (
                <tr key={r.size}>
                  <th scope="row">{r.size} px</th>
                  <td>
                    <PassBadge ok={r.w400} passText={`OK (Lc ${r.need400}+)`} failText={`Needs Lc ${r.need400}`} />
                  </td>
                  <td>
                    <PassBadge ok={r.w700} passText={`OK (Lc ${r.need700}+)`} failText={`Needs Lc ${r.need700}`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
