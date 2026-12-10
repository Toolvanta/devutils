// Colour vision deficiency simulation.
// Method: sRGB is linearised first (a common bug is applying matrices to gamma-encoded values), a 3x3 matrix is
// applied in linear RGB, then the result is clamped and re-encoded.
// Full dichromacy uses the severity 1.0 matrices of Machado, Oliveira & Fernandes (2009). Anomalous trichromacy
// (protanomaly, deuteranomaly, tritanomaly) blends linearly between identity and that matrix by severity, which
// approximates Machado's per-severity tables. Achromatopsia is luminance only; blue-cone monochromacy is an
// approximation (blue-weighted grey, acuity loss not modelled). These are models, not a clinical diagnosis.
import { clamp, linearToSrgb, srgbToLinear, type RGB } from "./color.ts";
import { deltaE2000, rgbToLab } from "./delta.ts";

export type CvdType =
  | "protanopia"
  | "deuteranopia"
  | "tritanopia"
  | "protanomaly"
  | "deuteranomaly"
  | "tritanomaly"
  | "achromatopsia"
  | "blue-cone";

export type Mat3 = readonly [number, number, number, number, number, number, number, number, number];

export const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

const PROTAN: Mat3 = [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998];
const DEUTAN: Mat3 = [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881];
const TRITAN: Mat3 = [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039];
const ACHROMA: Mat3 = [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722];
const BLUE_CONE: Mat3 = [0.01, 0.3, 0.69, 0.01, 0.3, 0.69, 0.01, 0.3, 0.69];

export type CvdInfo = {
  id: CvdType;
  label: string;
  /** Whether the severity slider applies. */
  anomalous: boolean;
  prevalence: string;
  about: string;
};

export const CVD_TYPES: CvdInfo[] = [
  { id: "protanopia", label: "Protanopia (no red cones)", anomalous: false, prevalence: "about 1% of men, 0.01% of women", about: "Reds look dark and muddy; red and green are confused." },
  { id: "deuteranopia", label: "Deuteranopia (no green cones)", anomalous: false, prevalence: "about 1% of men, 0.01% of women", about: "Red and green are confused; reds are not darkened as much as in protanopia." },
  { id: "tritanopia", label: "Tritanopia (no blue cones)", anomalous: false, prevalence: "about 0.01% of people", about: "Blue and green blur together; yellow and pink are confused." },
  { id: "protanomaly", label: "Protanomaly (weak red)", anomalous: true, prevalence: "about 1% of men, 0.03% of women", about: "A milder form of protanopia; severity varies from person to person." },
  { id: "deuteranomaly", label: "Deuteranomaly (weak green)", anomalous: true, prevalence: "about 5% of men, 0.35% of women (the most common type)", about: "A milder red-green deficiency; the most common colour vision difference." },
  { id: "tritanomaly", label: "Tritanomaly (weak blue)", anomalous: true, prevalence: "about 0.01% of people", about: "A milder blue-yellow deficiency; very rare." },
  { id: "achromatopsia", label: "Achromatopsia (no colour)", anomalous: false, prevalence: "about 1 in 30,000", about: "Rod monochromacy: the world is seen in greys, usually with light sensitivity." },
  { id: "blue-cone", label: "Blue-cone monochromacy", anomalous: false, prevalence: "about 1 in 100,000 (mostly men)", about: "Only blue cones work; modelled as blue-weighted greys, without the loss of sharpness." },
];

export function cvdInfo(type: CvdType): CvdInfo {
  return CVD_TYPES.find((t) => t.id === type) ?? CVD_TYPES[0];
}

function lerp(a: Mat3, b: Mat3, t: number): Mat3 {
  return a.map((v, i) => v * (1 - t) + b[i] * t) as unknown as Mat3;
}

/** The linear-RGB matrix for a type. Severity (0-1) only affects the anomalous types. */
export function cvdMatrix(type: CvdType, severity = 1): Mat3 {
  const s = clamp(severity, 0, 1);
  switch (type) {
    case "protanopia":
      return PROTAN;
    case "deuteranopia":
      return DEUTAN;
    case "tritanopia":
      return TRITAN;
    case "protanomaly":
      return lerp(IDENTITY, PROTAN, s);
    case "deuteranomaly":
      return lerp(IDENTITY, DEUTAN, s);
    case "tritanomaly":
      return lerp(IDENTITY, TRITAN, s);
    case "achromatopsia":
      return ACHROMA;
    case "blue-cone":
      return BLUE_CONE;
  }
}

