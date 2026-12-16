import { normalizeText } from "./normalize.js";

export function tokenize(value) {
  const normalized = normalizeText(value);

  if (!normalized) {
    return [];
  }

  return Array.from(normalized.matchAll(/[\p{L}\p{M}\p{N}]+/gu), ([text]) => ({
    text,
    isAcronym: /^(?:\p{Lu}\p{M}*){2,}$/u.test(text),
  }));
}