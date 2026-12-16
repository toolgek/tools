# Toolgek Tool Specification

## V2 package format

Each locale requires metadata and messages; content is optional, so a package
does not need a content directory. UI inputs and outputs are ordered arrays
and may contain multiple entries. Selectors in inputs or actions may declare a
nonempty `options` array. Each option has a stable string `value` and exactly
one of a literal `label` (for example `{ "value": "3", "label": "3" }`) or a
`labelKey` (for example `{ "value": "2", "labelKey": "actions.baseBinary" }`).
The platform resolves option `labelKey` values from locale messages in the same
way as control labels; selectors may share message keys.
Selectors in actions do not require an `action`; other actions require
`"action": "execute"`. UI IDs may use camelCase to match implementation inputs.
The implementation resource must be `./tool.js`.
See [case-converter's manifest](../../../text/case-converter/manifest.json) for an example.

## File Structure

| File               | Purpose                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------- |
| `contract.md`      | Human/LLM explanation of what a valid manifest means and how its parts work             |
| `schema.json`      | Machine-enforceable definition of valid manifest structure and values                   |
| `template.ext`      | Generation scaffold showing an LLM where and how to populate the manifest (human readable template for easier file creation and a starting place for creators)               |

## Targeted Validation

Run the following commands to validate package files against the repository spec files.

| Validation Target Options |
| --- |
| content |
| manifest |
| messages |
| metadata |
| repository |
| tool |

| Validation Options | Validation Action |
| --- | --- |
| npm run validate:{target} | Validate the target file of all packages in the repository |
| npm run validate:{target} -- {domain} | Validate all packages under a specific domain |
| npm run validate:{target} -- {tool-id} | Validate a specific package by tool ID |
| npm run validate:{target} -- {domain}/{tool-id} | Select a package by domain and ID |

### Repository Validation

Run all five validators and display their output, diagnostics, and a combined
summary with package counts for each validator. All validators run even if one
fails. A warning does not fail the run. Use `npm run validate` or
`npm run validate:repository` for all packages, or pass the same selector as
above, for example `npm run validate -- text/slugify`.

### Automatic Manifest Validation

Validate the manifest against `manifest/schema.json` and check its tool ID for
duplicates across all readable repository manifests, including drafts. Targeted
runs report collisions with packages outside the selection; unreadable
unselected manifests produce warnings because their IDs cannot be checked.

`npm run validate:manifest -- case-converter`

### Automatic Content Validation

Validate regular MDX files recursively in a package's `content` directory and
content files declared in the manifest. Content is optional, but a declared file
must exist. A package without content produces a warning, not a failure.
All files receive structural checks; English locale files also
require the named sections in `content/contract.md`, using the corresponding
locale's metadata name. Files without a declared locale receive structural
checks only.

`npm run validate:content -- case-converter`

### Automatic Messages Validation

Validate regular JSON files recursively in a package's `messages` directory and the message
files declared for each locale in its manifest against `messages/schema.json`.
Missing or invalid manifests and message files are reported. The messages template
is a blank scaffold; populate its labels for each tool and locale before validation.

`npm run validate:messages -- case-converter`

### Automatic Metadata Validation

Validate regular JSON files recursively in a package's `metadata` directory and
the metadata files declared for each locale in its manifest against
`metadata/schema.json`. Missing or invalid manifests and metadata files are reported.

`npm run validate:metadata -- case-converter`

### Automatic Tool Validation

Tools are logic rather than data, so they are checked by a script instead of a schema. The rules are described in `tool/contract.md`.

Run the command to validate a tool's structure, its inputs against the manifest, and its no-input runtime behavior. The validator imports and executes the selected tools.

`npm run validate:tool -- case-converter`

## Script Behavior

Tool validation discovers directories containing package files or resource
directories, so incomplete packages are reported too. Packages under `drafts`
are included in all validators, even when empty, and checked using the same
rules as other packages. Repository infrastructure (`public`, `dev`, `agent`, hidden
directories, and `node_modules`) is excluded from automatic discovery. Duplicate package
directory names require the domain-qualified selector. Each package is logged, validation
continues after failures, and the summary includes the number of failed
packages. Exit status is 0 for success and 1 for validation, usage, or execution
errors.