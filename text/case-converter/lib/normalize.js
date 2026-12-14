export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/(\p{Lu}\p{M}*)(\p{Lu}\p{M}*\p{Ll})/gu, "$1 $2")
    .replace(/([\p{Ll}\p{N}]\p{M}*)(\p{Lu})/gu, "$1 $2")
    .replace(/([\p{L}\p{M}])(\p{N})/gu, "$1 $2")
    .replace(/(\p{N})([\p{L}\p{M}])/gu, "$1 $2")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}
