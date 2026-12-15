#!/usr/bin/env node

import { parse } from 'acorn';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ignoredDirectories = new Set([
  'agent',
  'dev',
  'node_modules',
  'public'
]);
const packageFiles = new Set(['manifest.json', 'manifest.js', 'tool.js', 'metadata', 'messages', 'content']);
const usage = `Usage: node public/scripts/validate-tool.mjs [domain | package | domain/package]

Without an argument, validate every tool. A domain selects all packages in
that directory; a package name selects a single package. Use domain/package
to disambiguate duplicate package names.

The npm equivalent is: npm run validate:tool -- [domain | package | domain/package]`;

async function directories(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name).sort();
}

async function discoverPackages() {
  const domains = (await directories(root)).filter((name) => !ignoredDirectories.has(name));
  const packages = [];
  for (const domain of domains) {
    for (const name of await directories(path.join(root, domain))) {
      const entries = await readdir(path.join(root, domain, name));
      if (domain === 'drafts' || entries.some((entry) => packageFiles.has(entry))) packages.push({ domain, name });
    }
  }
  return { domains, packages };
}

function selectPackages(argument, domains, packages) {
  if (!argument) return packages;
  const normalized = argument.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '');
  if (domains.includes(normalized)) return packages.filter((pkg) => pkg.domain === normalized);
  const matches = packages.filter((pkg) => pkg.name === normalized || `${pkg.domain}/${pkg.name}` === normalized);
  if (matches.length > 1) {
    throw new Error(`Package "${argument}" is ambiguous: ${matches.map((pkg) => `${pkg.domain}/${pkg.name}`).join(', ')}.`);
  }
  if (!matches.length) throw new Error(`No domain or package found for "${argument}".`);
  return matches;
}

function walk(node, visit, skipNestedFunctions = false) {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  if (skipNestedFunctions && ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) return;
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach((child) => walk(child, visit, skipNestedFunctions));
    else if (value && typeof value === 'object') walk(value, visit, skipNestedFunctions);
  }
}

function templateContract(source) {
  const ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
  const exported = ast.body.find((node) => node.type === 'ExportDefaultDeclaration');
  const toolName = exported?.declaration.type === 'Identifier' && exported.declaration.name;
  const declaration = ast.body.find((node) => node.type === 'VariableDeclaration' &&
    node.kind === 'const' && node.declarations.some((item) => item.id.name === toolName));
  const object = declaration?.declarations.find((item) => item.id.name === toolName)?.init;
  const method = object?.type === 'ObjectExpression' && object.properties[0];
  const param = method?.value?.params[0];
  if (!toolName || object?.properties.length !== 1 || !method?.method ||
      method.key.type !== 'Identifier' || param?.type !== 'AssignmentPattern' ||
      param.left.type !== 'Identifier' || param.right.type !== 'ObjectExpression' ||
      param.right.properties.length !== 0 || method.value.params.length !== 1) {
    throw new Error('The tool template does not define the expected default-exported object and method.');
  }
  return { toolName, methodName: method.key.name, inputName: param.left.name };
}

