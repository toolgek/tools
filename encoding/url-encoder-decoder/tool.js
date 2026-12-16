import { transform } from "./lib/index.js";

function urlEncoderDecoder(text, operation, mode) {
  return transform(text, operation, mode);
}

const tool = {
  run(input = {}) {
    return urlEncoderDecoder(
      input.text ?? "",
      input.operation ?? "encode",
      input.mode ?? "component",
    );
  },
};

export default tool;