import test from "node:test";
import assert from "node:assert/strict";

import { convertCase } from "../lib/converters.js";

test("converts to camelCase", () => {
  assert.equal(
    convertCase("Hello World", "camelCase"),
    "helloWorld"
  );
});

test("converts to PascalCase", () => {
  assert.equal(
    convertCase("hello world", "PascalCase"),
    "HelloWorld"
  );
});

test("converts to snake_case", () => {
  assert.equal(
    convertCase("Hello World", "snake_case"),
    "hello_world"
  );
});

test("converts to SCREAMING_SNAKE_CASE", () => {
  assert.equal(
    convertCase("hello world", "SCREAMING_SNAKE_CASE"),
    "HELLO_WORLD"
  );
});

test("converts to kebab-case", () => {
  assert.equal(
    convertCase("Hello World", "kebab-case"),
    "hello-world"
  );
});

test("handles existing camelCase boundaries", () => {
  assert.equal(
    convertCase("helloWorldExample", "snake_case"),
    "hello_world_example"
  );
});

test("handles acronym boundaries", () => {
  assert.equal(
    convertCase("XMLHttpRequest", "snake_case"),
    "xml_http_request"
  );
});

test("handles empty input", () => {
  assert.equal(
    convertCase("", "camelCase"),
    ""
  );
});

test("rejects unsupported formats", () => {
  assert.throws(
    () => convertCase("hello world", "unsupported"),
    /Unsupported case format/
  );
});