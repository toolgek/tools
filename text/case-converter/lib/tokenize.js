import { normalizeText } from "./normalize.js";

export function tokenize(value) {
  const normalized = normalizeText(value);

  if (!normalized) {
    return [];
  }

  return normalized.split(/\s+/);
}