import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessons, lessonStage } from '../src/lessons.ts';
import { emptyProgress, parseProgress } from '../src/storage.ts';
import { sampleKeymap } from '../src/keymap.ts';

test('editing lessons reject their initial document and require Normal mode', () => {
  for (const lesson of lessons.filter(item => item.kind === 'exercise' && !item.stages && item.initial !== item.target)) {
    assert.equal(lesson.complete({ doc: lesson.initial, cursor: lesson.cursor ?? 0, normal: true }), false, lesson.id);
    assert.equal(lesson.complete({ doc: lesson.target, cursor: 0, normal: false }), false, lesson.id);
    assert.equal(lesson.complete({ doc: lesson.target, cursor: 0, normal: true }), true, lesson.id);
  }
});

test('movement lessons require the intended cursor position and unchanged text', () => {
  const targets = { movement: 'X', words: 'flow', search: 'sofle' };
  for (const lesson of lessons.filter(item => item.kind === 'exercise' && item.id in targets)) {
    const cursor = lesson.target.indexOf(targets[lesson.id]);
    assert.equal(lesson.complete({ doc: lesson.initial, cursor: 0, normal: true }), false);
    assert.equal(lesson.complete({ doc: lesson.target, cursor, normal: true }), true);
    assert.equal(lesson.complete({ doc: `${lesson.target}!`, cursor, normal: true }), false);
  }
});

test('multi-step exercises require each checkpoint and a return to Normal mode', () => {
  for (const lesson of lessons.filter(item => item.kind === 'exercise' && item.stages)) {
    let previous = { doc: lesson.initial, cursor: lesson.cursor ?? 0, normal: true };
    for (let index = 0; index < lesson.stages.length; index++) {
      const stage = lessonStage(lesson, index);
      assert.equal(stage.complete(previous), false, `${lesson.id}: checkpoint ${index + 1} must require work`);
      const solved = { doc: stage.target, cursor: stage.targetCursor ?? 0, normal: true };
      assert.equal(stage.complete(solved), true, `${lesson.id}: valid checkpoint`);
      assert.equal(stage.complete({ ...solved, normal: false }), false, `${lesson.id}: requires Normal mode`);
      assert.equal(stage.complete({ ...solved, doc: `${stage.target}!` }), false, `${lesson.id}: text must match`);
      previous = solved;
    }
  }
});

test('every numbered topic in the supplied two tutors is represented', () => {
  const represented = new Set(lessons.flatMap(lesson => lesson.sources));
  const topicCounts = [6, 7, 4, 4, 4, 5, 3];
  for (const [section, count] of topicCounts.entries()) {
    for (let topic = 1; topic <= count; topic++) {
      const source = `1.${section + 1}.${topic}`;
      assert.ok(represented.has(source), `Missing tutor topic ${source}`);
    }
  }
  for (let topic = 1; topic <= 6; topic++) assert.ok(represented.has(`2.1.${topic}`));
});

test('terminal-only lessons use explicit reference assessments, not editable fake shells', () => {
  for (const id of ['terminal-files', 'terminal-shell-read', 'terminal-range-write', 'terminal-search-options',
    'terminal-help', 'terminal-startup-completion', 'expression-register', 'clipboard-and-plugins']) {
    const lesson = lessons.find(item => item.id === id);
    assert.equal(lesson?.kind, 'reference', id);
    assert.ok(lesson.answer >= 0 && lesson.answer < lesson.choices.length, id);
    assert.ok(lesson.notes.length > 0, id);
  }
});

test('progress round-trips completed lessons, results and imported keymaps', () => {
  const progress = {
    results: [{ at: '2026-12-09T15:00:00Z', drill: 'symbols', duration: 30, wpm: 40, accuracy: 97, errors: 3 }],
    completed: ['movement', 'insert'],
    keymap: sampleKeymap,
  };
  assert.deepEqual(parseProgress(JSON.stringify(progress)), progress);
  assert.deepEqual(parseProgress(JSON.stringify(emptyProgress())), emptyProgress());
});

test('corrupt progress is rejected explicitly', () => {
  assert.throws(() => parseProgress('bad json'));
  assert.throws(() => parseProgress('{"results":[]}'), /invalid format/);
  const progress = emptyProgress();
  progress.results.push({ at: 'bad-date', drill: 'words', duration: 30, wpm: 30, accuracy: 101, errors: -1 });
  assert.throws(() => parseProgress(JSON.stringify(progress)), /Invalid saved typing result/);
});

test('history retention is bounded and duplicate lesson completions are removed', () => {
  const result = { at: '2026-12-09T15:00:00Z', drill: 'words', duration: 15, wpm: 30, accuracy: 100, errors: 0 };
  const progress = parseProgress(JSON.stringify({ results: Array(101).fill(result), completed: ['movement', 'movement'], keymap: null }));
  assert.equal(progress.results.length, 100);
  assert.deepEqual(progress.completed, ['movement']);
});
