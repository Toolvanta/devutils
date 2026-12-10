import { test } from "node:test";
import assert from "node:assert/strict";
import { bytesToHex, utf8 } from "./encode.ts";
import { digest, findMatch, formatDigest, hmac, md5 } from "./hash.ts";
import { buildJwt, claimWarnings, decodeJwt, timeClaims, tokenState, verifyJwt } from "./jwt.ts";
import { generate, nanoid, ulidFactory, ulidTime, uuidv7, uuidv7Factory, uuidv7Time } from "./ids.ts";

test("md5 matches the RFC 1321 test suite", () => {
  const vectors: [string, string][] = [
    ["", "d41d8cd98f00b204e9800998ecf8427e"],
    ["a", "0cc175b9c0f1b6a831c399e269772661"],
    ["abc", "900150983cd24fb0d6963f7d28e17f72"],
    ["message digest", "f96b697d7cb7938d525a2f31aaf161d0"],
    ["abcdefghijklmnopqrstuvwxyz", "c3fcd3d76192e4007dfb496cca67e13b"],
    ["ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", "d174ab98d277d9f5a5611c2c9f419d9f"],
    ["1234567890".repeat(8), "57edf4a22be3c955ac49da2e2107b67a"],
  ];
  for (const [input, want] of vectors) assert.equal(bytesToHex(md5(utf8(input))), want, JSON.stringify(input));
  // Lengths around the 56-byte padding boundary.
  assert.equal(bytesToHex(md5(utf8("a".repeat(56)))), "3b0c8ac703f828b04c6c197006d17218");
  assert.equal(bytesToHex(md5(utf8("a".repeat(64)))), "014842d480b571495a4a0363793f7367");
});

