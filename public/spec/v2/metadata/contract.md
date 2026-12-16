# Toolgek V2 Metadata Contract

## Purpose and location

Metadata provides localized tool presentation and search information, separate
from the longer instructions in [content](../content/contract.md). Each
locale in the [manifest](../manifest/contract.md) requires a metadata JSON
resource. `metadata/<locale>.json` is the conventional layout; the declared
package-relative path is authoritative.

The [schema](./schema.json) defines the fields and constraints; the
[template](./template.json) is a blank scaffold that must be populated.

## Fields and authoring

All fields below are required. The limits are schema validity bounds, not
guaranteed search-engine display lengths.

| Field | Purpose | Schema limit |
| --- | --- | --- |
| `tool.name` | Localized display name; keep it recognizable and concise. | 128 characters |
| `tool.description` | Briefly describe the tool's main purpose. | 512 characters |
| `tool.keywords` | Distinct localized search terms describing the tool, action, or result. | At least one entry; 128 characters per entry |
| `seo.title` | Concise localized page title. | 200 characters |
| `seo.description` | Summarize the tool for search and page descriptions. | 512 characters |

The schema requires nonempty, single-line strings without surrounding
whitespace or control characters and rejects additional properties. Write
naturally for each locale; capitalization, punctuation, wording quality, and
search effectiveness are not automatically evaluated.

## Validation and relationships

The [metadata validator](../../../scripts/validate-metadata.mjs) checks JSON
files found recursively in `metadata/` and files declared by locale paths,
including paths outside that directory. It reports missing declared files and
validates their contents against the schema using the
[shared localized validator](../../../scripts/lib/validate-localized.mjs). See the
[metadata validator tests](../../../tests/validate-metadata.test.mjs) and
[schema tests](../../../tests/metadata-schema.test.mjs).

For English content, the [content validator](../../../scripts/validate-content.mjs)
uses that locale's `tool.name` in required headings. Metadata does not replace
the interface labels in [messages](../messages/contract.md).