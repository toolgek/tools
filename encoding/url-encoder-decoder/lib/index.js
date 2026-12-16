import { encodeComponent, decodeComponent } from "./component.js";
import { encodeUri, decodeUri } from "./uri.js";
import { encodeForm, decodeForm } from "./form.js";

export function transform(input, operation = "encode", mode = "component") {
  if (operation !== "encode" && operation !== "decode") {
    throw new Error(`Unsupported operation: ${String(operation)}.`);
  }
  if (!["component", "uri", "form"].includes(mode)) {
    throw new Error(`Unsupported mode: ${String(mode)}.`);
  }

  if (mode === "component") {
    return operation === "encode"
      ? encodeComponent(input)
      : decodeComponent(input);
  }
  if (mode === "uri") {
    return operation === "encode"
      ? encodeUri(input)
      : decodeUri(input);
  }
  return operation === "encode"
    ? encodeForm(input)
    : decodeForm(input);
}
