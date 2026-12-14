import { FORMATS } from "./formats.js";
import { resolveOptions } from "./options.js";
import { tokenize } from "./tokenize.js";

function upperFirst(value) {
  const [first, ...rest] = value;
  return first === undefined ? "" : `${first.toUpperCase()}${rest.join("")}`;
}

function lowerWord(word) {
  return word.text.toLowerCase();
}

function titleWord(word, acronymMode) {
  if (acronymMode === "preserve" && word.isAcronym) {
    return word.text.toUpperCase();
  }

  return upperFirst(lowerWord(word));
}

function preservedWord(word, acronymMode) {
  return acronymMode === "preserve" && word.isAcronym
    ? word.text.toUpperCase()
    : lowerWord(word);
}

function convertWords(words, format, acronymMode) {
  const lowerWords = words.map(lowerWord);

  switch (format.style) {
    case "camel":
      return words.map((word, index) => {
        if (acronymMode === "preserve" && word.isAcronym) {
          return word.text.toUpperCase();
        }

        return index === 0 ? lowerWords[index] : upperFirst(lowerWords[index]);
      }).join("");
    case "pascal":
      return words.map((word) => titleWord(word, acronymMode)).join("");
    case "snake":
      return words.map((word) => preservedWord(word, acronymMode)).join("_");
    case "screamingSnake":
      return lowerWords.join("_").toUpperCase();
    case "kebab":
      return lowerWords.join("-");
    case "dot":
      return lowerWords.join(".");
    case "path":
      return lowerWords.join("/");
    case "train":
      return words.map((word) => titleWord(word, acronymMode)).join("-");
    case "screamingKebab":
      return lowerWords.join("-").toUpperCase();
    case "flat":
      return lowerWords.join("");
    case "title":
      return words.map((word) => titleWord(word, acronymMode)).join(" ");
    case "sentence":
      return words.map((word, index) => {
        if (acronymMode === "preserve" && word.isAcronym) {
          return word.text.toUpperCase();
        }

        return index === 0 ? upperFirst(lowerWords[index]) : lowerWords[index];
      }).join(" ");
    case "lower":
      return lowerWords.join(" ");
    case "upper":
      return lowerWords.join(" ").toUpperCase();
    default:
      throw new Error(`Unsupported case format: ${format.id}`);
  }
}

export function convertCase(value, suppliedOptions = {}) {
  const options = resolveOptions(suppliedOptions);
  const format = FORMATS.find(({ id }) => id === options.format);

  return convertWords(tokenize(value), format, options.acronymMode).normalize("NFC");
}
