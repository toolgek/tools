# Toolgek V2 Messages Contract

## Purpose and location

Messages provide localized interface labels for a tool. Every locale declared
in the [manifest](../manifest/contract.md) requires a messages JSON resource.
The conventional path is `messages/<locale>.json`; a different
package-relative JSON path may be declared. Locale identifiers follow the
manifest schema's BCP 47-compatible pattern; the pattern is not full BCP 47
validation.

Use the [schema](./schema.json) for the current structure and constraints and
the [template](./template.json) as a blank scaffold. Populate its empty strings
before validation.

## Structure and references

Each message file has these required, nonempty groups:

| Group | Purpose | Example key |
| --- | --- | --- |
| `input` | Input-control labels | `input.text` |
| `actions` | Action and selector-option labels | `actions.run` |
| `output` | Output labels | `output.result` |

These example keys are not an exhaustive fixed key list: define group members
for the tool's actual controls and options. A manifest `labelKey` such as
`input.text` is intended to identify the `text` value in the `input` group;
the same convention applies to option `labelKey` values. Options may instead
use literal labels. See the [manifest contract](../manifest/contract.md).

Each group contains string values, not nested objects. The schema defines
permitted key syntax and requires each value to be nonempty, single-line text
of at most 512 characters, without surrounding whitespace or control
characters. Keep labels concise and appropriate for their locale and UI
context; these are writing recommendations.

## Validation

The [messages validator](../../../scripts/validate-messages.mjs) validates
JSON files found recursively in `messages/` and the manifest-declared
resources, including paths outside that directory. Missing declared files and
schema-invalid messages fail validation. Discovery and schema checks use the
[shared localized validator](../../../scripts/lib/validate-localized.mjs). See the
[validator tests](../../../tests/validate-messages.test.mjs) and
[schema tests](../../../tests/messages-schema.test.mjs).

The validator does not verify that manifest `labelKey` values resolve or that
locales contain the same keys. Authors should review both relationships for
every locale. Runtime lookup and fallback behavior are not established by
these validation checks.