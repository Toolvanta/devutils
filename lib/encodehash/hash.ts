// MD5 (RFC 1321, written here because WebCrypto has none) plus SHA/HMAC via crypto.subtle.
import { bytesToBase64, bytesToHex } from "./encode.ts";

const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

export function md5(input: Uint8Array): Uint8Array {
  const len = input.length;
  const total = (((len + 8) >> 6) + 1) * 64;
  const buf = new Uint8Array(total);
  buf.set(input);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, (len * 8) >>> 0, true);
  view.setUint32(total - 4, Math.floor(len / 0x20000000), true);

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Uint32Array(16);
  for (let off = 0; off < total; off += 64) {
    for (let j = 0; j < 16; j++) M[j] = view.getUint32(off + j * 4, true);
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      let f: number, g: number;
      const r = i >> 4;
      if (r === 0) { f = (b & c) | (~b & d); g = i; }
      else if (r === 1) { f = (d & b) | (~d & c); g = (5 * i + 1) & 15; }
      else if (r === 2) { f = b ^ c ^ d; g = (3 * i + 5) & 15; }
      else { f = c ^ (b | ~d); g = (7 * i) & 15; }
      const s = S[(r << 2) | (i & 3)];
      const t = (a + f + K[i] + M[g]) >>> 0;
      a = d;
      d = c;
      c = b;
      b = (b + ((t << s) | (t >>> (32 - s)))) >>> 0;
    }
    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }
  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  [a0, b0, c0, d0].forEach((w, i) => ov.setUint32(i * 4, w, true));
  return out;
}

export const ALGOS = ["MD5", "SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
export type Algo = (typeof ALGOS)[number];
export const HMAC_ALGOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
export type HmacAlgo = (typeof HMAC_ALGOS)[number];

// crypto.subtle accepts any view directly; no defensive copy (a copy per algorithm blows memory on big files).
const ab = (b: Uint8Array): BufferSource => b as unknown as BufferSource;

export async function digest(algo: Algo, data: Uint8Array): Promise<Uint8Array> {
  if (algo === "MD5") return md5(data);
  return new Uint8Array(await crypto.subtle.digest(algo, ab(data)));
}

const BLOCK: Record<HmacAlgo, number> = { "SHA-1": 64, "SHA-256": 64, "SHA-384": 128, "SHA-512": 128 };

/** RFC 2104 by hand; used for the empty key, which WebCrypto (Chromium) rejects with DataError. */
async function hmacManual(algo: HmacAlgo, key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const block = BLOCK[algo];
  const k = new Uint8Array(block);
  k.set(key.length > block ? await digest(algo, key) : key);
  const inner = new Uint8Array(block + data.length);
  const outerPrefix = new Uint8Array(block);
  for (let i = 0; i < block; i++) {
    inner[i] = k[i] ^ 0x36;
    outerPrefix[i] = k[i] ^ 0x5c;
  }
  inner.set(data, block);
  const ih = await digest(algo, inner);
  const outer = new Uint8Array(block + ih.length);
  outer.set(outerPrefix);
  outer.set(ih, block);
  return digest(algo, outer);
}

export async function hmac(algo: HmacAlgo, key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  if (key.length === 0) return hmacManual(algo, key, data);
  const k = await crypto.subtle.importKey("raw", ab(key), { name: "HMAC", hash: algo }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, ab(data)));
}

/**
 * Compares a pasted checksum with computed digests. Hex output compares case-insensitively;
 * Base64 output compares exactly. Accepts `sha256:` prefixes, `sha256sum` lines
 * (`<hash>  *file`) and spaces/colons inside hex.
 */
export function findMatch(rows: [string, string][], input: string, format: "hex" | "HEX" | "base64"): [string, string] | undefined {
  let t = input.trim();
  if (!t) return undefined;
  t = t.replace(/^(?:md5|sha-?\d+(?:\/\d+)?|sha3-\d+|hmac-sha-?\d+)\s*[:=]\s*/i, "");
  const line = t.match(/^(\S+)\s+\*?\S.*$/);
  if (line && /^[0-9a-f]{32,}$/i.test(line[1])) t = line[1];
  if (format === "base64") return rows.find(([, v]) => v === t);
  const hex = t.replace(/[\s:]/g, "").toLowerCase();
  if (!/^[0-9a-f]+$/.test(hex)) return undefined;
  return rows.find(([, v]) => v.toLowerCase() === hex);
}

export const formatDigest = (bytes: Uint8Array, format: "hex" | "HEX" | "base64") =>
  format === "base64" ? bytesToBase64(bytes) : format === "HEX" ? bytesToHex(bytes).toUpperCase() : bytesToHex(bytes);
