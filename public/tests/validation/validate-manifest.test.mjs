import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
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
const readJson = (...parts) => JSON.parse(readFileSync(path.join(repo, ...parts), 'utf8'));
const ajv = new Ajv2020({ allErrors: true });
const validate = ajv.compile(readJson('public', 'spec', 'v2', 'manifest', 'schema.json'));
const validateMessages = ajv.compile(readJson('public', 'spec', 'v2', 'messages', 'schema.json'));

function packageDirectory(domain, name, content) {
  const directory = path.join(fixture, domain, name);
  mkdirSync(directory, { recursive: true });
  if (content !== undefined) writeFileSync(path.join(directory, 'manifest.json'), content);
}

packageDirectory('text', 'slugify', JSON.stringify(validManifest));
packageDirectory('text', 'invalid', JSON.stringify({
  ...validManifest, schemaVersion: 1, identity: { ...validManifest.identity, id: 'invalid' },
}));
packageDirectory('text', 'malformed', '{');
packageDirectory('text', 'missing');
packageDirectory('image', 'slugify', JSON.stringify({
  ...validManifest, identity: { ...validManifest.identity, id: 'image-slugify' },
}));
packageDirectory('drafts', 'experimental', JSON.stringify({
  ...validManifest, identity: { ...validManifest.identity, id: 'experimental' },
}));
packageDirectory('drafts', 'incomplete');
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
  assert.match(result.output, /PASS drafts\/experimental\/manifest\.json/);
  assert.match(result.output, /FAIL drafts\/incomplete\/manifest\.json/);
  assert.match(result.output, /3 passed, 4 failed/);
});

test('selects a domain or a specific package path', () => {
  for (const selector of ['image', 'image/slugify', 'image\\slugify', 'drafts/experimental']) {
    const result = run(selector);
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /1 passed, 0 failed/);
    assert.doesNotMatch(result.output, /text\/invalid/);
  }
  const result = run('invalid');
  assert.equal(result.status, 1);
  assert.match(result.output, /FAIL text\/invalid\/manifest\.json/);
  assert.doesNotMatch(result.output, /FAIL text\/malformed/);
  assert.match(result.output, /WARN text\/malformed\/manifest\.json: cannot check tool ID/);
  const domain = run('text');
  assert.equal(domain.status, 1);
  assert.match(domain.output, /1 passed, 3 failed/);
  assert.doesNotMatch(domain.output, /image\/slugify/);
  const drafts = run('drafts');
  assert.equal(drafts.status, 1);
  assert.match(drafts.output, /1 passed, 1 failed/);
  assert.match(drafts.output, /FAIL drafts\/incomplete\/manifest\.json/);
});

