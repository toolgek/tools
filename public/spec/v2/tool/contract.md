# Toolgek V2 Tool Contract

## Purpose and location

The package-root `tool.js` is the JavaScript module that performs the tool's
work. The [manifest](../manifest/contract.md) must declare it as
`./tool.js`. Use the [template](./template.js) as a starting point and the
[tool validator](../../../scripts/validate-tool.mjs) for the enforced checks.
Optional internal modules can organize logic; neither `lib/` nor imports are
required.

## Module and execution interface

The validator derives the object, method, and parameter names from the
template. With the current template, `tool.js` must:

- Declare a top-level function named from `identity.id` by replacing each
  hyphen followed by a lowercase letter or digit with its uppercase character:
  `number-base` becomes `numberBase`.
- Declare `const tool = { run(input = {}) { ... } };`, with `run` as its only
  object member. The method is synchronous, non-generator, and has exactly
  that parameter signature.
- Include a direct `return` of a call to the named function in `run`; a return
  inside a nested function does not satisfy this check.
- Have `export default tool;` as its only export. Named function declarations
  and named function expressions in this file must use camelCase.

The manifest schema permits IDs beginning with a digit, but their derived
names cannot be JavaScript function identifiers. Choose an ID whose derived
name is a valid, non-reserved JavaScript identifier; the schema does not
enforce that compatibility.

## Inputs, actions, and outputs

The validator requires `run` to read every ID in `ui.inputs` and every
non-`button` ID in `ui.actions` as `input.<id>`, and to read no other
`input.<name>`. Computed access such as `input["name"]` is rejected. Button
actions are not included in this required input set.

For example, with an input ID `sourceText` and a non-button action ID `format`,
the mapping can use:

```js
run(input = {}) {
  return exampleTool(input.sourceText ?? "", input.format ?? "default");
}
```

The schema permits hyphens in UI IDs, but `input.source-text` is subtraction,
not access to `source-text`; bracket access is rejected by the validator.
Choose dot-compatible identifiers for inputs and non-button actions.

Handle missing values deliberately, such as with `??` and a documented
default, and provide useful errors for invalid input. These are authoring
recommendations; the validator does not verify each fallback, message quality,
or behavior for every input. Keep core logic separate from presentation.

Return values should match the types declared in `capabilities.outputs`. The
validator checks the type of the awaited result only for a no-argument call;
alternatively, that call may throw an `Error` with a nonempty message. It does
not check returned values for other inputs or map results to `ui.outputs` IDs.
Use tool-specific tests to verify actual behavior.

## Validation and related resources

The validator parses `tool.js`, checks the template-derived structure and
manifest input references, imports the module, checks its default export, and
executes `run()` without arguments. Validation therefore executes package code.
See the [tool tests](../../../tests/validate-tool.test.mjs) and the
[manifest contract](../manifest/contract.md); UI labels are described in the
[messages contract](../messages/contract.md).