test("sha family via crypto.subtle", async () => {
  assert.equal(bytesToHex(await digest("SHA-1", utf8("abc"))), "a9993e364706816aba3e25717850c26c9cd0d89d");
  assert.equal(
    bytesToHex(await digest("SHA-256", utf8("abc"))),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
  assert.equal(formatDigest(await digest("MD5", utf8("abc")), "base64"), "kAFQmDzST7DWlj99KOF/cg==");
});

test("hmac (RFC 4231 case 2)", async () => {
  const mac = await hmac("SHA-256", utf8("Jefe"), utf8("what do ya want for nothing?"));
  assert.equal(bytesToHex(mac), "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
});

test("jwt decode, verify and build", async () => {
  // jwt.io sample token, secret "your-256-bit-secret".
  const t =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
  const d = decodeJwt(t);
  assert.equal(d.header.alg, "HS256");
  assert.deepEqual(d.payload, { sub: "1234567890", name: "John Doe", iat: 1516239022 });
  assert.equal(await verifyJwt(t, "your-256-bit-secret"), true);
  assert.equal(await verifyJwt(t, "wrong"), false);
  assert.equal(timeClaims(d.payload)[0].date.toISOString(), "2018-01-18T01:30:22.000Z");

  for (const alg of ["HS256", "HS384", "HS512"] as const) {
    const built = await buildJwt(alg, '{"sub":"x","exp":100}', "s3cret");
    assert.equal(decodeJwt(built).header.alg, alg);
    assert.equal(await verifyJwt(built, "s3cret"), true);
  }
  assert.equal(tokenState({ exp: 100 }, 200_000), "expired");
  assert.equal(tokenState({ exp: 100, nbf: 50 }, 10_000), "not yet valid");
  assert.throws(() => decodeJwt("a.b"), /3 parts/);
  await assert.rejects(buildJwt("HS256", "[1]", "k"), /JSON object/);
});

test("ids: uuid v7 layout, ulid monotonic, nanoid alphabet", () => {
  const v7 = uuidv7(1700000000000);
  assert.match(v7, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(uuidv7Time(v7), 1700000000000);

  const ulid = ulidFactory();
  const ids = Array.from({ length: 50 }, () => ulid(1700000000000));
  assert.deepEqual([...ids].sort(), ids);
  assert.equal(new Set(ids).size, 50);
  assert.match(ids[0], /^[0-9A-HJKMNP-TV-Z]{26}$/);
  assert.equal(ulidTime(ids[0]), 1700000000000);

  const n = nanoid(30, "abc");
  assert.equal(n.length, 30);
  assert.match(n, /^[abc]+$/);
  assert.equal(nanoid().length, 21);
  assert.throws(() => nanoid(5, "a"), /alphabet/);
  assert.equal(generate("uuid4", 3).length, 3);
  assert.equal(generate("nanoid", 99999).length, 10000);
});

test("empty-key HMAC works and matches the RFC 2104 results", async () => {
  const empty = new Uint8Array(0);
  // Known vectors for HMAC with an empty key and empty message.
  assert.equal(bytesToHex(await hmac("SHA-256", empty, empty)), "b613679a0814d9ec772f95d778c35fc5ff1697c493715653c6c712144292c5ad");
  assert.equal(bytesToHex(await hmac("SHA-1", empty, empty)), "fbdb1d1b18aa6c08324b7d64b71fb76370690e1d");
  // Manual path must agree with WebCrypto for a non-empty key.
  const k = utf8("key");
  const m = utf8("The quick brown fox jumps over the lazy dog");
  assert.equal(bytesToHex(await hmac("SHA-256", k, m)), "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8");
});

test("findMatch: hex is case-insensitive, Base64 is exact, sha256sum lines are normalised", async () => {
  const rows: [string, string][] = [["SHA-256", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"]];
  const hex = rows[0][1];
  assert.ok(findMatch(rows, hex.toUpperCase(), "hex"));
  assert.ok(findMatch(rows, `sha256:${hex}`, "hex"));
  assert.ok(findMatch(rows, `${hex}  *abc.txt`, "hex"));
  assert.ok(findMatch(rows, hex.replace(/(..)/g, "$1:").slice(0, -1), "hex"));
  assert.equal(findMatch(rows, "deadbeef", "hex"), undefined);
  const b64: [string, string][] = [["X", "AbCd+/=="]];
  assert.ok(findMatch(b64, "AbCd+/==", "base64"));
  assert.equal(findMatch(b64, "abcd+/==", "base64"), undefined);
});

test("JWT: out-of-range exp is flagged, string exp warned, prototype alg rejected", async () => {
  const [c] = timeClaims({ exp: 99999999999999 });
  assert.equal(c.valid, false);
  assert.equal(timeClaims({ iat: 1700000000 })[0].valid, true);
  assert.equal(timeClaims({ iat: 1700000000000 })[0].looksLikeMs, true);
  assert.deepEqual(claimWarnings({ exp: "1700000000" }).length, 1);
  assert.match(tokenState({ exp: "1700000000" }, Date.now()), /wrong type/);
  assert.match(tokenState({ exp: 2e9, nbf: 1e9 }, 1.5e9 * 1000), /nbf reached/);
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  await assert.rejects(verifyJwt(`${b({ alg: "constructor" })}.${b({})}.x`, "s"), /Only HS256/);
  await assert.rejects(verifyJwt(`${b({ alg: "none" })}.${b({})}.`, "s"), /unsigned/);
  // Empty secret signs and verifies instead of throwing a DOMException.
  const t = await buildJwt("HS256", '{"a":1}', "");
  assert.equal(await verifyJwt(t, ""), true);
});

test("uuidv7 factory is strictly increasing within one millisecond", () => {
  const f = uuidv7Factory();
  const ids = Array.from({ length: 5000 }, () => f(1_700_000_000_000));
  for (let i = 1; i < ids.length; i++) assert.ok(ids[i] > ids[i - 1], `${ids[i - 1]} < ${ids[i]}`);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => id[14] === "7" && /[89ab]/.test(id[19])));
  const g = generate("uuid7", 2000);
  assert.deepEqual([...g].sort(), g);
});