function checkStructure(ast, contract, expectedName, errors) {
  const { toolName, methodName, inputName } = contract;
  const exports = ast.body.filter((node) => node.type.startsWith('Export'));
  if (exports.length !== 1 || exports[0].type !== 'ExportDefaultDeclaration' ||
      exports[0].declaration.type !== 'Identifier' || exports[0].declaration.name !== toolName) {
    errors.push(`The only export must be \`export default ${toolName};\`.`);
  }

  const functions = ast.body.filter((node) => node.type === 'FunctionDeclaration');
  walk(ast, (node) => {
    if ((node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression') &&
        node.id && !/^[a-z][a-zA-Z0-9]*$/.test(node.id.name)) {
      errors.push(`Function "${node.id.name}" must be camelCase.`);
    }
  });
  if (!functions.some((fn) => fn.id.name === expectedName)) {
    errors.push(`A top-level function named "${expectedName}" is required for the manifest id.`);
  }

  const declarations = ast.body.flatMap((node) => node.type === 'VariableDeclaration'
    ? node.declarations.filter((item) => item.id.type === 'Identifier' && item.id.name === toolName)
      .map((item) => ({ kind: node.kind, item }))
    : []);
  const declaration = declarations[0];
  if (declarations.length !== 1 || declaration.kind !== 'const' || declaration.item.init?.type !== 'ObjectExpression') {
    errors.push(`Declare \`const ${toolName} = { ${methodName}(${inputName} = {}) { ... } };\`.`);
    return null;
  }

  const properties = declaration.item.init.properties;
  const method = properties[0];
  if (properties.length !== 1 || method.type !== 'Property' || !method.method || method.computed ||
      method.kind !== 'init' || method.key.type !== 'Identifier' || method.key.name !== methodName ||
      method.value.async || method.value.generator) {
    errors.push(`${toolName} must contain only the ${methodName} method.`);
    return null;
  }
  const params = method.value.params;
  const param = params[0];
  if (params.length !== 1 || param?.type !== 'AssignmentPattern' || param.left.type !== 'Identifier' ||
      param.left.name !== inputName || param.right.type !== 'ObjectExpression' || param.right.properties.length) {
    errors.push(`${toolName}.${methodName} must have signature ${methodName}(${inputName} = {}).`);
  }
  let returnsToolCall = false;
  walk(method.value.body, (node) => {
    if (node.type === 'ReturnStatement' && node.argument?.type === 'CallExpression' &&
        node.argument.callee.type === 'Identifier' && node.argument.callee.name === expectedName) {
      returnsToolCall = true;
    }
  }, true);
  if (!returnsToolCall) errors.push(`${toolName}.${methodName} must return the result of ${expectedName}().`);
  return method.value;
}

function checkInputs(run, manifest, inputName, errors) {
  const declared = new Set([
    ...manifest.ui.inputs.map((item) => item.id),
    ...manifest.ui.actions.filter((item) => item.component !== 'button').map((item) => item.id),
  ]);
  const used = new Set();
  walk(run.body, (node) => {
    if (node.type !== 'MemberExpression' || node.object.type !== 'Identifier' || node.object.name !== inputName) return;
    if (node.computed || node.property.type !== 'Identifier') {
      errors.push(`Inputs must be read as ${inputName}.<id>, not with computed properties.`);
    } else {
      used.add(node.property.name);
    }
  });
  for (const name of used) {
    if (!declared.has(name)) errors.push(`${inputName}.${name} is not declared in manifest.ui.`);
  }
  for (const name of declared) {
    if (!used.has(name)) errors.push(`Manifest input "${name}" is not read as ${inputName}.${name}.`);
  }
}

async function validatePackage(pkg, contract) {
  const directory = path.join(root, pkg.domain, pkg.name);
  const errors = [];
  let manifest;
  let ast;
  try {
    manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
    if (typeof manifest.identity?.id !== 'string' || !Array.isArray(manifest.ui?.inputs) ||
        !Array.isArray(manifest.ui?.actions) || !Array.isArray(manifest.capabilities?.outputs) ||
        [...manifest.ui.inputs, ...manifest.ui.actions].some((item) => !item || typeof item.id !== 'string')) {
      throw new Error('Expected identity.id, ui.inputs, ui.actions, and capabilities.outputs in the v2 manifest.');
    }
  } catch (error) {
    errors.push(`manifest.json: ${error.message}`);
    manifest = null;
  }
  try {
    const source = await readFile(path.join(directory, 'tool.js'), 'utf8');
    ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
  } catch (error) {
    errors.push(`tool.js: ${error.message}`);
  }
  if (!ast || !manifest) return errors;

  const expectedName = manifest.identity.id.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
  const run = checkStructure(ast, contract, expectedName, errors);
  if (run) checkInputs(run, manifest, contract.inputName, errors);
  if (errors.length) return errors;

  let tool;
  try {
    ({ default: tool } = await import(pathToFileURL(path.join(directory, 'tool.js')).href));
  } catch (error) {
    errors.push(`tool.js could not be loaded: ${error.message}`);
    return errors;
  }
  if (!tool || typeof tool[contract.methodName] !== 'function' ||
      Object.keys(tool).length !== 1 || Object.keys(tool)[0] !== contract.methodName) {
    errors.push(`The default export must expose only ${contract.methodName}.`);
    return errors;
  }
  try {
    const result = await tool[contract.methodName]();
    if (!manifest.capabilities.outputs.includes(typeof result)) {
      errors.push(`${contract.methodName}() returned ${typeof result}; manifest outputs: ${manifest.capabilities.outputs.join(', ')}.`);
    }
  } catch (error) {
    if (!(error instanceof Error) || !error.message.trim()) {
      errors.push(`${contract.methodName}() must throw an Error with a nonempty message.`);
    }
  }
  return errors;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    console.log(usage);
    return;
  }
  if (args.length > 1 || (args.length === 1 && (!args[0] || args[0].startsWith('-')))) {
    throw new Error(`Invalid arguments.\n${usage}`);
  }
  const source = await readFile(path.join(root, 'public', 'spec', 'v2', 'tool', 'template.js'), 'utf8');
  const contract = templateContract(source);
  const { domains, packages } = await discoverPackages();
  const selected = selectPackages(args[0], domains, packages);
  if (!selected.length) throw new Error(`No tool packages found${args[0] ? ` in "${args[0]}"` : ''}.`);

  console.log(`Validating ${selected.length} tool(s) against the v2 template:`);
  let failures = 0;
  for (const pkg of selected) {
    const label = `${pkg.domain}/${pkg.name}/tool.js`;
    const errors = await validatePackage(pkg, contract);
    if (errors.length) {
      failures++;
      console.error(`  FAIL ${label}`);
      for (const error of errors) console.error(`    ${error}`);
    } else {
      console.log(`  PASS ${label}`);
    }
  }
  console.log(`\nResults: ${selected.length - failures} passed, ${failures} failed.`);
  if (failures) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Tool validation failed: ${error.message}`);
  process.exitCode = 1;
});
