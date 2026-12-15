// Imports are optional for modular packages using internal libraries.
// They use the following shape: import { VALUE } from "./lib/value.js";
// Add as many as needed to organize complicated logic.
// Use tool.js for entry and coordination when using modularization.
import { exampleImport} from "./lib/example-logic.js";
import { EXAMPLE_VALUE } from "./lib/example-value.js";

// Tool-specific logic lives in a single named function.
// Name it in camelCase after the tool (e.g. camelCase, slugify, numberBase).
// Add further helper functions and constants above it as needed.
function toolName(value /*, ...options */) {
  // Implement the tool logic here.
  return value;
}

// Tool contract: a default-exported object with a run(input) method.
// - `input` defaults to {} so run() never throws on missing input.
// - Each field in `input` matches an input id declared in manifest.json.
// - Missing values fall back with `??` (empty string or a documented default).
// - run() only maps input to the function and returns the result;
//   throw an Error with a user-facing message for invalid input.
const tool = {
  run(input = {}) {
    return toolName(input.inputId ?? "");
  },
};

export default tool;