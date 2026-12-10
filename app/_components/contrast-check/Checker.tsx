"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyButton, Select, useHistory, useLocalState } from "#shared/ui";
import { parseColor, toHex } from "../../../lib/huedesk/contrast-check/color.ts";
import { apcaFontTable, apcaLc, apcaLevel } from "../../../lib/huedesk/contrast-check/apca.ts";
import { suggestFix, type Target } from "../../../lib/huedesk/contrast-check/fix.ts";
import { formatRatio, resolvePair, wcagResult } from "../../../lib/huedesk/contrast-check/wcag.ts";
import { ColorField, PassBadge, Swatch, cssColor } from "./kit.tsx";

type State = { fg: string; bg: string; under: string; text: string; adjust: "fg" | "bg"; target: string };
const DEFAULTS: State = {
  fg: "#767676",
  bg: "#ffffff",
  under: "#ffffff",
  text: "The quick brown fox jumps over the lazy dog",
  adjust: "fg",
  target: "aa-normal",
};

const TARGETS: { value: string; label: string; target: Target }[] = [
  { value: "aa-normal", label: "WCAG AA, normal text (4.5:1)", target: { kind: "ratio", min: 4.5 } },
  { value: "aaa-normal", label: "WCAG AAA, normal text (7:1)", target: { kind: "ratio", min: 7 } },
  { value: "aa-large", label: "WCAG AA, large text (3:1)", target: { kind: "ratio", min: 3 } },
  { value: "aaa-large", label: "WCAG AAA, large text (4.5:1)", target: { kind: "ratio", min: 4.5 } },
  { value: "ui", label: "UI components and graphics (3:1)", target: { kind: "ratio", min: 3 } },
  { value: "apca-60", label: "APCA Lc 60 (content text)", target: { kind: "apca", min: 60 } },
  { value: "apca-75", label: "APCA Lc 75 (body text)", target: { kind: "apca", min: 75 } },
];

const SIZES = [
  { px: 12, bold: false },
  { px: 16, bold: false },
  { px: 16, bold: true },
  { px: 24, bold: false },
  { px: 24, bold: true },
  { px: 32, bold: false },
  { px: 32, bold: true },
];

type Entry = { fg: string; bg: string; ratio: string };

