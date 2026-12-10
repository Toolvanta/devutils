import { test } from "node:test";
import assert from "node:assert/strict";
import { CASE_NAMES, CASES, caseNote, convertCase, fixCapsLock, restoreProtected, splitWords, titleCase, type TitleStyle } from "./case.ts";

test("splitWords handles acronyms, digits and separators", () => {
  assert.deepEqual(splitWords("XMLParser"), ["XML", "Parser"]);
  assert.deepEqual(splitWords("version2Beta"), ["version2", "Beta"]);
  assert.deepEqual(splitWords("hello_world-foo bar.baz"), ["hello", "world", "foo", "bar", "baz"]);
  assert.deepEqual(splitWords("  "), []);
  assert.deepEqual(splitWords("naïve café"), ["naïve", "café"]);
});

test("convertCase covers every case", () => {
  const s = "hello World foo";
  assert.equal(convertCase(s, "upper"), "HELLO WORLD FOO");
  assert.equal(convertCase(s, "lower"), "hello world foo");
  assert.equal(convertCase(s, "title"), "Hello World Foo");
  assert.equal(convertCase("HELLO. how are YOU? i am fine", "sentence"), "Hello. How are you? I am fine");
  assert.equal(convertCase("the cat AND the hat", "capitalize"), "The Cat And The Hat");
  assert.equal(convertCase(s, "camel"), "helloWorldFoo");
  assert.equal(convertCase(s, "pascal"), "HelloWorldFoo");
  assert.equal(convertCase(s, "snake"), "hello_world_foo");
  assert.equal(convertCase(s, "kebab"), "hello-world-foo");
  assert.equal(convertCase(s, "constant"), "HELLO_WORLD_FOO");
  assert.equal(convertCase(s, "dot"), "hello.world.foo");
  assert.equal(convertCase(s, "path"), "hello/world/foo");
  assert.equal(convertCase(s, "train"), "Hello-World-Foo");
  assert.equal(convertCase("abcdef", "alternating"), "aBcDeF");
  assert.equal(convertCase("Hello World", "inverse"), "hELLO wORLD");
  assert.equal(CASE_NAMES.length, Object.keys(CASES).length);
  for (const name of CASE_NAMES) assert.equal(convertCase("", name), "");
});

test("programmer cases keep acronyms, numbers, lines and emoji", () => {
  assert.equal(convertCase("XMLParser", "snake"), "xml_parser");
  assert.equal(convertCase("version2Beta", "snake"), "version2_beta");
  assert.equal(convertCase("one two\n\nthree four", "camel"), "oneTwo\n\nthreeFour");
  assert.equal(convertCase("Hello 🌍 world", "upper"), "HELLO 🌍 WORLD");
  assert.equal(convertCase("a\r\nb c", "snake"), "a\r\nb_c");
});

test("unicode: ß, Urdu and Turkish", () => {
  assert.equal(convertCase("straße", "upper"), "STRASSE");
  assert.equal(convertCase("اردو متن", "upper"), "اردو متن");
  assert.equal(convertCase("istanbul ılık", "upper", { turkish: true }), "İSTANBUL ILIK");
  assert.equal(convertCase("İSTANBUL IŞIK", "lower", { turkish: true }), "istanbul ışık");
  assert.equal(convertCase("title", "upper"), "TITLE");
  assert.match(caseNote("اردو متن") ?? "", /no letter case/);
  assert.match(caseNote("Hello اردو") ?? "", /Some letters/);
  assert.equal(caseNote("Hello"), null);
  assert.equal(caseNote("123"), null);
});

