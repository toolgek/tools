import { validateText } from "./component.js";

function validatePercentEncoding(input) {
  if (/%(?![0-9A-Fa-f]{2})/.test(input)) {
    throw new Error("Text contains an invalid percent escape sequence.");
  }
}

export function encodeUri(input) {
  const text = validateText(input);
  if (text === "") return "";

  try {
    return encodeURI(text);
  } catch {
    throw new Error("Text could not be encoded as a URI.");
  }
}

export function decodeUri(input) {
  const text = validateText(input);
  if (text === "") return "";
  validatePercentEncoding(text);

  try {
    return decodeURI(text);
  } catch {
    throw new Error("Text contains invalid percent encoding or invalid UTF-8.");
  }
}
