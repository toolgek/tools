#!/usr/bin/env node

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ignoredDirectories = new Set([
  'agent',
  'dev',
  'node_modules',
  'public'
]);
const packageFiles = new Set(['manifest.json', 'manifest.js', 'tool.js', 'metadata', 'messages', 'content']);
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

async function resourceFiles(directory, errors, kind, extension, relative = kind) {
  let entries;
  try {
    entries = await readdir(path.join(directory, relative), { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT' && relative === kind) return [];
    errors.push(`${relative.split(path.sep).join('/')}: ${error.message}`);
    return [];
  }
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const name = path.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await resourceFiles(directory, errors, kind, extension, name));
    else if (entry.isFile() && entry.name.endsWith(extension)) files.push(name);
  }
  return files;
}

export function resourcePath(file, extension) {
  if (typeof file !== 'string' || !file.startsWith('./') || !file.endsWith(extension) ||
      file.includes('\\') || file.slice(2).split('/').some((part) => part === '.' || part === '..')) {
    return null;
  }
  return path.join(...file.slice(2).split('/'));
}

async function validatePackage(pkg, validate, kind, options) {
  const directory = path.join(root, pkg.domain, pkg.name);
  const label = `${pkg.domain}/${pkg.name}`;
  const errors = [];
  const files = new Map();
  for (const file of await resourceFiles(directory, errors, kind, options.extension)) files.set(file, []);

  try {
    const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
    const locales = manifest?.resources?.localization?.locales;
    if (!locales || typeof locales !== 'object' || Array.isArray(locales) || !Object.keys(locales).length) {
      throw new Error('Expected nonempty resources.localization.locales in the v2 manifest.');
    }
    for (const [locale, resources] of Object.entries(locales)) {
      const file = resources?.[kind];
      if (options.optional && resources && typeof resources === 'object' &&
          !Array.isArray(resources) && !Object.hasOwn(resources, kind)) continue;
      const relative = resourcePath(file, options.extension);
      if (!relative) {
        errors.push(`manifest.json: invalid ${kind} path for locale "${locale}".`);
      } else {
        if (!files.has(relative)) files.set(relative, []);
        files.get(relative).push({ locale, resources });
      }
    }
  } catch (error) {
    errors.push(`manifest.json: ${error.message}`);
  }

  if (!files.size && !options.optional) errors.push(`No ${kind === 'messages' ? 'message' : kind} JSON files found.`);
  const warned = !files.size && options.optional && !errors.length;
  if (warned) console.warn(`  WARN ${label} (no ${kind})`);
  for (const file of [...files.keys()].sort()) {
    const fileLabel = `${label}/${file.split(path.sep).join('/')}`;
    let source;
    try {
      source = await readFile(path.join(directory, file), 'utf8');
    } catch (error) {
      errors.push(`${fileLabel}: ${error.message}`);
      continue;
    }
    const fileErrors = await validate(source, { directory, locales: files.get(file), fileLabel });
    if (!fileErrors.length) {
      console.log(`  PASS ${fileLabel}`);
    } else {
      errors.push(`${fileLabel}:`);
      for (const error of fileErrors) errors.push(`  ${error}`);
    }
  }
  return { errors, warned };
}

export async function validateLocalized(kind, options = {}) {
  const settings = { extension: '.json', optional: false, ...options };
  const usage = `Usage: node public/scripts/validate-${kind}.mjs [domain | package | domain/package]

Without an argument, validate ${kind} for every tool package. A domain selects
all packages in that directory; a package name selects a single package.
Use domain/package to disambiguate duplicate package names.

The npm equivalent is: npm run validate:${kind} -- [domain | package | domain/package]`;
  const args = process.argv.slice(2);
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    console.log(usage);
    return;
  }
  if (args.length > 1 || (args.length === 1 && (!args[0] || args[0].startsWith('-')))) {
    throw new Error(`Invalid arguments.\n${usage}`);
  }
  let validate = settings.validate;
  if (!validate) {
    const schema = JSON.parse(await readFile(path.join(root, 'public', 'spec', 'v2', kind, 'schema.json'), 'utf8'));
    const validateSchema = new Ajv2020({ allErrors: true }).compile(schema);
    validate = (source) => {
      let resource;
      try {
        resource = JSON.parse(source);
      } catch (error) {
        return [error.message];
      }
      if (validateSchema(resource)) return [];
      return validateSchema.errors.map((error) => `${error.instancePath || '/'} ${error.message}`);
    };
  }
  const { domains, packages } = await discoverPackages();
  const selected = selectPackages(args[0], domains, packages);
  if (!selected.length) throw new Error(`No tool packages found${args[0] ? ` in "${args[0]}"` : ''}.`);

  console.log(`Validating ${kind} for ${selected.length} package(s) against the v2 ${settings.validate ? 'contract' : 'schema'}:`);
  let failures = 0;
  let warnings = 0;
  for (const pkg of selected) {
    const { errors, warned } = await validatePackage(pkg, validate, kind, settings);
    if (warned) warnings++;
    if (errors.length) {
      failures++;
      console.error(`  FAIL ${pkg.domain}/${pkg.name}`);
      for (const error of errors) console.error(`    ${error}`);
    }
  }
  const warningSummary = warnings ? `, ${warnings} warned` : '';
  console.log(`\nResults: ${selected.length - failures - warnings} passed${warningSummary}, ${failures} failed.`);
  if (failures) process.exitCode = 1;
}
