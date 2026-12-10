import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const fixture = mkdtempSync(path.join(repo, '.manifest-validation-test-'));
const script = path.join(fixture, 'public', 'scripts', 'validate-manifest.mjs');
mkdirSync(path.dirname(script), { recursive: true });
mkdirSync(path.join(fixture, 'public', 'spec', 'v2', 'manifest'), { recursive: true });
cpSync(path.join(repo, 'public', 'scripts', 'validate-manifest.mjs'), script);
cpSync(
  path.join(repo, 'public', 'spec', 'v2', 'manifest', 'schema.json'),
  path.join(fixture, 'public', 'spec', 'v2', 'manifest', 'schema.json'),
);

const validManifest = {
  schemaVersion: 2,
  identity: { id: 'slugify', domain: 'text', version: '1.0.0', status: 'stable' },
  capabilities: { inputs: ['string'], outputs: ['string'], operations: ['transform'] },
  resources: {
    implementation: './tool.js',
    localization: {
      default: 'en',
      locales: {
        en: { metadata: './metadata/en.json', messages: './messages/en.json', content: './content/en.mdx' },
      },
    },
  },
  ui: {
    inputs: [],
    actions: [{ id: 'run', component: 'button', action: 'execute', labelKey: 'actions.run' }],
    outputs: [{ id: 'result', component: 'output', labelKey: 'output.result' }],
  },
};

function packageDirectory(domain, name, content) {
  const directory = path.join(fixture, domain, name);
  mkdirSync(directory, { recursive: true });
  if (content !== undefined) writeFileSync(path.join(directory, 'manifest.json'), content);
}

packageDirectory('text', 'slugify', JSON.stringify(validManifest));
packageDirectory('text', 'invalid', JSON.stringify({ ...validManifest, schemaVersion: 1 }));
packageDirectory('text', 'malformed', '{');
packageDirectory('text', 'missing');
packageDirectory('image', 'slugify', JSON.stringify(validManifest));
mkdirSync(path.join(fixture, 'empty'));
after(() => rmSync(fixture, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: fixture });
  assert.ifError(result.error);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('validates all packages and reports schema, JSON, and missing-file errors', () => {
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.output, /PASS text\/slugify\/manifest\.json/);
  assert.match(result.output, /FAIL text\/invalid\/manifest\.json[\s\S]*\/schemaVersion must be equal to constant/);
  assert.match(result.output, /FAIL text\/malformed\/manifest\.json/);
  assert.match(result.output, /FAIL text\/missing\/manifest\.json/);
  assert.match(result.output, /2 passed, 3 failed/);
});

test('selects a domain or a specific package path', () => {
  for (const selector of ['image', 'image/slugify', 'image\\slugify']) {
    const result = run(selector);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /1 passed, 0 failed/);
    assert.doesNotMatch(result.output, /text\/invalid/);
  }
  const result = run('invalid');
  assert.equal(result.status, 1);
  assert.match(result.output, /FAIL text\/invalid\/manifest\.json/);
  assert.doesNotMatch(result.output, /text\/malformed/);
  const domain = run('text');
  assert.equal(domain.status, 1);
  assert.match(domain.output, /1 passed, 3 failed/);
  assert.doesNotMatch(domain.output, /image\/slugify/);
});

test('rejects ambiguous, unknown, and empty selections', () => {
  for (const [selector, message] of [
    ['slugify', /ambiguous.*image\/slugify.*text\/slugify/],
    ['unknown', /No domain or package found/],
    ['empty', /No tool packages found/],
  ]) {
    const result = run(selector);
    assert.equal(result.status, 1);
    assert.match(result.output, message);
  }
});

test('shows usage and rejects extra arguments', () => {
  assert.match(execFileSync(process.execPath, [script, '--help'], { encoding: 'utf8' }), /Usage:/);
  assert.equal(run('text', 'slugify').status, 1);
  assert.equal(run('').status, 1);
});
