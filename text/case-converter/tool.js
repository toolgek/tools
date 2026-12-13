import { convertCase } from "./lib/converters.js";
import { DEFAULT_FORMAT } from "./lib/formats.js";

const tool = {
  run(input = {}) {
    const text = input.text ?? "";
    const format = input.format ?? DEFAULT_FORMAT;

    return convertCase(text, format);
  },
};

export default tool;