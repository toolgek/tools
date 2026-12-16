import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import tool from '../../../text/case-converter/tool.js';

const manifest = JSON.parse(readFileSync(new URL('../../../text/case-converter/manifest.json', import.meta.url), 'utf8'));

test('declares and returns strings in each supported format', () => {
  for (const [format, expected] of [
    ['camelCase', 'helloWorld'],
    ['PascalCase', 'HelloWorld'],
    ['snake_case', 'hello_world'],
    ['SCREAMING_SNAKE_CASE', 'HELLO_WORLD'],
    ['kebab-case', 'hello-world'],
    ['dot.case', 'hello.world'],
    ['path/case', 'hello/world'],
    ['Train-Case', 'Hello-World'],
    ['SCREAMING-KEBAB-CASE', 'HELLO-WORLD'],
    ['flatcase', 'helloworld'],
    ['Title Case', 'Hello World'],
    ['Sentence case', 'Hello world'],
    ['lowercase', 'hello world'],
    ['UPPERCASE', 'HELLO WORLD'],
  ]) {
    const result = tool.run({ text: 'hello world', format });
    assert.equal(result, expected);
    assert.ok(manifest.capabilities.outputs.includes(typeof result));
  }
});

test('handles defaults, acronyms, Unicode and line modes', () => {
  for (const [input, expected] of [
    [{}, ''],
    [{ text: 'Crème brûlée' }, 'crèmeBrûlée'],
    [{ text: 'XMLHttpRequest', format: 'PascalCase' }, 'XmlHttpRequest'],
    [{ text: 'XMLHttpRequest', format: 'PascalCase', acronymMode: 'preserve' }, 'XMLHttpRequest'],
    [{ text: 'first line\r\n\r\nsecond line' }, 'firstLine\r\n\r\nsecondLine'],
    [{ text: 'first line\r\nsecond line', lineMode: 'combined' }, 'firstLineSecondLine'],
    [{ text: 'version2Update', format: 'kebab-case' }, 'version-2-update'],
  ]) {
    assert.equal(tool.run(input), expected);
  }
});

test('rejects unsupported options', () => {
  for (const input of [
    { format: 'unknown' },
    { acronymMode: 'unknown' },
    { lineMode: 'unknown' },
  ]) {
    assert.throws(() => tool.run(input), /Unsupported/);
  }
});
