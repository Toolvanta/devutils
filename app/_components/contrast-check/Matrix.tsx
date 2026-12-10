"use client";

import { useMemo } from "react";
import { downloadBlob, downloadText, toCsv } from "#shared/core";
import { useLocalState } from "#shared/ui";
import { buildMatrix, matrixCsv, parsePalette, MATRIX_MAX } from "../../../lib/huedesk/contrast-check/matrix.ts";
import { PassBadge } from "./kit.tsx";

const SAMPLE = "#111827, #ffffff, #6b7280, #2563eb, #f59e0b, #dc2626";

export function Matrix() {
  const [text, setText] = useLocalState<string>("contrast-check:matrix", SAMPLE);
  const colors = useMemo(() => parsePalette(text), [text]);
  const cells = useMemo(() => buildMatrix(colors), [colors]);

  const png = () => {
    const cell = 110;
    const head = 56;
    const n = colors.length;
    const canvas = document.createElement("canvas");
    canvas.width = head + cell * n;
    canvas.height = head + cell * n;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    colors.forEach((c, i) => {
      ctx.fillStyle = c.hex;
      ctx.fillRect(head + i * cell, 0, cell, head - 4);
      ctx.fillRect(0, head + i * cell, head - 4, cell);
    });
    colors.forEach((fg, i) =>
      colors.forEach((bg, j) => {
        const x = head + j * cell;
        const y = head + i * cell;
        ctx.fillStyle = bg.hex;
        ctx.fillRect(x, y, cell, cell);
        ctx.fillStyle = fg.hex;
        ctx.font = "bold 22px sans-serif";
        ctx.fillText("Aa", x + cell / 2, y + cell / 2 - 14);
        ctx.font = "bold 12px sans-serif";
        const c = cells[i][j];
        ctx.fillText(i === j ? "same" : c.display, x + cell / 2, y + cell / 2 + 10);
        ctx.fillText(i === j ? "" : c.label, x + cell / 2, y + cell / 2 + 28);
      }),
    );
    canvas.toBlob((b) => b && downloadBlob(b, "contrast-matrix.png"), "image/png");
  };

  return (
    <div className="cc-stack">
      <label className="tk-field">
        <span className="tk-field-label">Palette (hex, rgb(), hsl(), names, separated by commas, spaces or lines)</span>
        <textarea className="cc-textarea" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-describedby="matrix-count" />
      </label>
      <p id="matrix-count" className="cc-hint" role="status" aria-live="polite">
        {colors.length} colour{colors.length === 1 ? "" : "s"} found (maximum {MATRIX_MAX}). Rows are text colours, columns are backgrounds.
      </p>
      {colors.length >= 2 ? (
        <>
          <div className="cc-row-actions">
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" onClick={() => downloadText(toCsv(matrixCsv(colors, cells)), "contrast-matrix.csv", "text/csv")}>
              Download CSV
            </button>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm cc-btn-min" onClick={png}>
              Download PNG
            </button>
          </div>
          <div className="cc-table-wrap">
            <table className="cc-table cc-matrix">
              <caption className="tk-sr-only">Contrast ratio for every text colour (row) on every background colour (column)</caption>
              <thead>
                <tr>
                  <td />
                  {colors.map((c) => (
                    <th key={c.hex} scope="col">
                      <span className="cc-hd">
                        <span className="cc-swatch" style={{ background: c.hex }} aria-hidden="true" />
                        {c.hex}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {colors.map((fg, i) => (
                  <tr key={fg.hex}>
                    <th scope="row">
                      <span className="cc-hd">
                        <span className="cc-swatch" style={{ background: fg.hex }} aria-hidden="true" />
                        {fg.hex}
                      </span>
                    </th>
                    {colors.map((bg, j) => {
                      const c = cells[i][j];
                      return (
                        <td key={bg.hex} style={{ background: bg.hex }}>
                          {c.same ? (
                            <span style={{ color: fg.hex }}>same</span>
                          ) : (
                            <span className="cc-matrix-cell" style={{ color: fg.hex }}>
                              <strong>Aa</strong>
                              <span>{c.display}</span>
                              <span className="cc-matrix-aa" style={{ background: "#fff", color: "#000" }}>
                                <span className="tk-sr-only">{`${fg.hex} on ${bg.hex}: `}</span>
                                {c.label === "Fail" ? "✕ Fail" : `✓ ${c.label}`}
                              </span>
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="cc-hint">
            AAA = 7:1 or more, AA = 4.5:1, AA Large = 3:1 (large text, icons and UI only), Fail = under 3:1. Semi-transparent colours are flattened over white.
          </p>
          <PassBadge ok={cells.every((r) => r.every((c) => c.same || c.label !== "Fail"))} passText="Every pair reaches at least 3:1" failText="Some pairs are under 3:1" />
        </>
      ) : (
        <p className="cc-hint">Add at least two colours to build the matrix.</p>
      )}
    </div>
  );
}
