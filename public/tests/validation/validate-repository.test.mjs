import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const fixture = mkdtempSync(path.join(repo, '.repository-validation-test-'));
const scripts = path.join(fixture, 'public', 'scripts');
const script = path.join(scripts, 'validate-repository.mjs');
mkdirSync(scripts, { recursive: true });
for (const name of ['repository', 'manifest', 'tool', 'content', 'messages', 'metadata']) {
  cpSync(path.join(repo, 'public', 'scripts', `validate-${name}.mjs`), path.join(scripts, `validate-${name}.mjs`));
}
cpSync(path.join(repo, 'public', 'scripts', 'lib'), path.join(scripts, 'lib'), { recursive: true });
cpSync(path.join(repo, 'public', 'spec', 'v2'), path.join(fixture, 'public', 'spec', 'v2'), { recursive: true });
for (const [domain, name] of [['math', 'number-base'], ['text', 'slugify']]) {
  cpSync(path.join(repo, domain, name), path.join(fixture, domain, name), { recursive: true });
}
cpSync(path.join(repo, 'text', 'slugify'), path.join(fixture, 'drafts', 'slugify'), { recursive: true });
const draftManifestPath = path.join(fixture, 'drafts', 'slugify', 'manifest.json');
const draftManifest = JSON.parse(readFileSync(draftManifestPath, 'utf8'));
draftManifest.identity.id = 'draft-slugify';
writeFileSync(draftManifestPath, JSON.stringify(draftManifest));
const draftToolPath = path.join(fixture, 'drafts', 'slugify', 'tool.js');
writeFileSync(draftToolPath, readFileSync(draftToolPath, 'utf8').replace(/\bslugify\b/g, 'draftSlugify'));
after(() => rmSync(fixture, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: fixture });
  assert.ifError(result.error);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('runs all validators, preserves warnings, and summarizes package and validator results', () => {
  const result = run();
  assert.equal(result.status, 0, result.output);
  for (const target of ['MANIFEST', 'TOOL', 'CONTENT', 'MESSAGES', 'METADATA']) {
    assert.match(result.output, new RegExp(`--- ${target}: (PASS|WARN) ---`));
  }
  assert.match(result.output, /WARN math\/number-base \(no content\)/);
  assert.match(result.output, /PASS drafts\/slugify\/manifest\.json/);
  assert.match(result.output, /PASS\s+manifest\s+3 passed, 0 warned, 0 failed/);
  assert.match(result.output, /WARN\s+content\s+2 passed, 1 warned, 0 failed/);
  assert.match(result.output, /Validators: 4 passed, 1 warned, 0 failed, 0 errors/);
  assert.match(result.output, /Overall: PASS WITH WARNINGS/);
});

test('passes domain, ID, and qualified path selectors to all validators', () => {
  for (const selector of ['text', 'text/slugify', 'text\\slugify']) {
    const result = run(selector);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /PASS text\/slugify\/manifest\.json/);
    assert.doesNotMatch(result.output, /math\/number-base|drafts\/slugify/);
    assert.match(result.output, /Validators: 5 passed, 0 warned, 0 failed, 0 errors/);
    assert.match(result.output, /Overall: PASS/);
  }
  const draft = run('drafts/slugify');
  assert.equal(draft.status, 0, draft.output);
  assert.match(draft.output, /PASS drafts\/slugify\/manifest\.json/);
  const id = run('number-base');
  assert.equal(id.status, 0, id.output);
  assert.match(id.output, /WARN math\/number-base \(no content\)/);
});

test('continues after validation failures and preserves their diagnostics', () => {
  const manifestPath = path.join(fixture, 'drafts', 'slugify', 'manifest.json');
  const contentPath = path.join(fixture, 'drafts', 'slugify', 'content', 'en.mdx');
  const manifest = readFileSync(manifestPath, 'utf8');
  const content = readFileSync(contentPath, 'utf8');
  try {
    writeFileSync(manifestPath, JSON.stringify({ ...JSON.parse(manifest), schemaVersion: 1 }));
    writeFileSync(contentPath, '# Invalid heading\n');
    const result = run('drafts/slugify');
    assert.equal(result.status, 1);
    assert.match(result.output, /--- MANIFEST: FAIL ---/);
    assert.match(result.output, /\/schemaVersion must be equal to constant/);
    assert.match(result.output, /--- TOOL: PASS ---/);
    assert.match(result.output, /--- CONTENT: FAIL ---/);
    assert.match(result.output, /H1 "Invalid heading" is not allowed/);
    assert.match(result.output, /--- MESSAGES: PASS ---/);
    assert.match(result.output, /--- METADATA: PASS ---/);
    assert.match(result.output, /Validators: 3 passed, 0 warned, 2 failed, 0 errors/);
    assert.match(result.output, /Overall: FAIL/);
  } finally {
    writeFileSync(manifestPath, manifest);
    writeFileSync(contentPath, content);
  }
});

test('reports tool ID collisions outside the selected package', () => {
  const manifest = readFileSync(draftManifestPath, 'utf8');
  try {
    const duplicate = JSON.parse(manifest);
    duplicate.identity.id = 'slugify';
    writeFileSync(draftManifestPath, JSON.stringify(duplicate));
    const result = run('text/slugify');
    assert.equal(result.status, 1);
    assert.match(result.output, /--- MANIFEST: FAIL ---/);
    assert.match(result.output, /"slugify" is not globally unique; also used by drafts\/slugify\/manifest\.json/);
    assert.match(result.output, /FAIL\s+manifest\s+0 passed, 0 warned, 1 failed/);
  } finally {
    writeFileSync(draftManifestPath, manifest);
  }
});

test('reports execution errors and still runs later validators', () => {
  const tool = path.join(scripts, 'validate-tool.mjs');
  const backup = path.join(scripts, 'validate-tool.backup');
  renameSync(tool, backup);
  try {
    const result = run('text/slugify');
    assert.equal(result.status, 1);
    assert.match(result.output, /--- TOOL: ERROR ---/);
    assert.match(result.output, /No validator summary \(exit code 1\)/);
    assert.match(result.output, /--- CONTENT: PASS ---/);
    assert.match(result.output, /--- METADATA: PASS ---/);
    assert.match(result.output, /Validators: 4 passed, 0 warned, 0 failed, 1 errors/);
  } finally {
    renameSync(backup, tool);
  }
});

test('surfaces selection and usage errors', () => {
  for (const [selector, expected] of [
    ['slugify', /ambiguous.*drafts\/slugify.*text\/slugify/],
    ['unknown', /No domain or package found/],
  ]) {
    const result = run(selector);
    assert.equal(result.status, 1);
    assert.match(result.output, expected);
    assert.match(result.output, /Validators: 0 passed, 0 warned, 0 failed, 5 errors/);
  }
  const invalid = run('text', 'slugify');
  assert.equal(invalid.status, 1);
  assert.match(invalid.output, /Invalid arguments/);
  assert.doesNotMatch(invalid.output, /--- MANIFEST:/);
  assert.match(run('--help').output, /Usage:/);
});
