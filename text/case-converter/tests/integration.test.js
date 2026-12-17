import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { DEFAULT_OPTIONS } from "../lib/options.js";
import { FORMATS } from "../lib/formats.js";
import tool from "../tool.js";

const manifest = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url), "utf8"));

test("public run uses documented defaults and supports every manifest format", () => {
  assert.deepEqual(DEFAULT_OPTIONS, {
    format: "camelCase",
    acronymMode: "normalize",
    lineMode: "each",
  });
  assert.equal(tool.run({ text: "Hello World" }), "helloWorld");

  const selector = manifest.ui.actions.find(({ id }) => id === "format");
  assert.deepEqual(selector.options.map(({ value }) => value), FORMATS.map(({ id }) => id));
  for (const { id } of FORMATS) {
    assert.equal(tool.run({ text: "Hello World", format: id }), {
      camelCase: "helloWorld",
      PascalCase: "HelloWorld",
      snake_case: "hello_world",
      SCREAMING_SNAKE_CASE: "HELLO_WORLD",
      "kebab-case": "hello-world",
      "dot.case": "hello.world",
      "path/case": "hello/world",
      "Train-Case": "Hello-World",
      "SCREAMING-KEBAB-CASE": "HELLO-WORLD",
      flatcase: "helloworld",
      "Title Case": "Hello World",
      "Sentence case": "Hello world",
      lowercase: "hello world",
      UPPERCASE: "HELLO WORLD",
    }[id]);
  }
});

test("manifest selectors map to options consumed by the public entry point", () => {
  const selectors = manifest.ui.actions.filter(({ component }) =>
    component === "selector" || component === "search-selector");
  assert.deepEqual(selectors.map(({ id }) => id), ["format", "acronymMode", "lineMode"]);

  const acronymSelector = selectors.find(({ id }) => id === "acronymMode");
  assert.deepEqual(acronymSelector.options.map(({ value }) => value), ["normalize", "preserve"]);
  assert.equal(tool.run({ text: "APIResponse", format: "snake_case", acronymMode: "preserve" }), "API_response");

  const lineSelector = selectors.find(({ id }) => id === "lineMode");
  assert.deepEqual(lineSelector.options.map(({ value }) => value), ["each", "combined"]);
  assert.equal(tool.run({ text: "Hello\nWorld", format: "snake_case", lineMode: "combined" }), "hello_world");
});

test("public run rejects invalid options and handles empty input", () => {
  assert.equal(tool.run(), "");
  assert.equal(tool.run({ text: "" }), "");
  assert.throws(() => tool.run({ text: "hello", format: "invalid" }), /Unsupported case format/);
  assert.throws(() => tool.run({ text: "hello", acronymMode: "invalid" }), /Unsupported acronym mode/);
  assert.throws(() => tool.run({ text: "hello", lineMode: "invalid" }), /Unsupported line mode/);
});
