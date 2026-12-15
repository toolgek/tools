# Toolgek Tool.js Contract

This contract describes the structure every tool.js must follow, for both humans and agents adding new tools. Only the structure is enforced; the logic inside the tool function is free.

The rules are enforced by `public/scripts/validate-tool.mjs`.

## Structure

- The tool logic lives in a top-level function named after `manifest.identity.id` in camelCase (`number-base` → `numberBase`).
- Helper functions and constants are allowed. All function names must be camelCase.
- The file declares `const tool = { run(input = {}) { ... } };` with `run` as its only member.
- `run` has exactly the signature `run(input = {})`.
- `run` calls the tool function and returns its result.
- The only export is `export default tool;`.

## Inputs

- `run` reads values as `input.<id>`, where `<id>` is an id from `manifest.ui.inputs` or a non-button entry in `manifest.ui.actions`.
- Every one of those ids is read, and no other `input.<name>` is used.
- Missing values fall back with `??` to an empty string or a documented default.

## Behavior

- `run()` with no arguments either returns a value or throws an `Error` with a user-facing message.
- The returned value type is one of `manifest.capabilities.outputs`.

The validator checks the template's exported object and method shape, function
name, input references, and the result of calling `run()` without arguments.
It cannot establish that defaults are documented or verify behavior for every
possible input; those require review and tool-specific tests. Validation imports
and executes each selected tool.