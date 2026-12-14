export const FORMATS = Object.freeze([
  Object.freeze({ id: "camelCase", labelKey: "actions.camelCase", style: "camel" }),
  Object.freeze({ id: "PascalCase", labelKey: "actions.pascalCase", style: "pascal" }),
  Object.freeze({ id: "snake_case", labelKey: "actions.snakeCase", style: "snake" }),
  Object.freeze({ id: "SCREAMING_SNAKE_CASE", labelKey: "actions.screamingSnakeCase", style: "screamingSnake" }),
  Object.freeze({ id: "kebab-case", labelKey: "actions.kebabCase", style: "kebab" }),
  Object.freeze({ id: "dot.case", labelKey: "actions.dotCase", style: "dot" }),
  Object.freeze({ id: "path/case", labelKey: "actions.pathCase", style: "path" }),
  Object.freeze({ id: "Train-Case", labelKey: "actions.trainCase", style: "train" }),
  Object.freeze({ id: "SCREAMING-KEBAB-CASE", labelKey: "actions.screamingKebabCase", style: "screamingKebab" }),
  Object.freeze({ id: "flatcase", labelKey: "actions.flatcase", style: "flat" }),
  Object.freeze({ id: "Title Case", labelKey: "actions.titleCase", style: "title" }),
  Object.freeze({ id: "Sentence case", labelKey: "actions.sentenceCase", style: "sentence" }),
  Object.freeze({ id: "lowercase", labelKey: "actions.lowercase", style: "lower" }),
  Object.freeze({ id: "UPPERCASE", labelKey: "actions.uppercase", style: "upper" }),
]);

export const DEFAULT_FORMAT = FORMATS[0].id;
