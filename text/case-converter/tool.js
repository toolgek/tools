import { DEFAULT_OPTIONS } from "./lib/options.js";
import { processLines } from "./lib/process-lines.js";

function caseConverter(text, format, acronymMode, lineMode) {
  const options = {
    format: format ?? DEFAULT_OPTIONS.format,
    acronymMode: acronymMode ?? DEFAULT_OPTIONS.acronymMode,
    lineMode: lineMode ?? DEFAULT_OPTIONS.lineMode,
  };

  return processLines(text, options);
}

const tool = {
  run(input = {}) {
    return caseConverter(
      input.text ?? "",
      input.format,
      input.acronymMode,
      input.lineMode,
    );
  },
};

export default tool;