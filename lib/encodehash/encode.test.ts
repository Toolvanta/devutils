import { test } from "node:test";
import assert from "node:assert/strict";
import {
  base64Decode, base64Encode, basicAuth, binaryDecode, binaryEncode, CODECS, decodeBasicAuth, hexDecode, hexEncode,
  htmlDecode, htmlEncode, unicodeEscape, unicodeUnescape, urlDecode, urlEncode,
} from "./encode.ts";

test("base64 handles UTF-8 and URL-safe output", () => {
  assert.equal(base64Encode("hello"), "aGVsbG8=");
  assert.equal(base64Encode("héllo ✓"), "aMOpbGxvIOKckw==");
  assert.equal(base64Decode("aMOpbGxvIOKckw=="), "héllo ✓");
  assert.equal(base64Encode("??>", true), "Pz8-");
  assert.equal(base64Decode("Pz8-"), "??>");
  assert.equal(base64Decode("aGVsbG8"), "hello");
  assert.throws(() => base64Decode("abc$"), /Not valid Base64/);
  assert.throws(() => base64Decode("a"), /length/);
  assert.throws(() => base64Decode("/w=="), /UTF-8/);
});

test("url encode component vs full", () => {
  assert.equal(urlEncode("a b&c/d", "component"), "a%20b%26c%2Fd");
  assert.equal(urlEncode("https://x.com/a b?q=1&r=ü", "full"), "https://x.com/a%20b?q=1&r=%C3%BC");
  assert.equal(urlDecode("a+b%20c", "component", true), "a b c");
  assert.throws(() => urlDecode("%E0%A4%A", "component"), /Not valid URL/);
});

test("html entities", () => {
  assert.equal(htmlEncode(`<a href="x">Tom & 'Jerry'</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;");
  assert.equal(htmlEncode("é😀", true), "&#xE9;&#x1F600;");
  assert.equal(htmlDecode("&lt;b&gt; &copy; &#169; &#xA9; &#x1F600; &bogus;"), "<b> © © © 😀 &bogus;");
});

test("unicode escapes", () => {
  assert.equal(unicodeEscape("a😀é", "u4"), "a\\uD83D\\uDE00\\u00E9");
  assert.equal(unicodeEscape("a😀", "braces"), "a\\u{1F600}");
  assert.equal(unicodeUnescape("a\\uD83D\\uDE00\\u00e9\\u{1F600}\\x41"), "a😀é😀A");
  assert.throws(() => unicodeUnescape("\\u{110000}"), /beyond/);
});

test("hex and binary", () => {
  assert.equal(hexEncode("Hi✓"), "48 69 e2 9c 93");
  assert.equal(hexDecode("0x48 0x69"), "Hi");
  assert.throws(() => hexDecode("abc"), /even/);
  assert.equal(binaryEncode("A"), "01000001");
  assert.equal(binaryDecode("01000001 01000010"), "AB");
  assert.throws(() => binaryDecode("0102"), /only 0 and 1/);
});

test("every codec round-trips", () => {
  const sample = "Hello, wörld! <tag> & 😀 ?a=1";
  for (const c of CODECS) assert.equal(c.decode(c.encode(sample)), sample, c.label);
});

test("basic auth header", () => {
  assert.equal(basicAuth("Aladdin", "open sesame"), "Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ==");
  assert.deepEqual(decodeBasicAuth("Authorization: Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ=="), { user: "Aladdin", pass: "open sesame" });
  assert.deepEqual(decodeBasicAuth(basicAuth("tëst", "p:ss")), { user: "tëst", pass: "p:ss" });
  assert.throws(() => basicAuth("a:b", "x"), /colon/);
});

test("component URL decode keeps +, form decode turns it into a space", () => {
  const c = CODECS.find((x) => x.id === "urlc")!;
  const f = CODECS.find((x) => x.id === "urlform")!;
  assert.equal(c.decode("a+b%20c"), "a+b c");
  assert.equal(f.decode("a+b%20c"), "a b c");
});

test("base64 rejects mixed alphabets", () => {
  assert.throws(() => base64Decode("ab+_"), /mixes/);
  assert.equal(base64Decode("Pz8-"), "??>");
});

test("html decode: legacy entities, numeric edge cases", () => {
  assert.equal(htmlDecode("&copy 2024 &amp x"), "© 2024 & x");
  assert.equal(htmlDecode("&bogus &hellip"), "&bogus &hellip");
  assert.equal(htmlDecode("&#150;"), "–");
  assert.equal(htmlDecode("&#0;&#xD800;"), "\uFFFD\uFFFD");
  assert.equal(htmlDecode("&constructor;"), "&constructor;");
});

test("unicode unescape is escape-aware and rejects lone surrogates", () => {
  const B = String.fromCharCode(92);
  assert.equal(unicodeUnescape(B + B + "u0041"), B + B + "u0041");
  assert.equal(unicodeUnescape(B + "u0041"), "A");
  assert.throws(() => unicodeUnescape(B + "uD800"), /lone surrogate/);
  assert.equal(unicodeUnescape(B + "uD83D" + B + "uDE00"), String.fromCodePoint(0x1f600));
});

test("decodeBasicAuth with no credentials gives a clear message", () => {
  assert.throws(() => decodeBasicAuth("Basic"), /no credentials/);
  assert.deepEqual(decodeBasicAuth("Basic dXNlcjpwYXNz"), { user: "user", pass: "pass" });
});
