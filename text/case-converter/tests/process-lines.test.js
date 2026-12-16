import test from "node:test";
import assert from "node:assert/strict";

import { processLines } from "../lib/process-lines.js";

test("converts one line and preserves LF and CRLF line structure", () => {
  assert.equal(processLines("Hello World"), "helloWorld");
  assert.equal(processLines("Hello World\nXMLHttpRequest"), "helloWorld\nxmlHttpRequest");
  assert.equal(processLines("Hello World\r\nXMLHttpRequest"), "helloWorld\r\nxmlHttpRequest");
});

test("preserves blank lines, line order, and leading or trailing blank lines", () => {
  assert.equal(processLines("\nFirst Line\n\nLast Line\n"), "\nfirstLine\n\nlastLine\n");
  assert.equal(processLines("First Line\r\n\r\nLast Line"), "firstLine\r\n\r\nlastLine");
});

test("combined mode treats line breaks as word boundaries", () => {
  assert.equal(
    processLines("Hello\nWorld\r\nAgain", { format: "snake_case", lineMode: "combined" }),
    "hello_world_again",
  );
});
