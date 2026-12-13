# Toolgek Metadata Contract

## Definitions

`<tool-name>`

Capital Case tool name derived from the tools canonical id separated with spaces. This is the tools title on user facing tool components. No punctuation.

| Examples |
| --- |
| "Slugify" | 
| "Camel Case" |
| "URL Decode" |

---

`<tool-description>`

Short description of tools main action or purpose. This is used as the tools subtext on many user facing tool components. Full punctuation allowed.

| Examples |
| --- |
| "Convert text into a URL-friendly slug." |
| "Convert text into camel case format." |
| "UTF-8 URL Encode/Decode in your browser." |

---

`<keyword>`

Approx 2-4 word keywords that describe the tools result, the action, the operation or similar. They are used for search, sort and filtering options in tool interfaces. no punctuation allowed.

| Examples |
| --- |
| "url slug generator" |
| "text to slug" |
| "camel case converter" |
| "text to camel case" |

---

`<seo-title>`

2-3 word tool name title. Hyphen separator. 3-6 word action title concisely describing the tools action. Used for the pages title in the browser. not ending with a period.

| Examples |
| --- |
| "Slugify Text - Text to URL Slug Converter" |
| "Camel Case Converter - Text to Camel Case" |

---

`<seo-description>`

Long form description for the tool used for the pages description in browsers. Approx 100 to 150 characters. Describes the tools input, output and action with a focus on the execution environment. Full punctuation.

| Examples |
| --- |
| "Convert text into clean, URL-friendly slugs. Normalize capitalization, spaces, punctuation, and special characters directly in your browser." |
| "Convert text into camel case. Transform capitalization, spaces, punctuation, and special characters directly in your browser." |

## Schema validation

All metadata strings must be non-empty, single-line text without surrounding
whitespace or control characters. The maximum lengths are 128 characters for
tool names and individual keywords, 200 for SEO titles, and 512 for tool and
SEO descriptions. Keywords must contain at least one distinct entry.

Capitalization and punctuation are not enforced by the schema: localized text,
acronyms, product names, and scripts without letter case may require different
conventions. The length limits are generous validity bounds, not search-engine
display-length guarantees.