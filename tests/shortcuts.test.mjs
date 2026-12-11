import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DoubleSpaceShortcut } from '../src/shortcuts.ts';

const space = {
  key: ' ', repeat: false, isComposing: false,
  ctrlKey: false, altKey: false, metaKey: false, shiftKey: false,
};

test('only two consecutive Space taps within 500 ms trigger the shortcut', () => {
  const shortcut = new DoubleSpaceShortcut();
  assert.equal(shortcut.handle(space, 0, true), 'waiting');
  assert.equal(shortcut.handle(space, 500, true), 'triggered');
  assert.equal(shortcut.handle(space, 600, true), 'waiting');
  assert.equal(shortcut.handle(space, 1101, true), 'waiting');
  assert.equal(shortcut.handle(space, 1200, true), 'triggered');
});

test('spaces during an active test or unfinished lesson cannot arm the shortcut', () => {
  const shortcut = new DoubleSpaceShortcut();
  assert.equal(shortcut.handle(space, 0, false), 'ignored');
  assert.equal(shortcut.handle(space, 100, true), 'waiting');
  assert.equal(shortcut.handle(space, 200, false), 'ignored');
  assert.equal(shortcut.handle(space, 300, true), 'waiting');
});

test('holding Space, composing, modifiers, and intervening keys cannot trigger it', () => {
  for (const change of [
    { repeat: true }, { isComposing: true }, { ctrlKey: true },
    { altKey: true }, { metaKey: true }, { shiftKey: true }, { key: 'j' },
  ]) {
    const shortcut = new DoubleSpaceShortcut();
    shortcut.handle(space, 0, true);
    assert.notEqual(shortcut.handle({ ...space, ...change }, 100, true), 'triggered');
    assert.equal(shortcut.handle(space, 200, true), 'waiting');
  }
});

test('resetting on navigation, clicks or focus loss discards the first tap', () => {
  const shortcut = new DoubleSpaceShortcut();
  shortcut.handle(space, 0, true);
  shortcut.reset();
  assert.equal(shortcut.handle(space, 100, true), 'waiting');
  assert.equal(shortcut.handle(space, 200, true), 'triggered');
});
