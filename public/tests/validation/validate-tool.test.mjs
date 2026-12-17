import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const fixture = mkdtempSync(path.join(repo, '.tool-validation-test-'));
const script = path.join(fixture, 'public', 'scripts', 'validate-tool.mjs');
const template = path.join(fixture, 'public', 'spec', 'v2', 'tool', 'template.js');
mkdirSync(path.dirname(script), { recursive: true });
mkdirSync(path.dirname(template), { recursive: true });
cpSync(path.join(repo, 'public', 'scripts', 'validate-tool.mjs'), script);
cpSync(path.join(repo, 'public', 'spec', 'v2', 'tool', 'template.js'), template);

function addPackage(domain, name, source, manifestOverride = {}) {
  const directory = path.join(fixture, domain, name);
  mkdirSync(directory, { recursive: true });
  const manifest = {
    identity: { id: name },
    capabilities: { outputs: ['string'] },
    ui: { inputs: [{ id: 'value' }], actions: [{ id: 'run', component: 'button' }] },
    ...manifestOverride,
  };
  writeFileSync(path.join(directory, 'manifest.json'), JSON.stringify(manifest));
  if (source !== null) writeFileSync(path.join(directory, 'tool.js'), source);
}

function source(name, body = 'return input.value ?? "";') {
  const fn = name.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
  return `function ${fn}(value) { return value; }
const tool = { run(input = {}) { ${body.replace('return input.value ?? "";', `return ${fn}(input.value ?? "");`)} } };
export default tool;`;
}

addPackage('text', 'valid-tool', source('valid-tool'));
addPackage('text', 'missing-tool', null);
addPackage('text', 'invalid-input', source('invalid-input', 'return invalidInput(input.other ?? "");'));
addPackage('text', 'bad-syntax', 'const tool = {');
addPackage('image', 'valid-tool', source('valid-tool'));
addPackage('drafts', 'experimental', source('experimental'));
mkdirSync(path.join(fixture, 'drafts', 'incomplete'), { recursive: true });
addPackage('dev', 'ignored', source('ignored'));
mkdirSync(path.join(fixture, 'text', 'unrelated'), { recursive: true });
writeFileSync(path.join(fixture, 'text', 'unrelated', 'notes.txt'), 'not a package');
mkdirSync(path.join(fixture, 'empty'));
after(() => rmSync(fixture, { recursive: true, force: true }));

function run(...args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: fixture });
  assert.ifError(result.error);
  return { status: result.status, output: result.stdout + result.stderr };
}

test('discovers packages, ignores infrastructure and unrelated directories, and continues after errors', () => {
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.output, /3 passed, 4 failed/);
  assert.match(result.output, /PASS drafts\/experimental\/tool\.js/);
  assert.match(result.output, /FAIL drafts\/incomplete\/tool\.js/);
  assert.match(result.output, /FAIL text\/missing-tool\/tool\.js/);
  assert.match(result.output, /FAIL text\/bad-syntax\/tool\.js/);
  assert.match(result.output, /input\.other is not declared/);
  assert.match(result.output, /Manifest input "value" is not read/);
  assert.doesNotMatch(result.output, /dev\/ignored|text\/unrelated/);
});

test('selects domains and packages like the manifest validator', () => {
  for (const selector of ['image', 'image/valid-tool', 'image\\valid-tool', 'drafts/experimental']) {
    const result = run(selector);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /1 passed, 0 failed/);
  }
  for (const [selector, expected] of [
    ['valid-tool', /ambiguous.*image\/valid-tool.*text\/valid-tool/],
    ['unknown', /No domain or package found/],
    ['empty', /No tool packages found/],
  ]) {
    const result = run(selector);
    assert.equal(result.status, 1);
    assert.match(result.output, expected);
  }
  assert.match(run('--help').output, /Usage:/);
  assert.equal(run('text', 'valid-tool').status, 1);
  const drafts = run('drafts');
  assert.equal(drafts.status, 1);
  assert.match(drafts.output, /1 passed, 1 failed/);
  assert.match(drafts.output, /FAIL drafts\/incomplete\/tool\.js/);
});

test('checks structure and runtime behavior against the manifest', () => {
  addPackage('checks', 'wrong-return', source('wrong-return', 'wrongReturn(input.value); return "x";'));
  addPackage('checks', 'wrong-output', source('wrong-output').replace('return value;', 'return 42;'));
  addPackage('checks', 'bad-error', source('bad-error').replace('return value;', 'throw "invalid";'));
  addPackage('checks', 'valid-error', source('valid-error').replace('return value;', 'throw new Error("Enter a value.");'));
  addPackage('checks', 'no-params', source('no-params').replace('run(input = {})', 'run()'));
  addPackage('checks', 'invalid-manifest', source('invalid-manifest'), { ui: null });
  addPackage('checks', 'nested-return', source('nested-return', 'function helper() { return nestedReturn(input.value); } return "x";'));
  addPackage('checks', 'broken-import', `import './missing.js';\n${source('broken-import')}`);
  addPackage('checks', 'computed-input', source('computed-input').replace('input.value', 'input["value"]'));
  addPackage('checks', 'extra-export', `${source('extra-export')}\nexport const extra = 1;`);
  const missingManifest = path.join(fixture, 'checks', 'missing-manifest');
  mkdirSync(missingManifest, { recursive: true });
  writeFileSync(path.join(missingManifest, 'tool.js'), source('missing-manifest'));
  const result = run('checks');
  assert.equal(result.status, 1);
  assert.match(result.output, /must return the result of wrongReturn/);
  assert.match(result.output, /returned number; manifest outputs: string/);
  assert.match(result.output, /must throw an Error with a nonempty message/);
  assert.match(result.output, /PASS checks\/valid-error\/tool\.js/);
  assert.match(result.output, /must have signature run\(input = \{\}\)/);
  assert.match(result.output, /manifest\.json: Expected identity\.id/);
  assert.match(result.output, /must return the result of nestedReturn/);
  assert.match(result.output, /tool\.js could not be loaded/);
  assert.match(result.output, /not with computed properties/);
  assert.match(result.output, /The only export must be/);
  assert.match(result.output, /manifest\.json: ENOENT/);
});

test('reads the template and reports an invalid template as an execution error', () => {
  const original = readFileSync(template, 'utf8');
  try {
    writeFileSync(template, 'export default {};');
    const result = run('image');
    assert.equal(result.status, 1);
    assert.match(result.output, /tool template does not define/);
  } finally {
    writeFileSync(template, original);
  }
});
