// Multi-pair contrast matrix for a pasted palette.
import { extractColors, parseOpaque, toHex, type RGB } from "./color.ts";
import { contrastRatio, formatRatio, meets } from "./wcag.ts";

export type MatrixLabel = "AAA" | "AA" | "AA Large" | "Fail";

export type MatrixColor = { text: string; hex: string; rgb: RGB };
export type MatrixCell = { ratio: number; display: string; label: MatrixLabel; same: boolean };

export const MATRIX_MAX = 24;

export function matrixLabel(ratio: number): MatrixLabel {
  if (meets(ratio, 7)) return "AAA";
  if (meets(ratio, 4.5)) return "AA";
  if (meets(ratio, 3)) return "AA Large";
  return "Fail";
}

/** Parses a palette (any text containing colour literals); semi-transparent colours are flattened over white. */
export function parsePalette(text: string): MatrixColor[] {
  const out: MatrixColor[] = [];
  const seen = new Set<string>();
  for (const t of extractColors(text)) {
    const rgb = parseOpaque(t);
    if (!rgb) continue;
    const hex = toHex(rgb);
    if (seen.has(hex)) continue;
    seen.add(hex);
    out.push({ text: t, hex, rgb });
    if (out.length >= MATRIX_MAX) break;
  }
  return out;
}

/** cells[row][col]: row = text colour, column = background colour. */
export function buildMatrix(colors: MatrixColor[]): MatrixCell[][] {
  return colors.map((fg, i) =>
    colors.map((bg, j) => {
      const ratio = contrastRatio(fg.rgb, bg.rgb);
      return { ratio, display: formatRatio(ratio), label: matrixLabel(ratio), same: i === j };
    }),
  );
}

export function matrixCsv(colors: MatrixColor[], cells: MatrixCell[][]): (string | number)[][] {
  const rows: (string | number)[][] = [["Text colour", "Background colour", "Ratio", "Result"]];
  colors.forEach((fg, i) =>
    colors.forEach((bg, j) => {
      if (i === j) return;
      rows.push([fg.hex, bg.hex, cells[i][j].display.replace(":1", ""), cells[i][j].label]);
    }),
  );
  return rows;
}
