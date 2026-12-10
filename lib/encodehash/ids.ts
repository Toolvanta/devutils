// UUID v4/v7, ULID and NanoID from crypto.getRandomValues.

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const fmtUuid = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;

export const uuidv4 = (): string => crypto.randomUUID();

/** RFC 9562 UUID v7: 48-bit Unix ms, version 7, 12 random bits, variant 10, 62 random bits. */
export function uuidv7(nowMs = Date.now()): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  let ms = nowMs;
  for (let i = 5; i >= 0; i--) {
    b[i] = ms % 256;
    ms = Math.floor(ms / 256);
  }
  b[6] = 0x70 | (b[6] & 0x0f);
  b[8] = 0x80 | (b[8] & 0x3f);
  return fmtUuid(hex(b));
}

/**
 * UUID v7 factory using RFC 9562 section 6.2 Method 1: a 12-bit counter in rand_a makes IDs from
 * one generator sort in creation order even inside the same millisecond (or if the clock steps back).
 */
export function uuidv7Factory() {
  let lastMs = -1;
  let counter = 0;
  return (nowMs = Date.now()): string => {
    if (nowMs > lastMs) {
      lastMs = nowMs;
      const r = crypto.getRandomValues(new Uint8Array(2));
      counter = ((r[0] << 8) | r[1]) & 0x7ff; // start in the lower half so there is headroom to increment
    } else {
      counter++;
      if (counter > 0xfff) {
        lastMs++;
        counter = 0;
      }
    }
    const b = crypto.getRandomValues(new Uint8Array(16));
    let ms = lastMs;
    for (let i = 5; i >= 0; i--) {
      b[i] = ms % 256;
      ms = Math.floor(ms / 256);
    }
    b[6] = 0x70 | (counter >> 8);
    b[7] = counter & 0xff;
    b[8] = 0x80 | (b[8] & 0x3f);
    return fmtUuid(hex(b));
  };
}

/** Milliseconds stored in a v7 UUID. */
export const uuidv7Time = (id: string) => parseInt(id.replace(/-/g, "").slice(0, 12), 16);

export const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * ULID factory: 10 chars of time + 16 chars of randomness. Within the same ms the
 * random part is incremented, so IDs from one generator always sort in creation order.
 */
export function ulidFactory() {
  let lastMs = -1;
  let last: number[] = [];
  return (nowMs = Date.now()): string => {
    if (nowMs <= lastMs) {
      let i = 15;
      while (i >= 0 && last[i] === 31) last[i--] = 0;
      if (i < 0) throw new Error("ULID random part overflowed within one millisecond.");
      last[i]++;
    } else {
      lastMs = nowMs;
      last = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x & 31);
    }
    let t = "";
    let ms = lastMs;
    for (let i = 0; i < 10; i++) {
      t = CROCKFORD[ms % 32] + t;
      ms = Math.floor(ms / 32);
    }
    return t + last.map((x) => CROCKFORD[x]).join("");
  };
}

export const ulidTime = (id: string) => [...id.slice(0, 10).toUpperCase()].reduce((n, c) => n * 32 + CROCKFORD.indexOf(c), 0);

export const NANO_ALPHABET = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";

/** NanoID with rejection sampling (mask to the next power of two, drop out-of-range bytes): no modulo bias. */
export function nanoid(size = 21, alphabet = NANO_ALPHABET): string {
  const chars = Array.from(new Set(alphabet));
  if (chars.length < 2 || chars.length > 256) throw new Error("The alphabet needs between 2 and 256 distinct characters.");
  if (!Number.isInteger(size) || size < 1 || size > 1024) throw new Error("Length must be a whole number from 1 to 1024.");
  const mask = (2 << Math.floor(Math.log2(chars.length - 1))) - 1;
  const step = Math.ceil((1.6 * mask * size) / chars.length);
  let id = "";
  while (true) {
    const bytes = crypto.getRandomValues(new Uint8Array(step));
    for (const byte of bytes) {
      const i = byte & mask;
      if (i < chars.length) {
        id += chars[i];
        if (id.length === size) return id;
      }
    }
  }
}

export type IdKind = "uuid4" | "uuid7" | "ulid" | "nanoid";

export function generate(kind: IdKind, count: number, opts: { size?: number; alphabet?: string } = {}): string[] {
  const n = Math.min(Math.max(1, Math.floor(count)), 10000);
  const ulid = ulidFactory();
  const v7 = uuidv7Factory();
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    if (kind === "uuid4") out.push(uuidv4());
    else if (kind === "uuid7") out.push(v7());
    else if (kind === "ulid") out.push(ulid());
    else out.push(nanoid(opts.size, opts.alphabet));
  }
  return out;
}
