import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseKeymap, sampleKeymap } from '../src/keymap.ts';

test('sample keymap round-trips with 58 keys per layer', () => {
  const parsed = parseKeymap(JSON.stringify(sampleKeymap));
  assert.deepEqual(parsed, sampleKeymap);
  for (const layer of parsed.layers) {
    assert.equal([...layer.left.flat(), ...layer.right.flat()].length, 58);
  }
});

test('custom key labels and output are preserved without executing content', () => {
  const custom = structuredClone(sampleKeymap);
  custom.name = '<custom>';
  custom.layers[0].left[0][0] = { label: '<b>', output: '<', code: 'Backquote' };
  assert.deepEqual(parseKeymap(JSON.stringify(custom)), custom);
});

test('import rejects invalid JSON, empty layouts, malformed rows, and oversized files', () => {
  assert.throws(() => parseKeymap('not json'), /Invalid JSON/);
  assert.throws(() => parseKeymap('null'), /JSON object/);
  assert.throws(() => parseKeymap('{"name":"mine","layers":[]}'), /between 1 and 8/);
  assert.throws(() => parseKeymap(' '.repeat(100001)), /100 KB/);
  const custom = structuredClone(sampleKeymap);
  custom.layers[0].left[0].pop();
  assert.throws(() => parseKeymap(JSON.stringify(custom)), /row 1 must have 6 keys/);
});

test('import rejects invalid key properties rather than silently accepting them', () => {
  for (const invalid of [{ label: '' }, { label: 'a', output: 1 }, { label: 'a', code: {} }]) {
    const custom = structuredClone(sampleKeymap);
    custom.layers[0].right[2][2] = invalid;
    assert.throws(() => parseKeymap(JSON.stringify(custom)));
  }
});