export function Checker() {
  const [s, setS] = useLocalState<State>("contrast-check:checker", DEFAULTS);
  const history = useHistory<Entry>("contrast-check:history", 20);
  const [notice, setNotice] = useState("");
  const patch = (p: Partial<State>) => setS({ ...s, ...p });

  // ?fg=...&bg=... share links
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const fg = q.get("fg");
    const bg = q.get("bg");
    if (fg || bg) setS((prev) => ({ ...prev, fg: fg ?? prev.fg, bg: bg ?? prev.bg }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bgParsed = parseColor(s.bg);
  const translucentBg = !!bgParsed && bgParsed.a < 1;
  const res = useMemo(() => resolvePair(s.fg, s.bg, s.under), [s.fg, s.bg, s.under]);
  const wr = res ? wcagResult(res.ratio) : null;
  const lc = res ? apcaLc(res.fg, res.bg) : 0;
  const level = apcaLevel(lc);

  const target = TARGETS.find((t) => t.value === s.target) ?? TARGETS[0];
  const fix = useMemo(() => (res ? suggestFix(res.fg, res.bg, s.adjust, target.target) : null), [res, s.adjust, target]);
  const fixRatio = fix && res ? (s.adjust === "fg" ? resolvePair(fix.hex, toHex(res.bg)) : resolvePair(toHex(res.fg), fix.hex))?.ratio : undefined;

  const shareUrl = () => `${window.location.origin}${window.location.pathname}?fg=${encodeURIComponent(s.fg)}&bg=${encodeURIComponent(s.bg)}`;

  const swap = () => {
    patch({ fg: s.bg, bg: s.fg });
    setNotice("Foreground and background swapped.");
  };

  const applyFix = () => {
    if (!fix) return;
    patch(s.adjust === "fg" ? { fg: fix.hex } : { bg: fix.hex });
    setNotice(`Applied ${fix.hex} as the ${s.adjust === "fg" ? "foreground" : "background"}.`);
  };

  const previewStyle = {
    background: cssColor(s.bg),
    color: cssColor(s.fg),
  };

  return (
    <div className="cc-stack">
      <div className="cc-grid-2">
        <ColorField label="Foreground (text)" value={s.fg} onChange={(v) => patch({ fg: v })} />
        <ColorField label="Background" value={s.bg} onChange={(v) => patch({ bg: v })} />
      </div>
      <div className="cc-row-actions">
        <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" onClick={swap}>
          Swap colours
        </button>
        <CopyButton text={typeof window === "undefined" ? "" : shareUrl()} label="Copy share link" />
        <button
          type="button"
          className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min"
          disabled={!res}
          onClick={() => res && history.add({ fg: s.fg, bg: s.bg, ratio: formatRatio(res.ratio) })}
        >
          Save to history
        </button>
      </div>
      {translucentBg && (
        <ColorField
          label="Colour behind the translucent background"
          value={s.under}
          onChange={(v) => patch({ under: v })}
          hint="A background with alpha needs an underlying colour, otherwise contrast cannot be known. White is assumed by default."
        />
      )}
      <p className="tk-sr-only" role="status" aria-live="polite">
        {notice}
      </p>

      {!res || !wr ? (
        <p className="cc-err" role="alert">
          Enter a valid foreground and background colour to see the contrast ratio.
        </p>
      ) : (
        <>
          <div className="cc-ratio-card" role="status" aria-live="polite" aria-atomic="true">
            <div>
              <p className="cc-ratio-sub">Contrast ratio</p>
              <p className="cc-ratio">{wr.display}</p>
            </div>
            <p className="cc-ratio-sub">
              {res.ratio === 1
                ? "Identical colours: no contrast at all."
                : wr.aaaNormal
                  ? "Passes AAA for normal text."
                  : wr.aaNormal
                    ? "Passes AA for normal text."
                    : wr.aaLarge
                      ? "Fails normal text; passes only for large text and UI components."
                      : "Fails every WCAG text level."}
              <br />
              Ratios are floored, never rounded up. Unrounded: {res.ratio.toFixed(4)}.
              {(res.fgAlpha < 1 || res.bgAlpha < 1) && " Transparency was composited before measuring."}
            </p>
          </div>

          <div className="cc-table-wrap">
            <table className="cc-table">
              <caption className="tk-sr-only">WCAG 2.2 results for this colour pair</caption>
              <thead>
                <tr>
                  <th scope="col">Use</th>
                  <th scope="col">Needs</th>
                  <th scope="col">AA</th>
                  <th scope="col">AAA</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Normal text</th>
                  <td>4.5 : 1 / 7 : 1</td>
                  <td><PassBadge ok={wr.aaNormal} /></td>
                  <td><PassBadge ok={wr.aaaNormal} /></td>
                </tr>
                <tr>
                  <th scope="row">Large text (24 px, or 18.66 px bold)</th>
                  <td>3 : 1 / 4.5 : 1</td>
                  <td><PassBadge ok={wr.aaLarge} /></td>
                  <td><PassBadge ok={wr.aaaLarge} /></td>
                </tr>
                <tr>
                  <th scope="row">UI components and graphics (1.4.11)</th>
                  <td>3 : 1</td>
                  <td><PassBadge ok={wr.ui} /></td>
                  <td><span className="cc-hint">No AAA level</span></td>
                </tr>
              </tbody>
            </table>
          </div>

          <section className="cc-panel" aria-labelledby="apca-h">
            <h3 id="apca-h">APCA lightness contrast (informational)</h3>
            <p>
              <strong>Lc {lc.toFixed(1)}</strong> {lc < 0 ? "(light text on a dark background)" : "(dark text on a light background)"}.{" "}
              {level ? level.label + "." : "Below Lc 15: not usable for text or meaningful graphics."}
            </p>
            <p className="cc-hint">
              APCA is part of the WCAG 3 drafts and is not a legal or WCAG 2.2 requirement. WCAG 2.2 AA/AAA above is what audits use today.
            </p>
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
                      <td><PassBadge ok={r.w400} passText={`OK (Lc ${r.need400}+)`} failText={`Needs Lc ${r.need400}`} /></td>
                      <td><PassBadge ok={r.w700} passText={`OK (Lc ${r.need700}+)`} failText={`Needs Lc ${r.need700}`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="cc-panel" aria-labelledby="fix-h">
            <h3 id="fix-h">Suggest a fix</h3>
            <p className="cc-hint">Moves OKLCH lightness only, keeping hue and chroma, to the nearest colour that passes.</p>
            <div className="cc-grid-2">
              <div className="cc-colour-field">
                <span className="tk-field-label" id="adjust-lbl">Adjust</span>
                <div className="cc-seg" role="radiogroup" aria-labelledby="adjust-lbl">
                  {(["fg", "bg"] as const).map((v) => (
                    <label key={v}>
                      <input type="radio" name="adjust" value={v} checked={s.adjust === v} onChange={() => patch({ adjust: v })} />
                      {v === "fg" ? "Foreground" : "Background"}
                    </label>
                  ))}
                </div>
              </div>
              <Select label="Target" value={s.target} options={TARGETS.map((t) => ({ value: t.value, label: t.label }))} onChange={(v) => patch({ target: v })} />
            </div>
            <div role="status" aria-live="polite">
              {fix === null ? (
                <p className="cc-err">No lightness of this {s.adjust === "fg" ? "foreground" : "background"} reaches the target against the other colour. Adjust the other colour instead.</p>
              ) : fix.deltaL === 0 ? (
                <p>
                  <PassBadge ok passText="Already meets this target" /> No change needed.
                </p>
              ) : (
                <div className="cc-fixrow">
                  <span className="cc-pair"><Swatch color={s.adjust === "fg" ? toHex(res.fg) : toHex(res.bg)} label="Current colour" /> {s.adjust === "fg" ? toHex(res.fg) : toHex(res.bg)}</span>
                  <span aria-hidden="true">{"→"}</span>
                  <span className="cc-pair"><Swatch color={fix.hex} label="Suggested colour" /> {fix.hex}</span>
                  <span>
                    {fixRatio ? <strong>{formatRatio(fixRatio)}</strong> : null} · lightness {fix.deltaL > 0 ? "+" : ""}
                    {(fix.deltaL * 100).toFixed(1)} · {"Δ"}E2000 {fix.deltaE.toFixed(1)}
                  </span>
                  <button type="button" className="tk-btn tk-btn-sm cc-btn-min" onClick={applyFix}>
                    Use {fix.hex}
                  </button>
                  <CopyButton text={fix.hex} label="Copy hex" />
                </div>
              )}
            </div>
          </section>

          <section className="cc-panel" aria-labelledby="prev-h">
            <h3 id="prev-h">Live preview</h3>
            <label className="tk-field">
              <span className="tk-field-label">Sample text</span>
              <input className="cc-input" type="text" value={s.text} onChange={(e) => patch({ text: e.target.value })} />
            </label>
            <div className="cc-preview" style={{ background: cssColor(s.under, "#fff") }}>
              {SIZES.map((z) => (
                <div key={`${z.px}-${z.bold}`} className="cc-preview-row" style={{ ...previewStyle, fontSize: z.px, fontWeight: z.bold ? 700 : 400 }}>
                  <span style={{ fontSize: 12, opacity: 1, display: "block" }}>
                    {z.px} px {z.bold ? "bold" : "regular"}
                  </span>
                  {s.text || "Sample text"}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {history.items.length > 0 && (
        <section className="cc-panel" aria-labelledby="hist-h">
          <div className="cc-row-actions">
            <h3 id="hist-h">History (last 20, stored only in this browser)</h3>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" onClick={() => history.clear()}>
              Clear history
            </button>
          </div>
          <ul className="cc-list">
            {history.items.map((h) => (
              <li key={h.id}>
                <Swatch color={cssColor(h.data.fg)} />
                <Swatch color={cssColor(h.data.bg)} />
                <span className="cc-pair">
                  {h.data.fg} on {h.data.bg}
                </span>
                <strong>{h.data.ratio}</strong>
                <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" onClick={() => patch({ fg: h.data.fg, bg: h.data.bg })}>
                  Restore
                </button>
                <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" aria-label={`Remove ${h.data.fg} on ${h.data.bg} from history`} onClick={() => history.remove(h.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

