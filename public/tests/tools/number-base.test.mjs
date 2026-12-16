import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import tool from '../../../math/number-base/tool.js';

const manifest = JSON.parse(readFileSync(new URL('../../../math/number-base/manifest.json', import.meta.url), 'utf8'));

test('declares and returns string representations for converted numbers', () => {
  for (const [input, expected] of [
    [{ number: '10' }, '1010'],
    [{ number: '255', toBase: '16' }, 'ff'],
    [{ number: '-FF', fromBase: '16', toBase: '10' }, '-255'],
    [{ number: '9007199254740993', toBase: '10' }, '9007199254740993'],
    [{ number: '0', toBase: '36' }, '0'],
  ]) {
    const result = tool.run(input);
    assert.equal(result, expected);
    assert.ok(manifest.capabilities.outputs.includes(typeof result));
  }
});
