// JWT decode / HS256-384-512 verify and sign. Everything stays in the browser.
import { base64Decode, base64Encode, base64ToBytes, bytesToBase64, utf8 } from "./encode.ts";
import { hmac, type HmacAlgo } from "./hash.ts";

export const HS_ALGS = { HS256: "SHA-256", HS384: "SHA-384", HS512: "SHA-512" } as const satisfies Record<string, HmacAlgo>;
export type HsAlg = keyof typeof HS_ALGS;

export type DecodedJwt = {
  header: Record<string, unknown>;
  payload: unknown;
  signature: string;
  signingInput: string;
};

function parsePart(part: string, name: string): unknown {
  let text: string;
  try {
    text = base64Decode(part);
  } catch {
    throw new Error(`The ${name} is not valid Base64URL.`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`The ${name} is not valid JSON.`);
  }
}

export function decodeJwt(token: string): DecodedJwt {
  const parts = token.trim().replace(/^bearer\s+/i, "").split(".");
  if (parts.length !== 3) throw new Error(`A JWT has 3 parts separated by dots; this has ${parts.length}.`);
  const header = parsePart(parts[0], "header");
  if (!header || typeof header !== "object" || Array.isArray(header)) throw new Error("The header must be a JSON object.");
  return {
    header: header as Record<string, unknown>,
    payload: parsePart(parts[1], "payload"),
    signature: parts[2],
    signingInput: `${parts[0]}.${parts[1]}`,
  };
}

export type TimeClaim = {
  claim: "exp" | "iat" | "nbf";
  seconds: number;
  date: Date;
  /** false when the number is outside the range a JavaScript Date can hold (toISOString would throw). */
  valid: boolean;
  /** true when the value is probably milliseconds rather than seconds. */
  looksLikeMs: boolean;
};

const MAX_DATE_MS = 8.64e15;

export function timeClaims(payload: unknown): TimeClaim[] {
  if (!payload || typeof payload !== "object") return [];
  const p = payload as Record<string, unknown>;
  return (["iat", "nbf", "exp"] as const)
    .filter((c) => typeof p[c] === "number" && Number.isFinite(p[c]))
    .map((c) => {
      const seconds = p[c] as number;
      const date = new Date(seconds * 1000);
      return { claim: c, seconds, date, valid: Math.abs(seconds * 1000) <= MAX_DATE_MS, looksLikeMs: seconds > 1e11 };
    });
}

/** Warnings for time claims with the wrong type (e.g. "exp": "1700000000"). */
export function claimWarnings(payload: unknown): string[] {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return [];
  const p = payload as Record<string, unknown>;
  const out: string[] = [];
  for (const c of ["iat", "nbf", "exp"] as const) {
    if (c in p && !(typeof p[c] === "number" && Number.isFinite(p[c])))
      out.push(`${c} should be a number of seconds since 1970 but is ${typeof p[c] === "string" ? "a string" : typeof p[c]}; it is ignored.`);
  }
  return out;
}

/** "expired" | "not yet valid" | "valid" | "no expiry", for the given time in ms. */
export function tokenState(payload: unknown, nowMs: number): string {
  const t = Object.fromEntries(timeClaims(payload).map((c) => [c.claim, c.seconds * 1000]));
  const p = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  if (t.exp !== undefined && nowMs >= t.exp) return "expired";
  if (t.nbf !== undefined && nowMs < t.nbf) return "not yet valid";
  if ("exp" in p && t.exp === undefined) return "exp has the wrong type (not a number), cannot check expiry";
  return t.exp !== undefined ? (t.nbf !== undefined ? "valid (not expired, nbf reached)" : "valid (not expired)") : "no expiry (exp missing)";
}

async function sign(alg: HsAlg, secret: string, input: string): Promise<string> {
  return bytesToBase64(await hmac(HS_ALGS[alg], utf8(secret), utf8(input)), true);
}

export async function verifyJwt(token: string, secret: string): Promise<boolean> {
  const d = decodeJwt(token);
  const alg = d.header.alg;
  if (typeof alg === "string" && alg.toLowerCase() === "none")
    throw new Error('This token uses alg "none": it is unsigned, so there is no signature to verify. Never accept such tokens as authentic.');
  if (typeof alg !== "string" || !Object.hasOwn(HS_ALGS, alg)) throw new Error(`Only HS256, HS384 and HS512 can be verified here (token uses ${typeof alg === "string" ? alg : "a non-string alg"}).`);
  const expected = base64ToBytes(await sign(alg as HsAlg, secret, d.signingInput));
  let given: Uint8Array;
  try {
    given = base64ToBytes(d.signature);
  } catch {
    return false;
  }
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given[i] ^ expected[i];
  return diff === 0;
}

/** Builds a signed token. `payloadJson` must be a JSON object; the header gets alg + typ. */
export async function buildJwt(alg: HsAlg, payloadJson: string, secret: string, extraHeader: Record<string, unknown> = {}): Promise<string> {
  let payload: unknown;
  try {
    payload = JSON.parse(payloadJson);
  } catch {
    throw new Error("The payload is not valid JSON.");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("The payload must be a JSON object { … }.");
  const head = base64Encode(JSON.stringify({ typ: "JWT", ...extraHeader, alg }), true);
  const body = base64Encode(JSON.stringify(payload), true);
  return `${head}.${body}.${await sign(alg, secret, `${head}.${body}`)}`;
}
