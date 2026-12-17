import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readJson = (...parts) => JSON.parse(readFileSync(path.join(root, ...parts), 'utf8'));
const validate = new Ajv2020({ allErrors: true, strict: true }).compile(
  readJson('public', 'spec', 'v2', 'messages', 'schema.json'),
);
const example = readJson('text', 'slugify', 'messages', 'en.json');

test('requires the blank template to be populated before validation', () => {
  const template = readJson('public', 'spec', 'v2', 'messages', 'template.json');
  assert.equal(validate(template), false);
  for (const group of Object.values(template)) {
    for (const [key, value] of Object.entries(group)) {
      assert.equal(value, '');
      group[key] = 'Example label';
    }
  }
  assert.equal(validate(template), true, JSON.stringify(validate.errors));
});

test('accepts all locales of the existing example tools', () => {
  for (const [domain, tool] of [['text', 'slugify'], ['text', 'case-converter'], ['math', 'number-base']]) {
    const manifest = readJson(domain, tool, 'manifest.json');
    for (const { messages } of Object.values(manifest.resources.localization.locales)) {
      const value = readJson(domain, tool, messages);
      assert.equal(validate(value), true, `${domain}/${tool}/${messages}: ${JSON.stringify(validate.errors)}`);
    }
  }
});

test('enforces message length limits for each group using Unicode characters', () => {
  for (const [group, key] of [['input', 'text'], ['actions', 'run'], ['output', 'result']]) {
    for (const [length, expected] of [[1, true], [512, true], [513, false]]) {
      const value = structuredClone(example);
      value[group][key] = '😀'.repeat(length);
      assert.equal(validate(value), expected, `${group}.${key} length ${length}`);
    }
  }
});

test('rejects empty, padded, multiline and control-character messages in each group', () => {
  for (const [group, key] of [['input', 'text'], ['actions', 'run'], ['output', 'result']]) {
    for (const text of ['', ' ', ' text', 'text ', 'text\nmore', 'text\u0000more', 'text\u2028more']) {
      const value = structuredClone(example);
      value[group][key] = text;
      assert.equal(validate(value), false, `${group}.${key}: ${JSON.stringify(text)}`);
    }
  }
});

test('accepts locale-appropriate capitalization, punctuation and scripts', () => {
  const value = {
    input: { text: 'iOS と URL' },
    actions: { run: '変換' },
    output: { result: 'résultat !' },
  };
  assert.equal(validate(value), true, JSON.stringify(validate.errors));
});
