import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const fixture = mkdtempSync(path.join(repo, '.metadata-validation-test-'));
const script = path.join(fixture, 'public', 'scripts', 'validate-metadata.mjs');
const schema = path.join(fixture, 'public', 'spec', 'v2', 'metadata', 'schema.json');
mkdirSync(path.join(path.dirname(script), 'lib'), { recursive: true });
mkdirSync(path.dirname(schema), { recursive: true });
cpSync(path.join(repo, 'public', 'scripts', 'validate-metadata.mjs'), script);
cpSync(path.join(repo, 'public', 'scripts', 'lib', 'validate-localized.mjs'),
  path.join(path.dirname(script), 'lib', 'validate-localized.mjs'));
cpSync(path.join(repo, 'public', 'spec', 'v2', 'metadata', 'schema.json'), schema);

const valid = JSON.stringify({
  tool: { name: 'Example', description: 'Example tool', keywords: ['example'] },
  seo: { title: 'Example', description: 'Example tool' },
});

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

addPackage('image', 'valid', { en: { metadata: './metadata/en.json' } }, { 'metadata/en.json': valid });
addPackage('text', 'valid', {
  en: { metadata: './metadata/en.json' },
  fr: { metadata: './custom/fr.json' },
}, { 'metadata/en.json': valid, 'custom/fr.json': valid });
addPackage('text', 'invalid', { en: { metadata: './metadata/en.json' } }, {
  'metadata/en.json': JSON.stringify({ tool: { name: 'Example' }, seo: {} }),
  'metadata/nested/extra.json': '{',
});
addPackage('text', 'missing', { en: { metadata: './metadata/en.json' } });
addPackage('drafts', 'experimental', { en: { metadata: './metadata/en.json' } }, { 'metadata/en.json': valid });
mkdirSync(path.join(fixture, 'drafts', 'incomplete'), { recursive: true });
addPackage('dev', 'ignored', { en: { metadata: './metadata/en.json' } });
mkdirSync(path.join(fixture, 'text', 'unrelated'), { recursive: true });
mkdirSync(path.join(fixture, 'empty'));
after(() => rmSync(fixture, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: fixture });
  assert.ifError(result.error);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('validates discovered metadata and declared locale files, continuing after failures', () => {
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.output, /3 passed, 3 failed/);
  assert.match(result.output, /PASS drafts\/experimental\/metadata\/en\.json/);
  assert.match(result.output, /FAIL drafts\/incomplete[\s\S]*manifest\.json: ENOENT/);
  assert.match(result.output, /PASS text\/valid\/custom\/fr\.json/);
  assert.match(result.output, /text\/invalid\/metadata\/en\.json:[\s\S]*\/tool must have required property 'description'/);
  assert.match(result.output, /text\/invalid\/metadata\/nested\/extra\.json/);
  assert.match(result.output, /text\/missing\/metadata\/en\.json: ENOENT/);
  assert.doesNotMatch(result.output, /dev\/ignored|text\/unrelated/);
  assert.equal((result.output.match(/PASS text\/valid\/metadata\/en\.json/g) || []).length, 1);
});

test('supports package selectors and reports ambiguous or invalid selections', () => {
  for (const selector of ['image', 'image/valid', 'image\\valid', 'drafts/experimental']) {
    const result = run(selector);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /1 passed, 0 failed/);
    assert.doesNotMatch(result.output, /text\/valid/);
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

test('reports invalid manifest paths and validates unreferenced hidden metadata', () => {
  addPackage('checks', 'invalid-path', { en: { metadata: './../outside.json' } });
  addPackage('checks', 'empty-locales', {});
  addPackage('checks', 'hidden', { en: { metadata: './metadata/en.json' } }, {
    'metadata/en.json': valid,
    'metadata/.extra.json': '{}',
  });
  const missing = path.join(fixture, 'checks', 'missing-manifest');
  mkdirSync(path.join(missing, 'metadata'), { recursive: true });
  writeFileSync(path.join(missing, 'metadata', 'en.json'), valid);
  const result = run('checks');
  assert.equal(result.status, 1);
  assert.match(result.output, /invalid metadata path for locale "en"/);
  assert.match(result.output, /Expected nonempty resources\.localization\.locales/);
  assert.match(result.output, /No metadata JSON files found/);
  assert.match(result.output, /manifest\.json: ENOENT/);
  assert.match(result.output, /metadata\/\.extra\.json/);
  assert.match(result.output, /0 passed, 4 failed/);
});
