import { convertCase } from "./converters.js";
import { resolveOptions } from "./options.js";

export function processLines(value, suppliedOptions = {}) {
  const text = String(value ?? "");
  const options = resolveOptions(suppliedOptions);

  if (options.lineMode === "combined") {
    return convertCase(text.replace(/\r\n|\r|\n/gu, " "), options);
  }

  return text
    .split(/(\r\n|\r|\n)/gu)
    .map((part, index) => (index % 2 === 0 ? convertCase(part, options) : part))
    .join("");
}
