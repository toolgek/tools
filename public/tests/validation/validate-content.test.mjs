import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const fixture = mkdtempSync(path.join(repo, '.content-validation-test-'));
const script = path.join(fixture, 'public', 'scripts', 'validate-content.mjs');
mkdirSync(path.join(path.dirname(script), 'lib'), { recursive: true });
cpSync(path.join(repo, 'public', 'scripts', 'validate-content.mjs'), script);
cpSync(path.join(repo, 'public', 'scripts', 'lib', 'validate-localized.mjs'),
  path.join(path.dirname(script), 'lib', 'validate-localized.mjs'));

const english = `## How to use Example

Follow these steps.

## Examples

An example.

## How Example handles input

Input handling.

## Frequently Asked Questions

### Why?

An answer.
`;
const french = `## Comment utiliser l'outil

Utilisez cet outil.

## Exemples

Un exemple.
`;
const metadata = JSON.stringify({ tool: { name: 'Example' } });

function addPackage(domain, name, locales, files = {}) {
  const directory = path.join(fixture, domain, name);
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, 'manifest.json'), JSON.stringify({ resources: { localization: { locales } } }));
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(directory, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}

addPackage('image', 'valid', { en: { content: './content/en.mdx', metadata: './metadata/en.json' } }, {
  'content/en.mdx': english,
  'metadata/en.json': metadata,
});
addPackage('text', 'valid', {
  en: { content: './custom/en.mdx', metadata: './metadata/en.json' },
  fr: { content: './content/fr.mdx' },
}, {
  'custom/en.mdx': english,
  'metadata/en.json': metadata,
  'content/fr.mdx': french,
  'content/nested/unreferenced.mdx': french,
});
addPackage('text', 'optional', { en: { metadata: './metadata/en.json' } });
addPackage('text', 'missing', { en: { content: './content/en.mdx', metadata: './metadata/en.json' } });
addPackage('drafts', 'experimental', { en: { content: './content/en.mdx', metadata: './metadata/en.json' } }, {
  'content/en.mdx': english,
  'metadata/en.json': metadata,
});
mkdirSync(path.join(fixture, 'drafts', 'incomplete'), { recursive: true });
addPackage('dev', 'ignored', { en: { content: './content/en.mdx' } });
mkdirSync(path.join(fixture, 'text', 'unrelated'), { recursive: true });
mkdirSync(path.join(fixture, 'empty'));
after(() => rmSync(fixture, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: fixture });
  assert.ifError(result.error);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('validates locales and unreferenced files, allows absent content, and reports missing declared content', () => {
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.output, /3 passed, 1 warned, 2 failed/);
  assert.match(result.output, /PASS drafts\/experimental\/content\/en\.mdx/);
  assert.match(result.output, /FAIL drafts\/incomplete[\s\S]*manifest\.json: ENOENT/);
  assert.match(result.output, /WARN text\/optional \(no content\)/);
  assert.doesNotMatch(result.output, /PASS text\/optional/);
  assert.match(result.output, /PASS text\/valid\/custom\/en\.mdx/);
  assert.match(result.output, /PASS text\/valid\/content\/fr\.mdx/);
  assert.match(result.output, /unreferenced\.mdx: no declared locale; checking structure only/);
  assert.match(result.output, /text\/missing\/content\/en\.mdx: ENOENT/);
  assert.doesNotMatch(result.output, /dev\/ignored|text\/unrelated/);
});

test('reports optional missing content as a warning without failing', () => {
  const result = run('optional');
  assert.equal(result.status, 0);
  assert.match(result.output, /WARN text\/optional \(no content\)/);
  assert.match(result.output, /0 passed, 1 warned, 0 failed/);
});

test('supports the standard selectors and rejects ambiguous or invalid arguments', () => {
  for (const selector of ['image', 'image/valid', 'image\\valid', 'drafts/experimental']) {
    const result = run(selector);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /1 passed, 0 failed/);
  }
  for (const [selector, expected] of [
    ['valid', /ambiguous.*image\/valid.*text\/valid/],
    ['unknown', /No domain or package found/],
    ['empty', /No tool packages found/],
  ]) {
    const result = run(selector);
    assert.equal(result.status, 1);
    assert.match(result.output, expected);
  }
  assert.match(run('--help').output, /Usage:/);
  assert.equal(run('text', 'valid').status, 1);
  assert.equal(run('').status, 1);
  const drafts = run('drafts');
  assert.equal(drafts.status, 1);
  assert.match(drafts.output, /1 passed, 1 failed/);
  assert.match(drafts.output, /FAIL drafts\/incomplete[\s\S]*manifest\.json: ENOENT/);
});

