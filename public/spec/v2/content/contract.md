# Toolgek Content.mdx Contract

This contract describes the structure of each optional localized content MDX file. Only the structure is enforced; the wording and the optional explanatory sections are free.

The rules are enforced by `public/scripts/validate-content.mjs`.

## Syntax

- The file is valid MDX and parses without errors.
- The file contains no import/export statements or JSX unless the tool needs them.

## Headings

- The page title is rendered from the page and manifest, so the file contains no H1 (`#`).
- The first heading is an H2 (`##`).
- Heading levels never skip a level (an H3 follows an H2, never an H1 or H4 follows an H2 directly).
- Headings are unique within the file, ignoring case.
- Heading text is not empty.

## Sections

- Every heading has content before the next heading of the same or a higher level. Content under child headings counts for the parent.

## Required Sections

For English locales, required sections are H2 headings, in this order, with
other H2 sections allowed in between. The tool name comes from the locale's
`metadata.tool.name`:

| Section | Heading | Position |
| --- | --- | --- |
| Usage | `How to use <manifest name>` | First |
| Examples | `Examples` | Second |
| Input handling | `How <manifest name> handles input` | Anywhere after Examples |
| FAQ | `Frequently Asked Questions` | Last |

The FAQ contains at least one H3 question, each with an answer.

For other locales, and for files not referenced by a manifest locale, the
validator checks syntax, heading structure, uniqueness, and nonempty sections
without requiring English section names. Each content file must have at least
one H2 heading.