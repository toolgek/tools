# Toolgek V2 Content Contract

## Purpose and location

Content provides localized instructions and information beyond the short
descriptions in [metadata](../metadata/contract.md). A
[manifest locale](../manifest/contract.md) may declare an MDX content resource;
`content/<locale>.mdx` is conventional, but the declared package-relative path
is authoritative. See the [template](./template.mdx) for a starting structure.

Content is optional. A declared file must exist; if a package has no discovered
or declared content, the validator reports a warning rather than a failure.
Creating content solely to eliminate that warning is not required.

## MDX and headings

The [content validator](../../../scripts/validate-content.mjs) parses MDX and
requires the following structure for every checked file:

- Include at least one heading; the first must be H2 (`##`). H1 is not allowed.
- Do not skip heading levels. Heading text must not be empty and must be
  unique after case and whitespace normalization.
- Each heading's section must contain nonempty text before the next heading of
  the same or higher level. Text in child sections counts for the parent.

The validator does not explicitly prohibit imports, exports, or JSX. It checks
MDX parsing and the structural rules above, not whether a consuming platform
supports or safely renders particular MDX features. Prefer simple Markdown
unless the consuming environment's support is known.

## English locale sections

For every declared English locale (`en` or a tag beginning with `en-`), the
validator reads that locale's metadata `tool.name` and requires these H2
headings, matching case and whitespace insensitively:

| Position | Heading | Authoring purpose |
| --- | --- | --- |
| First | `How to use <tool name>` | Explain the steps to use the tool. |
| Immediately after usage | `Examples` | Show representative inputs and outputs. |
| After examples | `How <tool name> handles input` | Explain relevant input handling and limitations. |
| Last | `Frequently Asked Questions` | Answer common questions. |

Other H2 sections may appear after `Examples` and before the FAQ, provided
input handling remains after `Examples`. The FAQ must contain at least one H3
question; each heading's section must be nonempty. The validator checks
structure, not whether examples are correct or text actually answers a question.
Review examples against the implementation and make instructions useful.

Other declared locales and files not referenced by a locale receive the MDX
and heading checks without the English section names. If a file is referenced
by multiple locales, the English requirements apply for each English reference.

## Validation and related resources

The validator checks regular `.mdx` files recursively in `content/` and
manifest-declared content files, including paths outside that directory.
English checks also require readable locale metadata containing a nonempty
`tool.name`. Resource discovery uses the
[shared localized validator](../../../scripts/lib/validate-localized.mjs).
See the [content tests](../../../tests/validate-content.test.mjs) and
[metadata contract](../metadata/contract.md).