import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readJson = (...parts) => JSON.parse(readFileSync(path.join(root, ...parts), 'utf8'));
const validate = new Ajv2020({ allErrors: true, strict: true }).compile(
  readJson('public', 'spec', 'v2', 'metadata', 'schema.json'),
);
const example = readJson('text', 'slugify', 'metadata', 'en.json');

test('accepts metadata for all locales of the existing example tools', () => {
  for (const [domain, tool] of [['text', 'slugify'], ['text', 'case-converter']]) {
    const manifest = readJson(domain, tool, 'manifest.json');
    for (const { metadata } of Object.values(manifest.resources.localization.locales)) {
      const value = readJson(domain, tool, metadata);
      assert.equal(validate(value), true, `${domain}/${tool}/${metadata}: ${JSON.stringify(validate.errors)}`);
    }
  }
});

test('enforces field-specific length limits, including Unicode characters', () => {
  for (const [group, field, limit] of [
    ['tool', 'name', 128],
    ['tool', 'description', 512],
    ['tool', 'keywords', 128],
    ['seo', 'title', 200],
    ['seo', 'description', 512],
  ]) {
    for (const [length, expected] of [[limit, true], [limit + 1, false]]) {
      const value = structuredClone(example);
      const text = '😀'.repeat(length);
      value[group][field] = field === 'keywords' ? [text] : text;
      assert.equal(validate(value), expected, `${group}.${field} length ${length}`);
    }
  }
});

test('rejects empty, padded, multiline and control-character strings in each field', () => {
  for (const [group, field] of [
    ['tool', 'name'],
    ['tool', 'description'],
    ['tool', 'keywords'],
    ['seo', 'title'],
    ['seo', 'description'],
  ]) {
    for (const text of ['', ' ', ' text', 'text ', 'text\nmore', 'text\u0000more', 'text\u2028more']) {
      const value = structuredClone(example);
      value[group][field] = field === 'keywords' ? [text] : text;
      assert.equal(validate(value), false, `${group}.${field}: ${JSON.stringify(text)}`);
    }
  }
});

test('accepts locale-appropriate capitalization, punctuation and scripts', () => {
  const value = structuredClone(example);
  value.tool.name = 'iOS と URL';
  value.tool.description = 'テキストを変換';
  value.tool.keywords = ['URL', '変換', 'écriture'];
  value.seo.title = 'iOS: 変換';
  value.seo.description = 'Une description sans ponctuation finale';
  assert.equal(validate(value), true, JSON.stringify(validate.errors));
});
