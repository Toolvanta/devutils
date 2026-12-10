// Pure encode/decode helpers. Every decoder throws an Error with a readable message on bad input.

const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });

export const utf8 = (s: string): Uint8Array => enc.encode(s);
export function fromUtf8(bytes: Uint8Array): string {
  try {
    return dec.decode(bytes);
  } catch {
    throw new Error("The decoded bytes are not valid UTF-8 text.");
  }
}

export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const b64 = btoa(bin);
  return urlSafe ? b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : b64;
}

/** Accepts standard or URL-safe Base64, with or without padding, ignoring whitespace. */
export function base64ToBytes(text: string): Uint8Array {
  let s = text.replace(/\s+/g, "");
  if (/[+/]/.test(s) && /[-_]/.test(s)) throw new Error("Not valid Base64: it mixes the standard (+ /) and URL-safe (- _) alphabets.");
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s))
    throw new Error("Not valid Base64: only A–Z, a–z, 0–9, + / (or - _) and = padding are allowed.");
  s = s.replace(/=+$/, "");
  if (s.length % 4 === 1) throw new Error("Not valid Base64: the length is wrong (a character is missing or extra).");
  s += "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export const base64Encode = (s: string, urlSafe = false) => bytesToBase64(utf8(s), urlSafe);
export const base64Decode = (s: string) => fromUtf8(base64ToBytes(s));

export function urlEncode(s: string, mode: "component" | "full"): string {
  try {
    return mode === "component" ? encodeURIComponent(s) : encodeURI(s);
  } catch {
    throw new Error("The text contains a lone surrogate character that cannot be URL-encoded.");
  }
}
export function urlDecode(s: string, mode: "component" | "full", plusAsSpace = false): string {
  const t = plusAsSpace ? s.replace(/\+/g, " ") : s;
  try {
    return mode === "component" ? decodeURIComponent(t) : decodeURI(t);
  } catch {
    throw new Error("Not valid URL encoding: each % must be followed by two hex digits that form valid UTF-8.");
  }
}

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™",
  hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", euro: "€",
  pound: "£", yen: "¥", cent: "¢", deg: "°", times: "×", divide: "÷", plusmn: "±", sect: "§", para: "¶",
  middot: "·", laquo: "«", raquo: "»", bull: "•",
};

/** Escapes & < > " ' ; with `all`, also every non-ASCII character as &#x...; */
export function htmlEncode(s: string, all = false): string {
  const out = s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  if (!all) return out;
  return Array.from(out, (c) => {
    const cp = c.codePointAt(0)!;
    return cp > 126 ? `&#x${cp.toString(16).toUpperCase()};` : c;
  }).join("");
}
// Windows-1252 code points for &#128; to &#159; (browsers remap these numeric references).
const CP1252 = [
  0x20ac, 0x81, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6, 0x2030, 0x160, 0x2039, 0x152, 0x8d, 0x17d, 0x8f,
  0x90, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x2dc, 0x2122, 0x161, 0x203a, 0x153, 0x9d, 0x17e, 0x178,
];
// Entities browsers also decode without the trailing semicolon.
const LEGACY = new Set(["amp", "lt", "gt", "quot", "nbsp", "copy", "reg"]);

function numericRef(cp: number): string | null {
  if (!Number.isFinite(cp) || cp > 0x10ffff) return null;
  if (cp === 0 || (cp >= 0xd800 && cp <= 0xdfff)) return "\uFFFD";
  if (cp >= 128 && cp <= 159) return String.fromCodePoint(CP1252[cp - 128]);
  return String.fromCodePoint(cp);
}

export function htmlDecode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*)(;?)/gi, (m, body: string, semi: string) => {
    if (body[0] === "#") {
      if (!semi) return m;
      const cp = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return numericRef(cp) ?? m;
    }
    if (!Object.hasOwn(NAMED, body)) return m;
    if (!semi && !LEGACY.has(body)) return m;
    return NAMED[body];
  });
}

