import { DEFAULT_FORMAT, FORMATS } from "./formats.js";

export const DEFAULT_OPTIONS = Object.freeze({
  format: DEFAULT_FORMAT,
  acronymMode: "normalize",
  lineMode: "each",
});

const ACRONYM_MODES = Object.freeze(["normalize", "preserve"]);
const LINE_MODES = Object.freeze(["each", "combined"]);
const OPTION_NAMES = new Set(["format", "acronymMode", "lineMode"]);

function assertOption(name, value, supportedValues) {
  if (!supportedValues.includes(value)) {
    throw new Error(`Unsupported ${name}: ${value}`);
  }
}

export function resolveOptions(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("Case converter options must be an object.");
  }

  for (const name of Object.keys(options)) {
    if (!OPTION_NAMES.has(name)) {
      throw new Error(`Unsupported case converter option: ${name}`);
    }
  }

  const resolved = {
    format: options.format ?? DEFAULT_OPTIONS.format,
    acronymMode: options.acronymMode ?? DEFAULT_OPTIONS.acronymMode,
    lineMode: options.lineMode ?? DEFAULT_OPTIONS.lineMode,
  };

  assertOption("case format", resolved.format, FORMATS.map(({ id }) => id));
  assertOption("acronym mode", resolved.acronymMode, ACRONYM_MODES);
  assertOption("line mode", resolved.lineMode, LINE_MODES);

  return resolved;
}
