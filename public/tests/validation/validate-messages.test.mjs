import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const fixture = mkdtempSync(path.join(repo, '.messages-validation-test-'));
const script = path.join(fixture, 'public', 'scripts', 'validate-messages.mjs');
const schema = path.join(fixture, 'public', 'spec', 'v2', 'messages', 'schema.json');
mkdirSync(path.dirname(script), { recursive: true });
mkdirSync(path.join(path.dirname(script), 'lib'), { recursive: true });
mkdirSync(path.dirname(schema), { recursive: true });
cpSync(path.join(repo, 'public', 'scripts', 'validate-messages.mjs'), script);
cpSync(path.join(repo, 'public', 'scripts', 'lib', 'validate-localized.mjs'),
  path.join(path.dirname(script), 'lib', 'validate-localized.mjs'));
cpSync(path.join(repo, 'public', 'spec', 'v2', 'messages', 'schema.json'), schema);

const valid = JSON.stringify({ input: { text: 'Text' }, actions: { run: 'Run' }, output: { result: 'Result' } });

function addPackage(domain, name, locales, files = {}) {
  const directory = path.join(fixture, domain, name);
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, 'manifest.json'), JSON.stringify({
    resources: { localization: { locales } },
  }));
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(directory, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}

addPackage('image', 'valid', { en: { messages: './messages/en.json' } }, { 'messages/en.json': valid });
addPackage('text', 'valid', {
  en: { messages: './messages/en.json' },
  fr: { messages: './custom/fr.json' },
}, { 'messages/en.json': valid, 'custom/fr.json': valid });
addPackage('text', 'invalid', { en: { messages: './messages/en.json' } }, {
  'messages/en.json': JSON.stringify({ input: {}, actions: { run: 'Run' }, output: { result: 'Result' } }),
  'messages/nested/extra.json': '{',
});
addPackage('text', 'missing', { en: { messages: './messages/en.json' } });
addPackage('drafts', 'experimental', { en: { messages: './messages/en.json' } }, { 'messages/en.json': valid });
mkdirSync(path.join(fixture, 'drafts', 'incomplete'), { recursive: true });
addPackage('dev', 'ignored', { en: { messages: './messages/en.json' } });
mkdirSync(path.join(fixture, 'text', 'unrelated'), { recursive: true });
mkdirSync(path.join(fixture, 'empty'));
after(() => rmSync(fixture, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: fixture });
  assert.ifError(result.error);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('validates all message files and declared locales, continuing after failures', () => {
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.output, /3 passed, 3 failed/);
  assert.match(result.output, /PASS drafts\/experimental\/messages\/en\.json/);
  assert.match(result.output, /FAIL drafts\/incomplete[\s\S]*manifest\.json: ENOENT/);
  assert.match(result.output, /PASS text\/valid\/custom\/fr\.json/);
  assert.match(result.output, /text\/invalid\/messages\/en\.json:[\s\S]*\/input must NOT have fewer than 1 properties/);
  assert.match(result.output, /text\/invalid\/messages\/nested\/extra\.json/);
  assert.match(result.output, /text\/missing\/messages\/en\.json: ENOENT/);
  assert.doesNotMatch(result.output, /dev\/ignored|text\/unrelated/);
  assert.equal((result.output.match(/PASS text\/valid\/messages\/en\.json/g) || []).length, 1);
});

test('supports domain, tool ID, qualified paths, help and invalid selections', () => {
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

test('reports malformed manifests, missing locales, and unsafe paths', () => {
  addPackage('checks', 'invalid-path', { en: { messages: './../outside.json' } });
  addPackage('checks', 'empty-locales', {});
  const directory = path.join(fixture, 'checks', 'malformed');
  mkdirSync(path.join(directory, 'messages'), { recursive: true });
  writeFileSync(path.join(directory, 'manifest.json'), '{');
  writeFileSync(path.join(directory, 'messages', 'en.json'), valid);
  const missing = path.join(fixture, 'checks', 'missing-manifest');
  mkdirSync(path.join(missing, 'messages'), { recursive: true });
  writeFileSync(path.join(missing, 'messages', 'en.json'), valid);
  const result = run('checks');
  assert.equal(result.status, 1);
  assert.match(result.output, /invalid messages path for locale "en"/);
  assert.match(result.output, /Expected nonempty resources\.localization\.locales/);
  assert.match(result.output, /No message JSON files found/);
  assert.match(result.output, /manifest\.json: ENOENT/);
  assert.match(result.output, /PASS checks\/malformed\/messages\/en\.json/);
  assert.match(result.output, /0 passed, 4 failed/);
});

test('supports custom message locations and checks hidden JSON files', () => {
  addPackage('locations', 'custom', { en: { messages: './custom//en.json' } }, { 'custom/en.json': valid });
  addPackage('locations', 'hidden', { en: { messages: './messages/en.json' } }, {
    'messages/en.json': valid,
    'messages/.extra.json': '{}',
  });
  const custom = run('custom');
  assert.equal(custom.status, 0, custom.output);
  assert.match(custom.output, /PASS locations\/custom\/custom\/en\.json/);
  const hidden = run('hidden');
  assert.equal(hidden.status, 1);
  assert.match(hidden.output, /messages\/\.extra\.json/);
});