test('enforces MDX structure in all locales and named sections for English', () => {
  addPackage('checks', 'syntax', { fr: { content: './content/fr.mdx' } }, { 'content/fr.mdx': '<Broken' });
  addPackage('checks', 'structure', { fr: { content: './content/fr.mdx' } }, {
    'content/fr.mdx': '# Titre\n\nTexte.\n\n## Section\n\n#### Profond\n\nTexte.\n\n## SECTION\n\n',
  });
  addPackage('checks', 'empty', { fr: { content: './content/fr.mdx' } }, { 'content/fr.mdx': 'Texte.\n' });
  addPackage('checks', 'english', { 'en-US': { content: './content/en.mdx', metadata: './metadata/en.json' } }, {
    'content/en.mdx': '## Examples\n\nAn example.\n\n## Frequently Asked Questions\n\nAnswer.\n',
    'metadata/en.json': metadata,
  });
  const result = run('checks');
  assert.equal(result.status, 1);
  assert.match(result.output, /MDX syntax/);
  assert.match(result.output, /H1 "Titre" is not allowed/);
  assert.match(result.output, /H4 "Profond" skips a level/);
  assert.match(result.output, /duplicate heading "SECTION"/);
  assert.match(result.output, /section "SECTION" is empty/);
  assert.match(result.output, /at least one H2 heading/);
  assert.match(result.output, /required section "How to use Example" \(H2\) is missing/);
  assert.match(result.output, /required section "How Example handles input" \(H2\) is missing/);
  assert.match(result.output, /needs at least one H3 question/);
  assert.match(result.output, /0 passed, 4 failed/);
});

test('checks metadata and declared paths without silently relaxing English validation', () => {
  addPackage('problems', 'missing-metadata', { en: { content: './content/en.mdx', metadata: './metadata/en.json' } }, {
    'content/en.mdx': english,
  });
  addPackage('problems', 'invalid-path', { en: { content: './../external.mdx' } });
  addPackage('problems', 'bad-metadata', { en: { content: './content/en.mdx', metadata: './metadata/en.json' } }, {
    'content/en.mdx': english,
    'metadata/en.json': '{}',
  });
  addPackage('problems', 'bad-manifest', {});
  const result = run('problems');
  assert.equal(result.status, 1);
  assert.match(result.output, /could not read tool name from metadata\/en\.json/);
  assert.match(result.output, /tool\.name must be a nonempty string/);
  assert.match(result.output, /invalid content path for locale "en"/);
  assert.match(result.output, /Expected nonempty resources\.localization\.locales/);
  assert.match(result.output, /0 passed, 4 failed/);
});

test('enforces English section order and matches the locale metadata name', () => {
  const misplaced = `## Examples

Example.

## How to use Example

Instructions.

## Frequently Asked Questions

### Why?

Answer.

## How Example handles input

Details.
`;
  addPackage('ordering', 'misplaced', { en: { content: './content/en.mdx', metadata: './metadata/en.json' } }, {
    'content/en.mdx': misplaced,
    'metadata/en.json': metadata,
  });
  addPackage('ordering', 'wrong-name', { en: { content: './content/en.mdx', metadata: './metadata/en.json' } }, {
    'content/en.mdx': english,
    'metadata/en.json': JSON.stringify({ tool: { name: 'Different' } }),
  });
  const result = run('ordering');
  assert.equal(result.status, 1);
  assert.match(result.output, /must be the first H2/);
  assert.match(result.output, /"Examples" must directly follow the usage section/);
  assert.match(result.output, /"Frequently Asked Questions" must be the last H2/);
  assert.match(result.output, /required section "How to use Different" \(H2\) is missing/);
  assert.match(result.output, /required section "How Different handles input" \(H2\) is missing/);
});
