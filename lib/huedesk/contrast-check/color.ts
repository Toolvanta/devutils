// Colour parsing and sRGB helpers. Written from the CSS Color 4 / sRGB definitions (no dependencies).

export type RGB = { r: number; g: number; b: number }; // 0-255 (may be fractional)
export type RGBA = RGB & { a: number }; // a in 0-1

const NAMED =
  "aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32";

const NAMED_MAP: Map<string, string> = (() => {
  const parts = NAMED.split(" ");
  const m = new Map<string, string>();
  for (let i = 0; i < parts.length; i += 2) m.set(parts[i], parts[i + 1]);
  return m;
})();

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** sRGB channel 0-255 to linear light 0-1 (IEC 61966-2-1 transfer function). */
export function srgbToLinear(v255: number): number {
  const c = v255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Linear light 0-1 to sRGB channel 0-255. */
export function linearToSrgb(lin: number): number {
  const c = clamp(lin, 0, 1);
  const v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return v * 255;
}

const hex2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");

/** #rrggbb (or #rrggbbaa when withAlpha and alpha < 1). */
export function toHex(c: RGB | RGBA, withAlpha = false): string {
  const base = `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
  const a = "a" in c ? c.a : 1;
  return withAlpha && a < 1 ? base + hex2(a * 255) : base;
}

export function rgbaString(c: RGBA): string {
  const r = Math.round(c.r);
  const g = Math.round(c.g);
  const b = Math.round(c.b);
  return c.a < 1 ? `rgb(${r} ${g} ${b} / ${+c.a.toFixed(3)})` : `rgb(${r} ${g} ${b})`;
}

/** Composite a (possibly translucent) colour over an opaque backdrop, in gamma-encoded sRGB like browsers do. */
export function compositeOver(fg: RGBA, bg: RGB): RGB {
  const a = clamp(fg.a, 0, 1);
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
  };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const hh = ((h % 360) + 360) % 360;
  const f = (n: number) => {
    const k = (n + hh / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 };
}

function oklabToRgb(L: number, a: number, b: number): RGB {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return {
    r: linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

function splitArgs(inner: string): string[] {
  return inner
    .replace(/\//g, " / ")
    .split(/[\s,]+/)
    .filter(Boolean);
}

function num(token: string | undefined, percentScale = 1): number | null {
  if (token === undefined) return null;
  const t = token.trim();
  if (t === "none") return 0;
  if (t.endsWith("%")) {
    const v = Number(t.slice(0, -1));
    return Number.isFinite(v) ? (v / 100) * percentScale : null;
  }
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

function hue(token: string | undefined): number | null {
  if (token === undefined) return null;
  const m = /^(-?[\d.]+(?:e-?\d+)?)(deg|rad|grad|turn)?$/.exec(token.trim());
  if (!m) return null;
  const v = Number(m[1]);
  if (!Number.isFinite(v)) return null;
  switch (m[2]) {
    case "rad":
      return (v * 180) / Math.PI;
    case "grad":
      return v * 0.9;
    case "turn":
      return v * 360;
    default:
      return v;
  }
}

function alphaFrom(args: string[]): number | null {
  const slash = args.indexOf("/");
  if (slash === -1) {
    // legacy rgba(r,g,b,a) / hsla(h,s,l,a): 4th argument
    if (args.length === 4) return num(args[3]);
    return args.length === 3 ? 1 : null;
  }
  const a = num(args[slash + 1]);
  return a === null ? null : clamp(a, 0, 1);
}

function parseHex(body: string): RGBA | null {
  if (!/^[0-9a-f]+$/.test(body)) return null;
  if (![3, 4, 6, 8].includes(body.length)) return null;
  const full = body.length <= 4 ? [...body].map((c) => c + c).join("") : body;
  const n = (i: number) => parseInt(full.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: full.length === 8 ? n(6) / 255 : 1 };
}

/**
 * Parses any common CSS colour: #hex (3/4/6/8, # optional), rgb()/rgba(), hsl()/hsla(), hwb(),
 * oklab(), oklch(), named colours and "transparent". Returns null if not understood.
 */
export function parseColor(input: string): RGBA | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  if (s.startsWith("#")) return parseHex(s.slice(1));
  const named = NAMED_MAP.get(s);
  if (named) return parseHex(named);
  const fn = /^([a-z]+)\(\s*(.*?)\s*\)$/.exec(s);
  if (!fn) return parseHex(s);
  const args = splitArgs(fn[2]);
  const name = fn[1];
  const alpha = alphaFrom(args);
  if (alpha === null) return null;
  const a = clamp(alpha, 0, 1);
  const first3 = args.slice(0, 3);
  if (first3.length < 3) return null;
  if (name === "rgb" || name === "rgba") {
    const [r, g, b] = first3.map((t) => num(t, 255));
    if (r === null || g === null || b === null) return null;
    return { r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255), a };
  }
  if (name === "hsl" || name === "hsla" || name === "hwb") {
    const h = hue(first3[0]);
    const x = num(first3[1], 1);
    const y = num(first3[2], 1);
    if (h === null || x === null || y === null) return null;
    // hsl() takes percentages (or bare numbers meaning percent); hwb() the same.
    const sx = first3[1].endsWith("%") ? x : x / 100;
    const sy = first3[2].endsWith("%") ? y : y / 100;
    if (name === "hwb") {
      let w = clamp(sx, 0, 1);
      let bl = clamp(sy, 0, 1);
      if (w + bl >= 1) {
        const g = (w / (w + bl)) * 255;
        return { r: g, g, b: g, a };
      }
      const base = hslToRgb(h, 1, 0.5);
      w = w * 255;
      bl = bl * 255;
      const mix = (c: number) => (c / 255) * (255 - w - bl) + w;
      return { r: mix(base.r), g: mix(base.g), b: mix(base.b), a };
    }
    const rgb = hslToRgb(h, clamp(sx, 0, 1), clamp(sy, 0, 1));
    return { ...rgb, a };
  }
  if (name === "oklch" || name === "oklab") {
    const L = num(first3[0], 1);
    if (L === null) return null;
    if (name === "oklch") {
      const C = num(first3[1], 0.4);
      const h = hue(first3[2]);
      if (C === null || h === null) return null;
      const rad = (h * Math.PI) / 180;
      const rgb = oklabToRgb(L, C * Math.cos(rad), C * Math.sin(rad));
      return { r: clamp(rgb.r, 0, 255), g: clamp(rgb.g, 0, 255), b: clamp(rgb.b, 0, 255), a };
    }
    const A = num(first3[1], 0.4);
    const B = num(first3[2], 0.4);
    if (A === null || B === null) return null;
    const rgb = oklabToRgb(L, A, B);
    return { r: clamp(rgb.r, 0, 255), g: clamp(rgb.g, 0, 255), b: clamp(rgb.b, 0, 255), a };
  }
  return null;
}

/** Parses a colour and composites it over an opaque backdrop. Null if unparseable. */
export function parseOpaque(input: string, backdrop: RGB = { r: 255, g: 255, b: 255 }): RGB | null {
  const c = parseColor(input);
  return c ? compositeOver(c, backdrop) : null;
}

/** Pulls every colour literal (hex, rgb(), hsl(), oklch()...) out of free text, in order, de-duplicated. */
export function extractColors(text: string): string[] {
  const re = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b|(?:rgba?|hsla?|hwb|oklch|oklab)\([^)]*\)|\b[a-zA-Z]{3,20}\b/g;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of text.match(re) ?? []) {
    const key = m.toLowerCase();
    if (seen.has(key)) continue;
    if (parseColor(m) === null) continue;
    if (key === "transparent") continue;
    seen.add(key);
    out.push(m);
  }
  return out;
}
