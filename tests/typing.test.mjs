import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TypingSession, makePassage } from '../src/typing.ts';

test('timer starts with first character, ends exactly at the deadline, and freezes stats', () => {
  const session = new TypingSession('hello world and more', 15);
  assert.equal(session.remaining(5000), 15);
  assert.equal(session.tick(5000), false);
  for (const [i, char] of [...'hello'].entries()) session.input(char, 1000 + i * 100);
  assert.equal(session.remaining(2000), 14);
  assert.equal(session.input(' ', 16000), false);
  assert.equal(session.endedAt, 16000);
  assert.deepEqual(session.stats(50000), { wpm: 4, accuracy: 100, correct: 5, errors: 0 });
  session.backspace(50000);
  assert.equal(session.typed, 'hello');
});

test('correcting mistakes repairs net WPM but does not erase accuracy history', () => {
  const session = new TypingSession('hello there', 30);
  session.input('x', 0);
  session.backspace(100);
  for (const char of 'hello') session.input(char, 200);
  assert.deepEqual(session.stats(30000), { wpm: 2, accuracy: 83, correct: 5, errors: 1 });
});

test('uncorrected wrong characters do not count toward WPM', () => {
  const session = new TypingSession('abcdefghij', 30);
  for (const char of 'abxxe') session.input(char, 0);
  assert.deepEqual(session.stats(30000), { wpm: 1, accuracy: 60, correct: 3, errors: 2 });
  session.tick(30001);
  assert.equal(session.endedAt, 30000);
});

test('finishing a passage ends immediately and rejects more input', () => {
  const session = new TypingSession('hi', 15);
  session.input('h', 1000);
  session.input('i', 2000);
  assert.equal(session.endedAt, 2000);
  assert.equal(session.input('!', 3000), false);
  assert.equal(session.stats(3000).wpm, 24);
});

test('empty sessions and zero elapsed time return finite metrics', () => {
  const session = new TypingSession('test', 15);
  assert.equal(session.stats(0).wpm, 0);
  assert.equal(session.stats(0).accuracy, 100);
  session.input('t', 0);
  assert.equal(session.stats(0).wpm, 0);
  assert.equal(session.input('Enter', 1), false);
});

test('drills generate enough text and keep their intended character sets', () => {
  for (const drill of ['words', 'home', 'symbols']) {
    const text = makePassage(drill, () => 0);
    assert.equal(text.split(' ').length, 240);
    assert.ok(!text.includes('undefined'));
    if (drill === 'home') assert.match(text, /^[asdfjkl; ]+$/);
    if (drill === 'symbols') assert.match(text, /[()[\]{}]/);
  }
});
