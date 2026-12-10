"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { CopyButton, useHistory, useLocalState } from "#shared/ui";
import { parseColor } from "../../../lib/huedesk/contrast-check/color.ts";
import { formatRatio, resolvePair, wcagResult } from "../../../lib/huedesk/contrast-check/wcag.ts";
import type { Adjust } from "./CheckerExtras.tsx";
import { ColorField, PassBadge, Swatch, cssColor } from "./kit.tsx";

// Fix finder, colour-vision simulation and APCA load right after the page is interactive.
const Extras = dynamic(() => import("./CheckerExtras.tsx"), {
  ssr: false,
  loading: () => <p className="cc-hint" role="status">Loading the fix finder and APCA table...</p>,
});

type State = { fg: string; bg: string; under: string; text: string; adjust: Adjust; target: string };
const DEFAULTS: State = {
  fg: "#767676",
  bg: "#ffffff",
  under: "#ffffff",
  text: "The quick brown fox jumps over the lazy dog",
  adjust: "fg",
  target: "aa-normal",
};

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

  const shareUrl = () => `${window.location.origin}${window.location.pathname}?fg=${encodeURIComponent(s.fg)}&bg=${encodeURIComponent(s.bg)}`;

  const swap = () => {
    patch({ fg: s.bg, bg: s.fg });
    setNotice("Foreground and background swapped.");
  };

  // Alt+S swaps the two colours.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyS") {
        e.preventDefault();
        setS((prev) => ({ ...prev, fg: prev.bg, bg: prev.fg }));
        setNotice("Foreground and background swapped.");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setS]);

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
        <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" onClick={swap} title="Alt+S">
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

          <Extras
            fg={res.fg}
            bg={res.bg}
            adjust={s.adjust}
            target={s.target}
            onAdjust={(adjust) => patch({ adjust })}
            onTarget={(target) => patch({ target })}
            onApply={(p, message) => {
              patch(p);
              setNotice(message);
            }}
          />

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

