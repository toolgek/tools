export function validateText(input) {
  if (input === undefined || input === null) {
    return "";
  }
  if (typeof input !== "string") {
    throw new Error("Text input must be a string.");
  }

  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = input.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        throw new Error("Text contains an incomplete Unicode surrogate.");
      }
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      throw new Error("Text contains an incomplete Unicode surrogate.");
    }
  }

  return input;
}

function validatePercentEncoding(input) {
  if (/%(?![0-9A-Fa-f]{2})/.test(input)) {
    throw new Error("Text contains an invalid percent escape sequence.");
  }
}

export function encodeComponent(input) {
  const text = validateText(input);
  if (text === "") return "";

  try {
    return encodeURIComponent(text);
  } catch {
    throw new Error("Text could not be encoded as a URL component.");
  }
}

export function decodeComponent(input) {
  const text = validateText(input);
  if (text === "") return "";
  validatePercentEncoding(text);

  try {
    return decodeURIComponent(text);
  } catch {
    throw new Error("Text contains invalid percent encoding or invalid UTF-8.");
  }
}
