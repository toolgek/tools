# Toolgek Tool Specification

## V2 manifest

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
See `manifest/manifest.json` for an example.

## File Structure

| File               | Purpose                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------- |
| `contract.md`      | Human/LLM explanation of what a valid manifest means and how its parts work             |
| `schema.json`      | Machine-enforceable definition of valid manifest structure and values                   |
| `template.js`      | Generation scaffold showing an LLM where and how to populate the manifest (human readable template for easier file creation and a starting place for creators)               |

## Automatic Manifest Validation

Run the command to validate manifests against the schema file.

`npm run validate:manifest -- {tool-domain}/{tool-id}/manifest.js`

## Bulk Validation

Run all four validators for every tool package:

`npm run validate`

To validate one package, pass its directory:

`npm run validate -- text/slugify`

The runner discovers directories containing any package file, so incomplete packages
are reported too. Repository infrastructure (`public`, `development`, `agent`,
hidden directories, and `node_modules`) is excluded from automatic discovery.
Each check is logged, all checks continue after failures, and the final summary
includes the number of failed checks. Exit status is 0 for success, 1 for
validation failures or missing files, and 2 for usage or execution errors.

## Automatic Tool Validation

Tools are logic rather than data, so they are checked by a script instead of a schema. The rules are described in `tool/contract.md`.

Run the command to validate a tool's structure, its inputs against the manifest, and its runtime contract.

`npm run validate:tool -- {tool-domain}/{tool-id}/tool.js`

## Automatic Content Validation

Content files are checked by a script (MDX syntax, heading hierarchy, H1 rules, duplicate headings, empty sections and required sections). The rules are described in `content/contract.md`.

`npm run validate:content -- {tool-domain}/{tool-id}/content.mdx`

## Automatic Page Validation

Run the command to validate a page against the page schema.

`npm run validate:page -- {tool-domain}/{tool-id}/page.js`