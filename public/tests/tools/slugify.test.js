import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import tool from '../../../text/slugify/tool.js';

const manifest = JSON.parse(readFileSync(new URL('../../../text/slugify/manifest.json', import.meta.url), 'utf8'));

test('declares and returns string slugs', () => {
  for (const [input, expected] of [
    [{}, ''],
    [{ text: 'Normalize, THIS!' }, 'normalize-this'],
    [{ text: "Jäger's résumé" }, 'jagers-resume'],
    [{ text: '½ off all stock' }, '12-off-all-stock'],
    [{ text: ' --Hello__World-- ' }, 'hello-world'],
    [{ text: '!@#$' }, ''],
  ]) {
    const result = tool.run(input);
    assert.equal(result, expected);
    assert.ok(manifest.capabilities.outputs.includes(typeof result));
  }
});
