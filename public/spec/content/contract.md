# Toolgek Content.mdx Contract

This contract describes the structure every content.mdx must follow, for both humans and agents adding new content files. Only the structure is enforced; the wording and the optional explanatory sections are free.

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

Required sections are H2 headings, in this order, with other H2 sections allowed in between:

| Section | Heading | Position |
| --- | --- | --- |
| Usage | `How to use <manifest name>` | First |
| Examples | `Examples` | Second |
| Input handling | `How <manifest name> handles input` | Anywhere after Examples |
| FAQ | `Frequently Asked Questions` | Last |

The FAQ contains at least one H3 question, each with an answer.
