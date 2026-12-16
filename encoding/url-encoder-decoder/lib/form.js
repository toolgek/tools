import { validateText } from "./component.js";

function validatePercentEncoding(input) {
  if (/%(?![0-9A-Fa-f]{2})/.test(input)) {
    throw new Error("Text contains an invalid percent escape sequence.");
  }
}

export function encodeForm(input) {
  const text = validateText(input);
  if (text === "") return "";

  const params = new URLSearchParams();
  params.set("value", text);
  return params.toString().slice("value=".length);
}

export function decodeForm(input) {
  const text = validateText(input);
  if (text === "") return "";
  validatePercentEncoding(text);

  try {
    decodeURIComponent(text.replace(/\+/g, " "));
  } catch {
    throw new Error("Text contains invalid percent encoding or invalid UTF-8.");
  }

  const params = new URLSearchParams(`value=${text}`);
  return params.get("value") ?? "";
}
