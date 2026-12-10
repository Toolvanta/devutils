import test from "node:test";
import assert from "node:assert/strict";
import { flagValue, parseChoice, parseFlag, parseInt2, parseSet, parseWordList, stringifySet, toggleInSet } from "./params.ts";

test("flags", () => {
  assert.equal(parseFlag("1"), true);
  assert.equal(parseFlag("0"), false);
  assert.equal(parseFlag(undefined), false);
  assert.equal(flagValue(true), "1");
});

test("parseInt2 clamps and falls back", () => {
  assert.equal(parseInt2("5", 1, 0, 10), 5);
  assert.equal(parseInt2("99", 1, 0, 10), 10);
  assert.equal(parseInt2("-4", 1, 0, 10), 0);
  assert.equal(parseInt2("abc", 3, 0, 10), 3);
  assert.equal(parseInt2("", 3, 0, 10), 3);
  assert.equal(parseInt2("2.9", 3, 0, 10), 2);
});

test("parseChoice", () => {
  assert.equal(parseChoice("b", ["a", "b"] as const, "a"), "b");
  assert.equal(parseChoice("zzz", ["a", "b"] as const, "a"), "a");
});

test("sets round trip", () => {
  assert.deepEqual([...parseSet("a,b")], ["a", "b"]);
  assert.equal(stringifySet(new Set(["b", "a"])), "a,b");
  assert.equal(toggleInSet("a", "b", true), "a,b");
  assert.equal(toggleInSet("a,b", "a", false), "b");
  assert.equal(toggleInSet("", "a", false), "-");
  assert.equal(toggleInSet("a", "a", false), "-");
  assert.deepEqual([...parseSet("-")], []);
});

test("parseWordList", () => {
  assert.deepEqual(parseWordList("iPhone, NASA;\n McDonald ,,"), ["iPhone", "NASA", "McDonald"]);
  assert.deepEqual(parseWordList(""), []);
});