/** Characters to \uXXXX (UTF-16 units, surrogate pairs) or \u{...} (code points). ASCII is kept unless asked. */
export function unicodeEscape(s: string, style: "u4" | "braces", escapeAscii = false): string {
  return Array.from(s, (c) => {
    const cp = c.codePointAt(0)!;
    if (cp < 128 && !escapeAscii) return c;
    if (style === "braces") return `\\u{${cp.toString(16).toUpperCase()}}`;
    let out = "";
    for (let i = 0; i < c.length; i++) out += "\\u" + c.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0");
    return out;
  }).join("");
}
export function unicodeUnescape(s: string): string {
  // An escaped backslash (\\) is consumed first so that \\u0041 stays literal text.
  const out = s.replace(/\\\\|\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})/g, (m, br, u4, x2) => {
    if (m === "\\\\") return m;
    if (br) {
      const cp = parseInt(br, 16);
      if (cp > 0x10ffff) throw new Error(`\\u{${br}} is beyond the last Unicode code point (10FFFF).`);
      return String.fromCodePoint(cp);
    }
    return String.fromCharCode(parseInt(u4 ?? x2, 16));
  });
  if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(out))
    throw new Error("The escapes produce a lone surrogate (a \\uD800-\\uDFFF half without its pair), which is not valid text.");
  return out;
}

export function bytesToHex(bytes: Uint8Array, sep = ""): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(sep);
}
export const hexEncode = (s: string, sep = " ") => bytesToHex(utf8(s), sep);
export function hexToBytes(text: string): Uint8Array {
  const s = text.replace(/0x/gi, "").replace(/[\s:,-]/g, "");
  if (!/^[0-9a-fA-F]*$/.test(s)) throw new Error("Not valid hex: only 0–9 and a–f are allowed.");
  if (s.length % 2) throw new Error("Not valid hex: needs an even number of digits (two per byte).");
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}
export const hexDecode = (s: string) => fromUtf8(hexToBytes(s));

export function binaryEncode(s: string): string {
  return Array.from(utf8(s), (b) => b.toString(2).padStart(8, "0")).join(" ");
}
export function binaryDecode(text: string): string {
  const s = text.replace(/\s+/g, "");
  if (!/^[01]*$/.test(s)) throw new Error("Not valid binary: only 0 and 1 are allowed.");
  if (s.length % 8) throw new Error("Not valid binary: needs groups of 8 bits per byte.");
  const out = new Uint8Array(s.length / 8);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 8, i * 8 + 8), 2);
  return fromUtf8(out);
}

export type Codec = { id: string; label: string; encode: (s: string) => string; decode: (s: string) => string };

export const CODECS: Codec[] = [
  { id: "b64", label: "Base64", encode: (s) => base64Encode(s), decode: base64Decode },
  { id: "b64url", label: "Base64 (URL-safe)", encode: (s) => base64Encode(s, true), decode: base64Decode },
  { id: "urlc", label: "URL (component)", encode: (s) => urlEncode(s, "component"), decode: (s) => urlDecode(s, "component") },
  { id: "urlform", label: "URL (form / query, + = space)", encode: (s) => urlEncode(s, "component").replace(/%20/g, "+"), decode: (s) => urlDecode(s, "component", true) },
  { id: "urlf", label: "URL (full URL)", encode: (s) => urlEncode(s, "full"), decode: (s) => urlDecode(s, "full") },
  { id: "html", label: "HTML entities", encode: (s) => htmlEncode(s), decode: htmlDecode },
  { id: "htmlall", label: "HTML entities (all non-ASCII)", encode: (s) => htmlEncode(s, true), decode: htmlDecode },
  { id: "u4", label: "Unicode escapes \\uXXXX", encode: (s) => unicodeEscape(s, "u4"), decode: unicodeUnescape },
  { id: "ubr", label: "Unicode escapes \\u{…}", encode: (s) => unicodeEscape(s, "braces"), decode: unicodeUnescape },
  { id: "hex", label: "Hex (UTF-8 bytes)", encode: (s) => hexEncode(s), decode: hexDecode },
  { id: "bin", label: "Binary (UTF-8 bytes)", encode: binaryEncode, decode: binaryDecode },
];

/** "Basic …" value for user:pass, UTF-8 encoded (RFC 7617). */
export function basicAuth(user: string, pass: string): string {
  if (user.includes(":")) throw new Error("The username cannot contain a colon (:) because Basic auth uses it as the separator.");
  return "Basic " + base64Encode(`${user}:${pass}`);
}
export function decodeBasicAuth(header: string): { user: string; pass: string } {
  const m = header
    .trim()
    .replace(/^authorization:\s*/i, "")
    .match(/^(?:basic\s*)?(\S*)$/i);
  if (!m) throw new Error('Paste a header like "Authorization: Basic dXNlcjpwYXNz" or just the Base64 part.');
  if (!m[1]) throw new Error('There are no credentials after "Basic".');
  const text = base64Decode(m[1]);
  const i = text.indexOf(":");
  if (i < 0) throw new Error("The decoded text has no colon, so it is not user:password.");
  return { user: text.slice(0, i), pass: text.slice(i + 1) };
}
