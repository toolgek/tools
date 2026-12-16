# Toolgek V2 Package Specification

This directory is the canonical guide and reference for building Toolgek V2 packages.
Start with the resource contracts below, then use their schemas, templates,
validators, and tests for the details.

## Package architecture

A package normally lives at `<domain>/<tool-id>/` in the repository:

```text
<domain>/<tool-id>/
├── manifest.json             # required package declaration
├── tool.js                   # required implementation
├── lib/                      # optional internal modules
├── metadata/<locale>.json    # required for each declared locale
├── messages/<locale>.json    # required for each declared locale
└── content/<locale>.mdx      # optional per locale
```

The localized paths above are conventions: the manifest may declare other
package-relative paths. The implementation path is fixed to `./tool.js`.
Declared resources must exist. See [slugify](../../../text/slugify/manifest.json)
for a multilingual package and [case-converter](../../../text/case-converter/manifest.json)
for a package with internal modules.

## Contracts

| Contract | Responsibility |
| --- | --- |
| [Manifest](./manifest/contract.md) | Identity, capabilities, resources, and UI declarations. |
| [Tool](./tool/contract.md) | Implementation module, inputs, outputs, and execution interface. |
| [Metadata](./metadata/contract.md) | Localized presentation and search metadata. |
| [Messages](./messages/contract.md) | Localized interface labels and manifest references. |
| [Content](./content/contract.md) | Optional localized instructional MDX. |

## Sources of truth

Executable validators and runtime code establish current checks and behavior;
schemas define machine-readable structure; templates demonstrate starting
shapes; current packages and tests provide usage evidence. Contracts explain
these resources but do not override them. If sources disagree, do not invent a
requirement or treat prose as overriding executable behavior: record the
discrepancy and seek direction.

## Create a package

1. Use the individual [templates](#supporting-resources) as scaffolds for a
   new package. They are starting examples, not a complete ready-to-run package;
   populate placeholders and choose the necessary locale resources.
2. Define the [manifest](./manifest/contract.md), including a globally unique
   ID, capabilities, UI declarations, and resource paths.
3. Implement [tool.js](./tool/contract.md), using IDs compatible with its
   required JavaScript input access and function name.
4. Add [metadata](./metadata/contract.md) and
   [messages](./messages/contract.md) for every declared locale.
5. Add [content](./content/contract.md) for any locale that needs it.
6. Run package or repository validation as described below.
7. Review warnings and errors, verify label references and translations, and
   test real inputs and outputs. Validation does not establish all of these
   relationships or behavior.

## Validation

With repository dependencies installed, run from the repository root:

```sh
npm run validate                       # all packages
npm run validate -- text/slugify       # one domain/package
npm run validate:manifest -- slugify  # one validator for a package name
```

## Validation

Run the following commands to validate package files against the repository spec files.

| Validation Options | Validation Action |
| --- | --- |
| npm run validate:{target} | Validate the target file of all packages in the repository |
| npm run validate:{target} -- {domain} | Validate all packages under a specific domain |
| npm run validate:{target} -- {tool-id} | Validate a specific package by tool ID |
| npm run validate:{target} -- {domain}/{tool-id} | Select a package by domain and ID |

| Validation Target Options |
| --- |
| content |
| manifest |
| messages |
| metadata |
| repository |
| tool |

`npm run validate:repository` is equivalent to `npm run validate`. Each
targeted validator also accepts a domain, package directory name, or
`domain/package`; use the qualified form if directory names are ambiguous.
Available targets are `manifest`, `tool`, `content`, `messages`, and `metadata`.

The [repository validator](../../scripts/validate-repository.mjs) runs those
five validators in that order, continues after failures, and summarizes their
results. The manifest validator checks schema and repository-wide ID
uniqueness, including drafts and packages outside a targeted selection.
Localized validators check declared resources and discovered files; content
also checks MDX structure. The tool validator imports and executes each
selected tool for a no-input check. See the contracts for exact checks and
limits.

Draft packages are included. Missing optional content produces a warning, not
a failure; a declared content file must exist. Unreadable unselected manifests
also generate warnings because their IDs cannot be checked. Review diagnostics
even when the overall command succeeds. Validation does not check all label
references, locale relationships, or behavior for arbitrary inputs.

## Localization

The manifest declares a default locale and a map of available locales. Every
declared locale needs metadata and messages; content is optional per locale.
Locale identifiers use the manifest schema's BCP 47-compatible pattern. Add
the default to the locale map and review message references for every locale:
the validators do not verify default-locale membership or cross-locale message
consistency. Runtime locale selection and fallback are not established by
these checks.

See the [manifest](./manifest/contract.md), [metadata](./metadata/contract.md),
[messages](./messages/contract.md), and [content](./content/contract.md)
contracts for their respective rules.

## Supporting resources

| Resource | Schema | Template | Validator and tests |
| --- | --- | --- | --- |
| Manifest | [Schema](./manifest/schema.json) | [Template](./manifest/template.json) | [Validator](../../scripts/validate-manifest.mjs), [tests](../../tests/validate-manifest.test.mjs) |
| Tool | None | [Template](./tool/template.js) | [Validator](../../scripts/validate-tool.mjs), [tests](../../tests/validate-tool.test.mjs) |
| Metadata | [Schema](./metadata/schema.json) | [Template](./metadata/template.json) | [Validator](../../scripts/validate-metadata.mjs), [validator tests](../../tests/validate-metadata.test.mjs), [schema tests](../../tests/metadata-schema.test.mjs) |
| Messages | [Schema](./messages/schema.json) | [Template](./messages/template.json) | [Validator](../../scripts/validate-messages.mjs), [validator tests](../../tests/validate-messages.test.mjs), [schema tests](../../tests/messages-schema.test.mjs) |
| Content | None | [Template](./content/template.mdx) | [Validator](../../scripts/validate-content.mjs), [tests](../../tests/validate-content.test.mjs) |

The localized validators share a [helper](../../scripts/lib/validate-localized.mjs);
the repository runner has its own [tests](../../tests/validate-repository.test.mjs).

## Maintenance

When schemas, templates, validators, or package architecture change, review the
affected contracts and this overview for accuracy and update them together.
