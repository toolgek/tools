import { parse } from "acorn";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const toolPath = process.argv[2];

if (!toolPath) {
  console.error("Usage: node public/scripts/validate-tool.mjs <tool.js>");
  process.exit(2);
}

const CAMEL_CASE = /^[a-z][a-zA-Z0-9]*$/;

function toCamelCase(id) {
  return id.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
}

function walk(node, visit) {
  if (!node || typeof node.type !== "string") {
    return;
  }

  visit(node);

  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      value.forEach((child) => walk(child, visit));
    } else if (value && typeof value === "object") {
      walk(value, visit);
    }
  }
}

function isEmptyObject(node) {
  return node?.type === "ObjectExpression" && node.properties.length === 0;
}

function checkStructure(ast, expectedName, errors) {
  const body = ast.body;

  const defaults = body.filter((node) => node.type === "ExportDefaultDeclaration");
  if (defaults.length !== 1 || defaults[0].declaration.type !== "Identifier" || defaults[0].declaration.name !== "tool") {
    errors.push("tool.js — must have exactly one default export: `export default tool;`.");
  }

  const otherExports = body.filter(
    (node) => node.type === "ExportNamedDeclaration" || node.type === "ExportAllDeclaration"
  );
  if (otherExports.length > 0) {
    errors.push("tool.js — named exports are not allowed; only `export default tool;`.");
  }

  const functions = body.filter((node) => node.type === "FunctionDeclaration");
  for (const fn of functions) {
    if (!CAMEL_CASE.test(fn.id.name)) {
      errors.push(`${fn.id.name} — function names must be camelCase.`);
    }
  }

  const toolDeclarations = body.flatMap((node) =>
    node.type === "VariableDeclaration"
      ? node.declarations.filter((declaration) => declaration.id.name === "tool")
      : []
  );

  if (
    toolDeclarations.length !== 1 ||
    body.find((node) => node.declarations?.includes(toolDeclarations[0])).kind !== "const" ||
    toolDeclarations[0].init?.type !== "ObjectExpression"
  ) {
    errors.push("tool — must be declared once as `const tool = { ... };`.");
    return { functions, run: null };
  }

  const properties = toolDeclarations[0].init.properties;
  const run = properties.find((property) => property.key?.name === "run");

  if (properties.length !== 1 || !run || run.type !== "Property" || run.value.type !== "FunctionExpression" || run.kind !== "init") {
    errors.push("tool — must contain only a `run(input = {})` method.");
    return { functions, run: null };
  }

  const [param, ...rest] = run.value.params;
  if (
    rest.length > 0 ||
    param?.type !== "AssignmentPattern" ||
    param.left.type !== "Identifier" ||
    param.left.name !== "input" ||
    !isEmptyObject(param.right)
  ) {
    errors.push("tool.run — signature must be exactly `run(input = {})`.");
  }

  if (expectedName) {
    if (!functions.some((fn) => fn.id.name === expectedName)) {
      errors.push(`${expectedName} — tool function must be named after the manifest id in camelCase.`);
    } else {
      let called = false;
      walk(run.value.body, (node) => {
        if (node.type === "CallExpression" && node.callee.type === "Identifier" && node.callee.name === expectedName) {
          called = true;
        }
      });

      if (!called) {
        errors.push(`tool.run — must call ${expectedName}().`);
      }
    }
  }

  return { functions, run: run.value };
}

function checkInputs(run, manifest, errors) {
  const declared = new Set([
    ...manifest.ui.inputs.map((item) => item.id),
    ...manifest.ui.actions.filter((item) => item.component !== "button").map((item) => item.id)
  ]);

  const used = new Set();
  walk(run.body, (node) => {
    if (
      node.type === "MemberExpression" &&
      !node.computed &&
      node.object.type === "Identifier" &&
      node.object.name === "input"
    ) {
      used.add(node.property.name);
    }
  });

  for (const name of used) {
    if (!declared.has(name)) {
      errors.push(`input.${name} — is not an input id declared in manifest.ui.`);
    }
  }

  for (const name of declared) {
    if (!used.has(name)) {
      errors.push(`manifest.ui id "${name}" — is never read as input.${name} in tool.run.`);
    }
  }
}

async function checkRuntime(toolUrl, manifest, errors) {
  const { default: tool } = await import(toolUrl);

  if (typeof tool?.run !== "function") {
    errors.push("tool.run — must be a function.");
    return;
  }

  if (Object.keys(tool).join() !== "run") {
    errors.push("tool — must expose only `run`.");
  }

  try {
    const result = await tool.run();

    if (manifest && !manifest.properties.outputs.includes(typeof result)) {
      errors.push(
        `tool.run() — returned ${typeof result}, manifest.properties.outputs allows ${manifest.properties.outputs.join(", ")}.`
      );
    }
  } catch (error) {
    if (!(error instanceof Error)) {
      errors.push("tool.run() — must throw Error instances for invalid input.");
    }
  }
}

try {
  const absolutePath = resolve(toolPath);
  const source = await readFile(absolutePath, "utf8");
  const errors = [];

  const ast = parse(source, { ecmaVersion: "latest", sourceType: "module" });

  let manifest = null;
  try {
    const manifestModule = await import(pathToFileURL(join(dirname(absolutePath), "manifest.js")).href);
    manifest = manifestModule.default;
  } catch {
    errors.push("manifest.js — could not be loaded next to tool.js; manifest checks skipped.");
  }

  const expectedName = manifest ? toCamelCase(manifest.id) : null;
  const { run } = checkStructure(ast, expectedName, errors);

  if (run && manifest) {
    checkInputs(run, manifest, errors);
  }

  await checkRuntime(pathToFileURL(absolutePath).href, manifest, errors);

  if (errors.length > 0) {
    console.error(`\nTool validation failed: ${errors.length} error(s)\n`);
    errors.forEach((error, index) => console.error(`  ${index + 1}. ${error}`));
    console.error("\nFix these issues and run validation again.\n");
    process.exitCode = 1;
  } else {
    console.log("\nTool validation passed.\n");
  }
} catch (error) {
  console.error("\nValidation could not run:", error.message, "\n");
  process.exitCode = 2;
}
