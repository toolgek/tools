#!/usr/bin/env node

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ignoredDirectories = new Set([
  'agent',
  'development',
  'node_modules',
  'public',
  'scripts',
  'spec',
  'drafts'
]);
const usage = `Usage: node public/scripts/validate-manifest.mjs [domain | package | domain/package]

Without an argument, validate every tool manifest. A domain selects all
packages in that directory; a package name selects a single package.
Use domain/package to disambiguate duplicate package names.
Missing or invalid manifests cause a nonzero exit status.

The npm equivalent is: npm run validate:manifest -- [domain | package | domain/package]`;

async function directories(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

async function discoverPackages() {
  const domains = (await directories(root)).filter((name) => !ignoredDirectories.has(name));
  const packages = [];
  for (const domain of domains) {
    for (const name of await directories(path.join(root, domain))) {
      packages.push({ domain, name });
    }
  }
  return { domains, packages };
}

function selectPackages(argument, domains, packages) {
  if (!argument) return packages;

  const normalized = argument.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '');
  if (domains.includes(normalized)) {
    return packages.filter((pkg) => pkg.domain === normalized);
  }

  const matches = packages.filter(
    (pkg) => pkg.name === normalized || `${pkg.domain}/${pkg.name}` === normalized,
  );
  if (matches.length > 1) {
    throw new Error(
      `Package "${argument}" is ambiguous: ${matches.map((pkg) => `${pkg.domain}/${pkg.name}`).join(', ')}.`,
    );
  }
  if (matches.length === 0) {
    throw new Error(`No domain or package found for "${argument}".`);
  }
  return matches;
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

  const schemaPath = path.join(root, 'public', 'spec', 'v2', 'manifest', 'schema.json');
  const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  const validate = new Ajv2020({ allErrors: true }).compile(schema);
  const { domains, packages } = await discoverPackages();
  const selected = selectPackages(args[0], domains, packages);
  if (selected.length === 0) {
    throw new Error(`No tool packages found${args[0] ? ` in "${args[0]}"` : ''}.`);
  }

  console.log(`Validating ${selected.length} manifest(s) against the v2 schema:`);
  let failures = 0;
  for (const pkg of selected) {
    const label = `${pkg.domain}/${pkg.name}/manifest.json`;
    let manifest;
    try {
      manifest = JSON.parse(await readFile(path.join(root, pkg.domain, pkg.name, 'manifest.json'), 'utf8'));
    } catch (error) {
      failures++;
      console.error(`  FAIL ${label}\n    ${error.message}`);
      continue;
    }

    if (validate(manifest)) {
      console.log(`  PASS ${label}`);
    } else {
      failures++;
      console.error(`  FAIL ${label}`);
      for (const error of validate.errors) {
        console.error(`    ${error.instancePath || '/'} ${error.message}`);
      }
    }
  }

  console.log(`\nResults: ${selected.length - failures} passed, ${failures} failed.`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Manifest validation failed: ${error.message}`);
  process.exitCode = 1;
});
