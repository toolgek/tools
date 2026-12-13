import { tokenize } from "./tokenize.js";
import { FORMATS } from "./formats.js";

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function lower(words) {
  return words.map(word => word.toLowerCase());
}

const converters = {
  camelCase(words) {
    return lower(words)
      .map((word, index) =>
        index === 0 ? word : capitalize(word)
      )
      .join("");
  },

  PascalCase(words) {
    return lower(words)
      .map(capitalize)
      .join("");
  },

  snake_case(words) {
    return lower(words).join("_");
  },

  SCREAMING_SNAKE_CASE(words) {
    return lower(words)
      .join("_")
      .toUpperCase();
  },

  "kebab-case"(words) {
    return lower(words).join("-");
  },

  "Title Case"(words) {
    return lower(words)
      .map(capitalize)
      .join(" ");
  },

  "Sentence case"(words) {
    const sentence = lower(words).join(" ");

    return capitalize(sentence);
  },

  lowercase(words) {
    return lower(words).join(" ");
  },

  UPPERCASE(words) {
    return lower(words)
      .join(" ")
      .toUpperCase();
  },
};

export function convertCase(value, format) {
  if (!FORMATS.includes(format)) {
    throw new Error(`Unsupported case format: ${format}`);
  }

  const words = tokenize(value);

  return converters[format](words);
}