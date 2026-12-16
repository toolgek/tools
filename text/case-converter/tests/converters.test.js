import test from "node:test";
import assert from "node:assert/strict";

import { convertCase } from "../lib/converters.js";
import { FORMATS } from "../lib/formats.js";

test("converts to every advertised format", () => {
  const expected = new Map([
    ["camelCase", "helloWorld"],
    ["PascalCase", "HelloWorld"],
    ["snake_case", "hello_world"],
    ["SCREAMING_SNAKE_CASE", "HELLO_WORLD"],
    ["kebab-case", "hello-world"],
    ["dot.case", "hello.world"],
    ["path/case", "hello/world"],
    ["Train-Case", "Hello-World"],
    ["SCREAMING-KEBAB-CASE", "HELLO-WORLD"],
    ["flatcase", "helloworld"],
    ["Title Case", "Hello World"],
    ["Sentence case", "Hello world"],
    ["lowercase", "hello world"],
    ["UPPERCASE", "HELLO WORLD"],
  ]);

  assert.deepEqual(FORMATS.map(({ id }) => id), [...expected.keys()]);
  for (const [format, result] of expected) {
    assert.equal(convertCase("Hello World", { format }), result, format);
  }
});

test("normalizes or preserves acronym tokens in supported formats", () => {
  const expected = {
    camelCase: ["parseJsonData", "parseJSONData"],
    PascalCase: ["ParseJsonData", "ParseJSONData"],
    snake_case: ["parse_json_data", "parse_JSON_data"],
    "Train-Case": ["Parse-Json-Data", "Parse-JSON-Data"],
    "Title Case": ["Parse Json Data", "Parse JSON Data"],
    "Sentence case": ["Parse json data", "Parse JSON data"],
  };

  for (const [format, [normalized, preserved]] of Object.entries(expected)) {
    assert.equal(convertCase("parseJSONData", { format }), normalized);
    assert.equal(convertCase("parseJSONData", { format, acronymMode: "preserve" }), preserved);
  }

  assert.equal(
    convertCase("APIResponse", { format: "snake_case", acronymMode: "preserve" }),
    "API_response",
  );
});

test("uses lowercase or uppercase word separators in the new formats", () => {
  const expected = new Map([
    ["dot.case", "user.profile.settings"],
    ["path/case", "user/profile/settings"],
    ["Train-Case", "User-Profile-Settings"],
    ["SCREAMING-KEBAB-CASE", "USER-PROFILE-SETTINGS"],
    ["flatcase", "userprofilesettings"],
  ]);

  for (const [format, result] of expected) {
    assert.equal(convertCase("User Profile Settings", { format }), result, format);
  }

  assert.equal(
    convertCase("parseJSONData", { format: "SCREAMING-KEBAB-CASE", acronymMode: "preserve" }),
    "PARSE-JSON-DATA",
  );
  assert.equal(
    convertCase("parseJSONData", { format: "dot.case", acronymMode: "preserve" }),
    "parse.json.data",
  );
});

test("handles Unicode letters, numbers, punctuation, and empty values", () => {
  assert.equal(convertCase("Crème brûlée", { format: "camelCase" }), "crèmeBrûlée");
  assert.equal(convertCase("γειά Σου", { format: "snake_case" }), "γειά_σου");
  assert.equal(convertCase("version2Update", { format: "snake_case" }), "version_2_update");
  assert.equal(convertCase("hello & goodbye", { format: "camelCase" }), "helloGoodbye");
  assert.equal(convertCase("12345", { format: "Title Case" }), "12345");
  assert.equal(convertCase("! 🎉 ?", { format: "camelCase" }), "");
  assert.equal(convertCase("", { format: "camelCase" }), "");
});

test("rejects unsupported formats and option values", () => {
  assert.throws(() => convertCase("hello", { format: "unsupported" }), /Unsupported case format/);
  assert.throws(() => convertCase("hello", { acronymMode: "guess" }), /Unsupported acronym mode/);
  assert.throws(() => convertCase("hello", { lineMode: "all" }), /Unsupported line mode/);
  assert.throws(() => convertCase("hello", { unexpected: true }), /Unsupported case converter option/);
});