function applyLinear(m: Mat3, r: number, g: number, b: number): [number, number, number] {
  return [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b];
}

export function simulateRgb(rgb: RGB, type: CvdType, severity = 1): RGB {
  const [r, g, b] = applyLinear(cvdMatrix(type, severity), srgbToLinear(rgb.r), srgbToLinear(rgb.g), srgbToLinear(rgb.b));
  return { r: linearToSrgb(r), g: linearToSrgb(g), b: linearToSrgb(b) };
}

const TO_LINEAR = (() => {
  const t = new Float32Array(256);
  for (let i = 0; i < 256; i++) t[i] = srgbToLinear(i);
  return t;
})();
const LUT_SIZE = 4096;
const FROM_LINEAR = (() => {
  const t = new Uint8ClampedArray(LUT_SIZE + 1);
  for (let i = 0; i <= LUT_SIZE; i++) t[i] = Math.round(linearToSrgb(i / LUT_SIZE));
  return t;
})();
const encode = (v: number) => FROM_LINEAR[Math.round(clamp(v, 0, 1) * LUT_SIZE)];

/** Simulates an RGBA pixel buffer (like ImageData.data). Returns a new buffer; alpha is kept. */
export function simulateImageData(data: Uint8ClampedArray, type: CvdType, severity = 1): Uint8ClampedArray {
  const m = cvdMatrix(type, severity);
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = TO_LINEAR[data[i]];
    const g = TO_LINEAR[data[i + 1]];
    const b = TO_LINEAR[data[i + 2]];
    out[i] = encode(m[0] * r + m[1] * g + m[2] * b);
    out[i + 1] = encode(m[3] * r + m[4] * g + m[5] * b);
    out[i + 2] = encode(m[6] * r + m[7] * g + m[8] * b);
    out[i + 3] = data[i + 3];
  }
  return out;
}

/**
 * Daltonisation (Fidaner-style heuristic): the colour information lost in the simulation is shifted into
 * channels the viewer can still tell apart. A preview aid for designers, not a medical correction.
 */
export function daltonizeImageData(data: Uint8ClampedArray, type: CvdType, severity = 1): Uint8ClampedArray {
  const m = cvdMatrix(type, severity);
  const tritan = type === "tritanopia" || type === "tritanomaly";
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = TO_LINEAR[data[i]];
    const g = TO_LINEAR[data[i + 1]];
    const b = TO_LINEAR[data[i + 2]];
    const er = r - (m[0] * r + m[1] * g + m[2] * b);
    const eg = g - (m[3] * r + m[4] * g + m[5] * b);
    const eb = b - (m[6] * r + m[7] * g + m[8] * b);
    const nr = tritan ? r + er + 0.7 * eb : r;
    const ng = tritan ? g + eg + 0.7 * eb : g + 0.7 * er + eg;
    const nb = tritan ? b : b + 0.7 * er + eb;
    out[i] = encode(nr);
    out[i + 1] = encode(ng);
    out[i + 2] = encode(nb);
    out[i + 3] = data[i + 3];
  }
  return out;
}

export const CONFUSABLE_DELTA_E = 10;

export type Confusable = {
  a: number;
  b: number;
  type: CvdType;
  normal: number;
  simulated: number;
  /** Also under the threshold for typical colour vision, so not caused by the deficiency. */
  alreadySimilar: boolean;
};

/** Colour pairs whose simulated CIEDE2000 difference is below the threshold (default 10). */
export function confusablePairs(colors: RGB[], types: CvdType[], severity = 1, threshold = CONFUSABLE_DELTA_E): Confusable[] {
  const labs = colors.map(rgbToLab);
  const out: Confusable[] = [];
  for (const type of types) {
    const simLabs = colors.map((c) => rgbToLab(simulateRgb(c, type, severity)));
    for (let a = 0; a < colors.length; a++) {
      for (let b = a + 1; b < colors.length; b++) {
        const simulated = deltaE2000(simLabs[a], simLabs[b]);
        if (simulated >= threshold) continue;
        const normal = deltaE2000(labs[a], labs[b]);
        out.push({ a, b, type, normal, simulated, alreadySimilar: normal < threshold });
      }
    }
  }
  return out;
}
