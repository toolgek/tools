import test from "node:test";
import assert from "node:assert/strict";

import { normalizeText } from "../lib/normalize.js";

test("normalizes common separators and punctuation as boundaries", () => {
  assert.equal(normalizeText(" hello_world - hello.world / hello & goodbye "), "hello world hello world hello goodbye");
  assert.equal(normalizeText("...hello,,,world!!!"), "hello world");
  assert.equal(normalizeText(""), "");
  assert.equal(normalizeText(" \t\r\n "), "");
});

test("detects camel, acronym, and number boundaries", () => {
  assert.equal(normalizeText("helloWorld"), "hello World");
  assert.equal(normalizeText("XMLHttpRequest"), "XML Http Request");
  assert.equal(normalizeText("parseJSONData"), "parse JSON Data");
  assert.equal(normalizeText("version2Update"), "version 2 Update");
  assert.equal(normalizeText("v2beta3"), "v 2 beta 3");
});

test("preserves Unicode letters and combining marks with NFC normalization", () => {
  assert.equal(normalizeText("Cafe\u0301 brûlée"), "Café brûlée");
  assert.equal(normalizeText("γειάΣου"), "γειά Σου");
  assert.equal(normalizeText("ΑΒΓΔοκιμή"), "ΑΒΓ Δοκιμή");
  assert.equal(normalizeText("漢字2026"), "漢字 2026");
});
