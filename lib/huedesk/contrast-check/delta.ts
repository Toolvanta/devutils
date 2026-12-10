// CIE Lab (D65) and CIEDE2000 colour difference (Sharma, Wu & Dalal 2005 formulation).
import { srgbToLinear, type RGB } from "./color.ts";

export type Lab = { l: number; a: number; b: number };

const WHITE = { x: 0.95047, y: 1, z: 1.08883 };

export function linearToLab(r: number, g: number, bl: number): Lab {
  const x = 0.4124564 * r + 0.3575761 * g + 0.1804375 * bl;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * bl;
  const z = 0.0193339 * r + 0.119192 * g + 0.9503041 * bl;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const fx = f(x / WHITE.x);
  const fy = f(y / WHITE.y);
  const fz = f(z / WHITE.z);
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function rgbToLab(c: RGB): Lab {
  return linearToLab(srgbToLinear(c.r), srgbToLinear(c.g), srgbToLinear(c.b));
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function deltaE2000(p: Lab, q: Lab): number {
  const avgLp = (p.l + q.l) / 2;
  const c1 = Math.hypot(p.a, p.b);
  const c2 = Math.hypot(q.a, q.b);
  const avgC = (c1 + c2) / 2;
  const g = 0.5 * (1 - Math.sqrt(Math.pow(avgC, 7) / (Math.pow(avgC, 7) + Math.pow(25, 7))));
  const a1p = (1 + g) * p.a;
  const a2p = (1 + g) * q.a;
  const c1p = Math.hypot(a1p, p.b);
  const c2p = Math.hypot(a2p, q.b);
  const avgCp = (c1p + c2p) / 2;
  const hp = (a: number, b: number) => {
    if (a === 0 && b === 0) return 0;
    const h = deg(Math.atan2(b, a));
    return h >= 0 ? h : h + 360;
  };
  const h1p = hp(a1p, p.b);
  const h2p = hp(a2p, q.b);
  let dhp = 0;
  if (c1p * c2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  let avgHp = h1p + h2p;
  if (c1p * c2p === 0) avgHp = h1p + h2p;
  else if (Math.abs(h1p - h2p) <= 180) avgHp /= 2;
  else avgHp = (h1p + h2p + (h1p + h2p < 360 ? 360 : -360)) / 2;
  const t =
    1 -
    0.17 * Math.cos(rad(avgHp - 30)) +
    0.24 * Math.cos(rad(2 * avgHp)) +
    0.32 * Math.cos(rad(3 * avgHp + 6)) -
    0.2 * Math.cos(rad(4 * avgHp - 63));
  const dLp = q.l - p.l;
  const dCp = c2p - c1p;
  const dHp = 2 * Math.sqrt(c1p * c2p) * Math.sin(rad(dhp / 2));
  const sl = 1 + (0.015 * Math.pow(avgLp - 50, 2)) / Math.sqrt(20 + Math.pow(avgLp - 50, 2));
  const sc = 1 + 0.045 * avgCp;
  const sh = 1 + 0.015 * avgCp * t;
  const dTheta = 30 * Math.exp(-Math.pow((avgHp - 275) / 25, 2));
  const rc = 2 * Math.sqrt(Math.pow(avgCp, 7) / (Math.pow(avgCp, 7) + Math.pow(25, 7)));
  const rt = -Math.sin(rad(2 * dTheta)) * rc;
  return Math.sqrt(
    Math.pow(dLp / sl, 2) + Math.pow(dCp / sc, 2) + Math.pow(dHp / sh, 2) + rt * (dCp / sc) * (dHp / sh),
  );
}

export function deltaE2000Rgb(a: RGB, b: RGB): number {
  return deltaE2000(rgbToLab(a), rgbToLab(b));
}