test('detects duplicate IDs across domains and drafts, including outside a selection', () => {
  const first = path.join(fixture, 'math', 'duplicate');
  const second = path.join(fixture, 'drafts', 'duplicate');
  try {
    packageDirectory('math', 'duplicate', JSON.stringify({
      ...validManifest, identity: { ...validManifest.identity, id: 'shared-id' },
    }));
    packageDirectory('drafts', 'duplicate', JSON.stringify({
      ...validManifest, schemaVersion: 1, identity: { ...validManifest.identity, id: 'shared-id' },
    }));

    for (const [selector, other] of [
      ['math/duplicate', 'drafts/duplicate'],
      ['drafts/duplicate', 'math/duplicate'],
    ]) {
      const result = run(selector);
      assert.equal(result.status, 1, result.output);
      assert.match(result.output, /\/identity\/id "shared-id" is not globally unique/);
      assert.ok(result.output.includes(`${other}/manifest.json`), result.output);
      assert.match(result.output, /0 passed, 1 failed/);
    }
    const all = run();
    assert.match(all.output, /3 passed, 6 failed/);
    assert.match(all.output, /\/schemaVersion must be equal to constant/);
    assert.equal(run('text/slugify').status, 0);
  } finally {
    rmSync(first, { recursive: true, force: true });
    rmSync(second, { recursive: true, force: true });
  }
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

test('accepts multiple UI controls and optional content while validating declared resources', () => {
  const manifest = structuredClone(validManifest);
  manifest.ui.inputs.push(
    { id: 'first', component: 'text-input', labelKey: 'input.first' },
    { id: 'second', component: 'text-input', labelKey: 'input.second' },
  );
  manifest.ui.outputs.push({ id: 'other', component: 'output', labelKey: 'output.other' });
  manifest.resources.localization.locales.fr = {
    metadata: './metadata/fr.json', messages: './messages/fr.json', content: './content/fr.mdx',
  };
  assert.equal(validate(manifest), true, JSON.stringify(validate.errors));

  const noContent = structuredClone(manifest);
  delete noContent.resources.localization.locales.fr.content;
  assert.equal(validate(noContent), true, JSON.stringify(validate.errors));
  noContent.resources.localization.locales.en.content = './content/en.txt';
  assert.equal(validate(noContent), false);
  delete noContent.resources.localization.locales.en.content;
  delete noContent.resources.localization.locales.en.metadata;
  assert.equal(validate(noContent), false);
});

test('requires the implementation to be exactly ./tool.js', () => {
  for (const [implementation, expected] of [
    ['./tool.js', true],
    ['./tool.mjs', false],
    ['./other.js', false],
    ['./nested/tool.js', false],
    ['tool.js', false],
    ['./tool.js/../tool.js', false],
  ]) {
    const manifest = structuredClone(validManifest);
    manifest.resources.implementation = implementation;
    assert.equal(validate(manifest), expected, implementation);
  }
});

test('validates selector options on inputs and actions without weakening other actions', () => {
  const manifest = readJson('math', 'number-base', 'manifest.json');
  const selector = manifest.ui.actions[0];
  for (const invalid of [[], [{ value: '2' }], [{ value: 2, label: 'Binary' }]]) {
    const copy = structuredClone(manifest);
    copy.ui.actions[0].options = invalid;
    assert.equal(validate(copy), false, JSON.stringify(invalid));
  }
  const inputSelector = structuredClone(manifest);
  inputSelector.ui.inputs.push(selector);
  assert.equal(validate(inputSelector), true, JSON.stringify(validate.errors));
  delete inputSelector.ui.inputs.at(-1).options;
  assert.equal(validate(inputSelector), true, JSON.stringify(validate.errors));

  const button = structuredClone(manifest);
  delete button.ui.actions.find(({ component }) => component === 'button').action;
  assert.equal(validate(button), false);
});

test('accepts search-selector actions and preserves their declared order', () => {
  const manifest = readJson('text', 'case-converter', 'manifest.json');
  assert.equal(validate(manifest), true, JSON.stringify(validate.errors));
  assert.deepEqual(
    manifest.ui.actions.map(({ id }) => id),
    ['format', 'acronymMode', 'lineMode', 'run'],
  );
  assert.equal(manifest.ui.actions[0].component, 'search-selector');
  assert.equal('action' in manifest.ui.actions[0], false);
});

test('validates number-base resources and behavior', async () => {
  const directory = path.join(repo, 'math', 'number-base');
  const manifest = readJson('math', 'number-base', 'manifest.json');
  const { default: tool } = await import(pathToFileURL(path.join(directory, 'tool.js')).href);
  assert.equal(validate(manifest), true, JSON.stringify(validate.errors));

  const locale = manifest.resources.localization.locales.en;
  const messages = readJson('math', 'number-base', locale.messages);
  const metadata = readJson('math', 'number-base', locale.metadata);
  for (const group of ['inputs', 'actions', 'outputs']) {
    for (const item of manifest.ui[group]) {
      const [section, key] = item.labelKey.split('.');
      assert.ok(messages[section]?.[key], `Missing message for ${item.labelKey}`);
    }
  }
  const validateMetadata = ajv.compile(readJson('public', 'spec', 'v2', 'metadata', 'schema.json'));
  assert.equal(validateMetadata(metadata), true, JSON.stringify(validateMetadata.errors));
  assert.equal(validateMessages(messages), true, JSON.stringify(validateMessages.errors));
  assert.equal(tool.run({ number: 'ff', fromBase: '16', toBase: '2' }), '11111111');
});

test('localized option labels allow exactly one valid label or message key', () => {
  for (const [option, expected] of [
    [{ value: '2', label: '2 (Binary)' }, true],
    [{ value: '2', labelKey: 'actions.baseBinary' }, true],
    [{ value: '2' }, false],
    [{ value: '2', label: 'Binary', labelKey: 'actions.baseBinary' }, false],
    [{ value: '2', labelKey: '' }, false],
    [{ value: '2', labelKey: '2.binary' }, false],
    [{ value: 2, labelKey: 'actions.baseBinary' }, false],
  ]) {
    for (const group of ['inputs', 'actions']) {
      const manifest = structuredClone(validManifest);
      manifest.ui[group].push({
        id: 'base',
        component: 'selector',
        labelKey: 'actions.base',
        options: [option],
      });
      assert.equal(validate(manifest), expected, `${group}: ${JSON.stringify(option)} ${JSON.stringify(validate.errors)}`);
    }
  }
});

test('localized option labels preserve number-base choices in every locale', () => {
  const manifest = readJson('math', 'number-base', 'manifest.json');
  const expected = new Map([
    ['2', '2 (Binary)'],
    ['8', '8 (Octal)'],
    ['10', '10 (Decimal)'],
    ['16', '16 (Hexadecimal)'],
  ]);
  const schemaFixture = structuredClone(validManifest);
  schemaFixture.ui = manifest.ui;
  assert.equal(validate(schemaFixture), true, JSON.stringify(validate.errors));
  assert.deepEqual(manifest.ui.actions.find((item) => item.id === 'fromBase').options,
    manifest.ui.actions.find((item) => item.id === 'toBase').options);
  for (const [locale, resources] of Object.entries(manifest.resources.localization.locales)) {
    const messages = readJson('math', 'number-base', resources.messages);
    assert.equal(validateMessages(messages), true, JSON.stringify(validateMessages.errors));
    for (const id of ['fromBase', 'toBase']) {
      const options = manifest.ui.actions.find((item) => item.id === id).options;
      assert.deepEqual(options.map((option) => option.value),
        Array.from({ length: 35 }, (_, index) => String(index + 2)));
      for (const option of options) {
        assert.equal(Boolean(option.labelKey), expected.has(option.value));
        if (option.labelKey) {
          const [section, key] = option.labelKey.split('.');
          assert.ok(messages[section]?.[key], `${locale}: missing ${option.labelKey}`);
          if (locale === 'en') assert.equal(messages[section][key], expected.get(option.value));
        } else {
          assert.equal(option.label, option.value);
        }
      }
    }
  }
});
