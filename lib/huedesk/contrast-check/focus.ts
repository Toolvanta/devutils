// Focus indicator checks (WCAG 2.4.13 Focus Appearance, a Level AAA criterion in WCAG 2.2).
import { type RGB } from "./color.ts";
import { contrastRatio, meets } from "./wcag.ts";

export type FocusInput = {
  focus: RGB; // colour of the focus indicator
  adjacent: RGB; // colour right next to the indicator (page/background)
  unfocused: RGB; // colour of the component when not focused
  width: number; // component size in CSS px
  height: number;
  thickness: number; // outline thickness in CSS px (drawn outside the component)
};

export type FocusResult = {
  vsAdjacent: number;
  vsUnfocused: number;
  vsAdjacentOk: boolean;
  vsUnfocusedOk: boolean;
  area: number;
  minArea: number;
  areaOk: boolean;
  allOk: boolean;
};

/**
 * 2.4.13: the indicator needs >= 3:1 change between focused and unfocused states, an area of at least a
 * 2 CSS px thick perimeter of the unfocused component, and >= 3:1 against adjacent colours.
 */
export function focusCheck(i: FocusInput): FocusResult {
  const vsAdjacent = contrastRatio(i.focus, i.adjacent);
  const vsUnfocused = contrastRatio(i.focus, i.unfocused);
  const t = Math.max(0, i.thickness);
  const area = (i.width + 2 * t) * (i.height + 2 * t) - i.width * i.height;
  const minArea = 2 * 2 * (i.width + i.height); // 2px x perimeter
  const vsAdjacentOk = meets(vsAdjacent, 3);
  const vsUnfocusedOk = meets(vsUnfocused, 3);
  const areaOk = area + 1e-9 >= minArea;
  return { vsAdjacent, vsUnfocused, vsAdjacentOk, vsUnfocusedOk, area, minArea, areaOk, allOk: vsAdjacentOk && vsUnfocusedOk && areaOk };
}
