# Toolgek V2 Manifest Contract

## Purpose and location

The package-root `manifest.json` declares a tool's identity, capabilities,
resources, and UI. It is the central reference connecting the implementation
and localized resources. Use the [template](./template.json) as a scaffold and
the [schema](./schema.json) for the complete structural definition.

## Structure

| Section | Purpose |
| --- | --- |
| `schemaVersion` | Identifies this format: the schema requires `2`, independently of the tool version. |
| `identity` | Declares the stable tool ID, domain, version, and lifecycle status. |
| `capabilities` | Declares accepted input types, output types, and operation categories. These are categories, not UI control IDs. |
| `resources` | Points to the implementation and locale-specific resources. |
| `ui` | Declares ordered inputs, actions, and outputs and their labels. |

The schema defines the permitted domains, statuses, types, operations, and
identifier formats. For example, the ID is lowercase kebab-case; the version
uses the schema's semantic-version pattern. Choose a stable, globally unique
ID and keep the declared capabilities consistent with the implementation.

### Resources and locales

The schema requires `resources.implementation` to be `./tool.js`. Localization
declares a default locale and a nonempty `locales` map. Each locale must declare
package-relative JSON paths for [metadata](../metadata/contract.md) and
[messages](../messages/contract.md); an MDX path for
[content](../content/contract.md) is optional. Paths start with `./` and must
meet the schema's path and extension constraints. The conventional
`metadata/<locale>.json`, `messages/<locale>.json`, and
`content/<locale>.mdx` paths are examples, not required locations.

Locale keys and the default use the schema's BCP 47-compatible tag pattern,
not full BCP 47 validation. Declare the default in `locales`: the current
validators do not check that relationship or establish runtime fallback
behavior.

### UI and identifiers

`ui.inputs`, `ui.actions`, and `ui.outputs` are ordered arrays. Inputs may be
empty; actions and outputs each require at least one entry. Each entry declares
an ID, a component, and a `labelKey`. Non-selector actions require
`"action": "execute"`; `selector` and `search-selector` actions do not require
an action. An input or action may have a nonempty `options` array; each option
has a string `value` and exactly one of `label` or `labelKey`.

Use message keys that correspond to the locale messages and use stable,
distinct UI IDs within each collection. The schema constrains key and ID
syntax, but does not check label resolution, UI ID uniqueness, or whether a
component is supported by a particular platform.

The schema permits hyphens in UI IDs, but the
[tool validator](../../../scripts/validate-tool.mjs) requires every input and
non-button action ID to be read as `input.<id>`; a hyphenated ID cannot be
read in that form. Prefer JavaScript-compatible IDs such as `sourceText` and
`outputFormat` for those controls. Likewise, an ID starting with a digit can
pass the manifest schema but cannot produce the function name required by the
tool validator. See the [tool contract](../tool/contract.md) for a safe example.

## Validation

The [manifest validator](../../../scripts/validate-manifest.mjs) parses each
selected manifest and validates it against the schema. It also checks each
selected `identity.id` against string IDs in all readable repository manifests,
including drafts and packages outside a targeted selection. A collision fails
the selected package, including when the other manifest is schema-invalid. An
unreadable or malformed unselected manifest produces a warning because its ID
cannot be checked; a selected unreadable manifest fails.

Manifest validation alone does not establish that resources exist, labels
resolve, or the implementation behaves as declared. The other resource
validators perform their respective checks; cross-resource and behavior review
remain necessary. See the [manifest tests](../../../tests/validate-manifest.test.mjs)
and the [specification overview](../README.md).