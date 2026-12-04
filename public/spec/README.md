# Toolgek Tool Specification

## File Structure

| File               | Purpose                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------- |
| `contract.md`      | Human/LLM explanation of what a valid manifest means and how its parts work             |
| `schema.json`      | Machine-enforceable definition of valid manifest structure and values                   |
| `template.js`      | Generation scaffold showing an LLM where and how to populate the manifest               |

## Automatic Manifest Validation

Run the command to validate manifests against the schema file.

`npm run validate:manifest -- {tool-domain}/{tool-id}/manifest.js`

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