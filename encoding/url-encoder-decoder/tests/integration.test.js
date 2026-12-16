import test from "node:test";
import assert from "node:assert/strict";

import tool from "../tool.js";
import { transform } from "../lib/index.js";

test("supports all six operation and mode combinations", () => {
  assert.equal(tool.run({ text: "hello world", operation: "encode", mode: "component" }), "hello%20world");
  assert.equal(tool.run({ text: "hello%20world", operation: "decode", mode: "component" }), "hello world");
  assert.equal(tool.run({ text: "https://example.com/a b", operation: "encode", mode: "uri" }), "https://example.com/a%20b");
  assert.equal(tool.run({ text: "https://example.com/a%20b", operation: "decode", mode: "uri" }), "https://example.com/a b");
  assert.equal(tool.run({ text: "hello world", operation: "encode", mode: "form" }), "hello+world");
  assert.equal(tool.run({ text: "hello+world", operation: "decode", mode: "form" }), "hello world");
});

test("handles reserved characters, Unicode, and repeated encoding", () => {
  assert.equal(tool.run({ text: "a&b=c", operation: "encode", mode: "component" }), "a%26b%3Dc");
  assert.equal(tool.run({ text: "a&b=c", operation: "encode", mode: "form" }), "a%26b%3Dc");
  assert.equal(tool.run({ text: "https://example.com/a?x=1&y=2#part", operation: "encode", mode: "uri" }), "https://example.com/a?x=1&y=2#part");
  assert.equal(tool.run({ text: "café 日本語", operation: "encode", mode: "component" }), "caf%C3%A9%20%E6%97%A5%E6%9C%AC%E8%AA%9E");
  assert.equal(tool.run({ text: "Hello 世界", operation: "encode", mode: "form" }), "Hello+%E4%B8%96%E7%95%8C");
  assert.equal(tool.run({ text: "hello%20world", operation: "encode", mode: "component" }), "hello%2520world");
});

test("handles literal plus and percent in form mode", () => {
  assert.equal(tool.run({ text: "a+b", operation: "encode", mode: "form" }), "a%2Bb");
  assert.equal(tool.run({ text: "a%2Bb", operation: "decode", mode: "form" }), "a+b");
  assert.equal(tool.run({ text: "100%", operation: "encode", mode: "form" }), "100%25");
  assert.equal(tool.run({ text: "100%25", operation: "decode", mode: "form" }), "100%");
});

test("distinguishes component and URI reserved-character decoding", () => {
  assert.equal(tool.run({ text: "%2F", operation: "decode", mode: "component" }), "/");
  assert.equal(tool.run({ text: "%2F", operation: "decode", mode: "uri" }), "%2F");
  assert.equal(tool.run({ text: "%3A%2F%3F%26%3D%23", operation: "decode", mode: "component" }), ":/?&=#");
});

test("rejects malformed and unsupported input predictably", () => {
  assert.equal(tool.run(), "");
  assert.equal(tool.run({}), "");
  assert.equal(tool.run({ text: "" }), "");
  assert.throws(() => tool.run({ text: "%ZZ", operation: "decode", mode: "component" }), /invalid percent escape/i);
  assert.throws(() => tool.run({ text: "%2", operation: "decode", mode: "uri" }), /invalid percent escape/i);
  assert.throws(() => tool.run({ text: "%E0%A4%A", operation: "decode", mode: "component" }), /invalid percent escape/i);
  assert.throws(() => tool.run({ text: "%FF", operation: "decode", mode: "component" }), /UTF-8/i);
  assert.throws(() => tool.run({ text: "hello", operation: "replace", mode: "component" }), /Unsupported operation/);
  assert.throws(() => tool.run({ text: "hello", operation: "encode", mode: "unknown" }), /Unsupported mode/);
  assert.throws(() => tool.run({ text: 42 }), /string/i);
  assert.throws(() => transform("\ud800", "encode", "component"), /surrogate/i);
});

test("does not mutate input", () => {
  const input = Object.freeze({ text: "hello world", operation: "encode", mode: "component" });
  assert.equal(tool.run(input), "hello%20world");
  assert.deepEqual(input, { text: "hello world", operation: "encode", mode: "component" });
});
