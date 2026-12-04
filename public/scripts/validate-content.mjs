import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { toString } from "mdast-util-to-string";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";

const contentPath = process.argv[2];

if (!contentPath) {
  console.error("Usage: node public/scripts/validate-content.mjs <content.mdx>");
  process.exit(2);
}

function line(node) {
  return node.position?.start.line ?? "?";
}

function normalize(text) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

function collectHeadings(tree) {
  return tree.children
    .map((node, index) => ({ node, index }))
    .filter(({ node }) => node.type === "heading")
    .map(({ node, index }) => ({
      index,
      depth: node.depth,
      text: toString(node).trim(),
      line: line(node)
    }));
}

function checkHierarchy(headings, errors) {
  const h1s = headings.filter((heading) => heading.depth === 1);
  for (const heading of h1s) {
    errors.push(`line ${heading.line} — H1 "${heading.text}" is not allowed; the page title is rendered elsewhere.`);
  }

  if (headings.length > 0 && headings[0].depth !== 2 && h1s.length === 0) {
    errors.push(`line ${headings[0].line} — the first heading must be an H2.`);
  }

  for (let i = 1; i < headings.length; i++) {
    const previous = headings[i - 1];
    const current = headings[i];

    if (current.depth > previous.depth + 1) {
      errors.push(
        `line ${current.line} — H${current.depth} "${current.text}" skips a level after H${previous.depth}.`
      );
    }
  }
}

function checkHeadingText(headings, errors) {
  const seen = new Map();

  for (const heading of headings) {
    if (heading.text === "") {
      errors.push(`line ${heading.line} — heading has no text.`);
      continue;
    }

    const key = normalize(heading.text);
    if (seen.has(key)) {
      errors.push(
        `line ${heading.line} — duplicate heading "${heading.text}" (first used on line ${seen.get(key)}).`
      );
    } else {
      seen.set(key, heading.line);
    }
  }
}

function sectionEnd(tree, headings, position) {
  const heading = headings[position];
  const next = headings.slice(position + 1).find((item) => item.depth <= heading.depth);
  return next ? next.index : tree.children.length;
}

function hasContent(tree, from, to) {
  return tree.children
    .slice(from, to)
    .some((node) => node.type !== "heading" && toString(node).trim() !== "");
}

function checkEmptySections(tree, headings, errors) {
  headings.forEach((heading, position) => {
    const end = sectionEnd(tree, headings, position);
    if (!hasContent(tree, heading.index + 1, end)) {
      errors.push(`line ${heading.line} — section "${heading.text}" is empty.`);
    }
  });
}

function checkRequiredSections(tree, headings, toolName, errors) {
  const h2s = headings.filter((heading) => heading.depth === 2);
  const find = (matcher) => h2s.find((heading) => matcher(normalize(heading.text)));

  const name = toolName ? normalize(toolName) : null;
  const usage = name ? `how to use ${name}` : null;
  const handling = name ? `how ${name} handles input` : null;

  const usageHeading = find((text) => (usage ? text === usage : text.startsWith("how to use ")));
  const examplesHeading = find((text) => text === "examples");
  const handlingHeading = find((text) => (handling ? text === handling : /^how .+ handles input$/.test(text)));
  const faqHeading = find((text) => text === "frequently asked questions");

  const label = toolName ?? "<tool name>";

  if (!usageHeading) errors.push(`required section "How to use ${label}" (H2) is missing.`);
  if (!examplesHeading) errors.push('required section "Examples" (H2) is missing.');
  if (!handlingHeading) errors.push(`required section "How ${label} handles input" (H2) is missing.`);
  if (!faqHeading) errors.push('required section "Frequently Asked Questions" (H2) is missing.');

  if (usageHeading && usageHeading !== h2s[0]) {
    errors.push(`line ${usageHeading.line} — "${usageHeading.text}" must be the first H2.`);
  }

  if (examplesHeading && usageHeading && h2s.indexOf(examplesHeading) !== h2s.indexOf(usageHeading) + 1) {
    errors.push(`line ${examplesHeading.line} — "Examples" must directly follow the usage section.`);
  }

  if (handlingHeading && examplesHeading && handlingHeading.index < examplesHeading.index) {
    errors.push(`line ${handlingHeading.line} — "${handlingHeading.text}" must come after "Examples".`);
  }

  if (faqHeading) {
    if (faqHeading !== h2s[h2s.length - 1]) {
      errors.push(`line ${faqHeading.line} — "Frequently Asked Questions" must be the last H2.`);
    }

    const position = headings.indexOf(faqHeading);
    const next = headings.slice(position + 1).find((item) => item.depth <= 2);
    const end = next ? next.index : tree.children.length;
    const questions = headings.filter(
      (item) => item.depth === 3 && item.index > faqHeading.index && item.index < end
    );

    if (questions.length === 0) {
      errors.push(`line ${faqHeading.line} — "Frequently Asked Questions" needs at least one H3 question.`);
    }
  }
}

try {
  const absolutePath = resolve(contentPath);
  const source = await readFile(absolutePath, "utf8");
  const errors = [];

  let tree;
  try {
    tree = unified().use(remarkParse).use(remarkMdx).parse(source);
  } catch (error) {
    console.error(`\nContent validation failed: 1 error(s)\n\n  1. MDX syntax — ${error.message}\n`);
    process.exit(1);
  }

  let toolName = null;
  try {
    const manifestUrl = pathToFileURL(join(dirname(absolutePath), "manifest.js")).href;
    toolName = (await import(manifestUrl)).default.name;
  } catch {
    console.warn("manifest.js could not be loaded next to content.mdx; tool name checks are relaxed.");
  }

  const headings = collectHeadings(tree);

  checkHierarchy(headings, errors);
  checkHeadingText(headings, errors);
  checkEmptySections(tree, headings, errors);
  checkRequiredSections(tree, headings, toolName, errors);

  if (errors.length > 0) {
    console.error(`\nContent validation failed: ${errors.length} error(s)\n`);
    errors.forEach((error, index) => console.error(`  ${index + 1}. ${error}`));
    console.error("\nFix these issues and run validation again.\n");
    process.exitCode = 1;
  } else {
    console.log("\nContent validation passed.\n");
  }
} catch (error) {
  console.error("\nValidation could not run:", error.message, "\n");
  process.exitCode = 2;
}