const FIXTURES: Record<TitleStyle, [string, string][]> = {
  simple: [
    ["the quick brown fox jumps over the lazy dog", "The Quick Brown Fox Jumps Over the Lazy Dog"],
    ["a tale of two cities", "A Tale of Two Cities"],
    ["what to do when you are lost", "What to Do When You Are Lost"],
    ["war and peace", "War and Peace"],
    ["how to win friends and influence people", "How to Win Friends and Influence People"],
    ["it is what it is", "It Is What It Is"],
    ["learning from mistakes: a guide", "Learning From Mistakes: A Guide"],
    ["the end of", "The End Of"],
    ["state-of-the-art design", "State-Of-The-Art Design"],
    ["rock 'n' roll", "Rock 'N' Roll"],
  ],
  ap: [
    ["the art of war", "The Art of War"],
    ["going from zero to hero", "Going From Zero to Hero"],
    ["with a little help from my friends", "With a Little Help From My Friends"],
    ["dogs and cats living together", "Dogs and Cats Living Together"],
    ["what is this about", "What Is This About"],
    ["news: a new day in town", "News: A New Day in Town"],
    ["be the change you wish to see", "Be the Change You Wish to See"],
    ["look up", "Look Up"],
    ["the road not taken", "The Road Not Taken"],
    ["up in the air", "Up in the Air"],
  ],
  apa: [
    ["the effects of sleep on memory", "The Effects of Sleep on Memory"],
    ["a study with young children", "A Study With Young Children"],
    ["learning between lines", "Learning Between Lines"],
    ["from here to there", "From Here to There"],
    ["research on self-esteem in teens", "Research on Self-Esteem in Teens"],
    ["methods: a short review", "Methods: A Short Review"],
    ["the role of play", "The Role of Play"],
    ["trust and betrayal", "Trust and Betrayal"],
    ["why we sleep", "Why We Sleep"],
    ["working within limits", "Working Within Limits"],
  ],
  chicago: [
    ["the lord of the rings", "The Lord of the Rings"],
    ["a farewell to arms", "A Farewell to Arms"],
    ["notes from underground", "Notes from Underground"],
    ["walking through the valley", "Walking through the Valley"],
    ["the heart is a lonely hunter", "The Heart Is a Lonely Hunter"],
    ["on the road", "On the Road"],
    ["gone with the wind", "Gone with the Wind"],
    ["life after death", "Life after Death"],
    ["death: the final frontier", "Death: The Final Frontier"],
    ["to be or not to be", "To Be or Not to Be"],
  ],
  mla: [
    ["the sound and the fury", "The Sound and the Fury"],
    ["a man without a country", "A Man without a Country"],
    ["into the wild", "Into the Wild"],
    ["pride and prejudice", "Pride and Prejudice"],
    ["the catcher in the rye", "The Catcher in the Rye"],
    ["beyond good and evil", "Beyond Good and Evil"],
    ["the man in the high castle", "The Man in the High Castle"],
    ["voices from within", "Voices from Within"],
    ["what we talk about when we talk about love", "What We Talk about When We Talk about Love"],
    ["where to go from here", "Where to Go from Here"],
  ],
};

for (const style of Object.keys(FIXTURES) as TitleStyle[]) {
  test(`titleCase ${style} fixtures`, () => {
    for (const [input, want] of FIXTURES[style]) assert.equal(titleCase(input, style), want, `${style}: ${input}`);
  });
}

test("titleCase edge rules", () => {
  assert.equal(titleCase("self-driving and the of", "chicago"), "Self-Driving and the Of");
  assert.equal(titleCase('"the end" of days', "simple"), '"The End" of Days');
  assert.equal(titleCase("first line\nthe second of", "simple"), "First Line\nThe Second Of");
  assert.equal(titleCase("first line of\nthe second of", "simple", { perLine: false }), "First Line of\nthe Second Of");
  assert.equal(titleCase("a  b", "simple"), "A  B");
  assert.equal(titleCase("", "ap"), "");
});

test("protected words, links and mixed case", () => {
  assert.equal(titleCase("my iphone and ebay stuff", "simple"), "My Iphone and Ebay Stuff");
  assert.equal(titleCase("my iphone and nasa", "simple", { protectedWords: ["iPhone", "NASA"] }), "My iPhone and NASA");
  assert.equal(titleCase("visit https://Example.com/Foo or me@Site.org today", "simple"), "Visit https://Example.com/Foo or me@Site.org Today");
  assert.equal(titleCase("my iPhone is eBay", "simple"), "My iPhone Is eBay");
  assert.equal(titleCase("my iPhone is eBay", "simple", { keepMixedCase: false }), "My Iphone Is Ebay");
  assert.equal(restoreProtected("mcdonald and NASA", ["McDonald", "nasa"]), "McDonald and nasa");
  assert.equal(restoreProtected("abc", []), "abc");
  assert.equal(convertCase("MCDONALD'S IS HERE. NASA", "sentence", { protectedWords: ["McDonald", "NASA"] }), "McDonald's is here. NASA");
});

test("fixCapsLock", () => {
  assert.equal(fixCapsLock("cAPS lOCK"), "Caps Lock");
  assert.equal(fixCapsLock("tHIS IS WRONG"), "This is wrong");
  assert.equal(fixCapsLock("Hello cAPS"), "Hello Caps");
  assert.equal(fixCapsLock("Normal text"), "Normal text");
  assert.equal(fixCapsLock("ALL CAPS"), "ALL CAPS");
  assert.equal(fixCapsLock("tHIS\r\nnormal"), "This\r\nnormal");
});
