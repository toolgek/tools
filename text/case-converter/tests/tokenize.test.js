import test from "node:test";
import assert from "node:assert/strict";

import { tokenize } from "../lib/tokenize.js";

function words(value) {
  return tokenize(value).map(({ text }) => text);
}

test("tokenizes ordinary, PascalCase, and camelCase words", () => {
  assert.deepEqual(words("hello world"), ["hello", "world"]);
  assert.deepEqual(words("HelloWorld"), ["Hello", "World"]);
  assert.deepEqual(words("helloWorld"), ["hello", "World"]);
});

test("identifies acronym tokens between regular words", () => {
  assert.deepEqual(tokenize("parseJSONData"), [
    { text: "parse", isAcronym: false },
    { text: "JSON", isAcronym: true },
    { text: "Data", isAcronym: false },
  ]);
  assert.deepEqual(tokenize("XMLHttpRequest").map(({ text, isAcronym }) => [text, isAcronym]), [
    ["XML", true],
    ["Http", false],
    ["Request", false],
  ]);
});

test("keeps numbers together and ignores repeated separators", () => {
  assert.deepEqual(words("version2Update"), ["version", "2", "Update"]);
  assert.deepEqual(words("v2026beta"), ["v", "2026", "beta"]);
  assert.deepEqual(words("__--hello...world__"), ["hello", "world"]);
  assert.deepEqual(tokenize("!!!"), []);
});

test("keeps combining marks attached to uppercase acronym letters", () => {
  assert.deepEqual(tokenize("A\u0338BC"), [
    { text: "A\u0338BC", isAcronym: true },
  ]);
});
