import { EditorState } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { html } from '@codemirror/lang-html';
import { getCM, vim } from '@replit/codemirror-vim';
import { parseKeymap, sampleKeymap } from './keymap.ts';
import type { Key } from './keymap.ts';
import { lessons, lessonStage } from './lessons.ts';
import type { Lesson } from './lessons.ts';
import { emptyProgress, parseProgress, storageKey } from './storage.ts';
import type { Progress } from './storage.ts';
import { makePassage, TypingSession } from './typing.ts';
import type { Drill, Duration } from './typing.ts';
import { DoubleSpaceShortcut } from './shortcuts.ts';
import './style.css';

function required<T extends Element>(selector: string, parent: ParentNode = document): T {
  const element = parent.querySelector<T>(selector);
  if (!element) throw new Error(`Missing interface element: ${selector}`);
  return element;
}

const escape = (text: string): string => text.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]!);
const app = required<HTMLDivElement>('#app');
const drillNames: Record<Drill, string> = { words: 'Common words', home: 'Home row', symbols: 'Symbols & code' };
let progress: Progress = emptyProgress();
let initialWarning = '';
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) progress = parseProgress(saved);
} catch (error) {
  initialWarning = `Could not load saved progress. Your stored data has not been changed. ${error instanceof Error ? error.message : String(error)}`;
}
const storageBlocked = !!initialWarning;
let view: 'practice' | 'lessons' | 'progress' = 'practice';
let drill: Drill = 'words';
let duration: Duration = 30;
let session = new TypingSession(makePassage(drill), duration);
let resultSaved = false;
let layerIndex = 0;
let lessonIndex = 0;
let lessonStepIndex = 0;
let editor: EditorView | null = null;
let lessonSolved = false;
let nextHighlight = '';
let lastPressed = '';
let highlightTimeout: ReturnType<typeof setTimeout>;
const completionShortcut = new DoubleSpaceShortcut();

const currentKeymap = () => progress.keymap ?? sampleKeymap;

app.innerHTML = `
  <div class="shell">
    <header class="header">
      <a class="brand" href="#" aria-label="Split flow home"><span class="brand-mark" aria-hidden="true">s<span>/</span>f</span>split<span class="brand-slash">/</span>flow</a>
      <nav class="navigation" aria-label="Main navigation">
        <button data-view="practice" class="nav-button active"><span aria-hidden="true">⌨</span> Practice</button>
        <button data-view="lessons" class="nav-button"><span aria-hidden="true">⌘</span> Vim lessons</button>
        <button data-view="progress" class="nav-button"><span aria-hidden="true">↗</span> Progress</button>
      </nav>
      <button id="layout-settings" class="keyboard-badge"><span class="status-dot"></span> Sofle <span class="badge-detail">/ ZMK</span><span aria-hidden="true"> ⚙</span></button>
    </header>
    <main id="main"></main>
    <footer><span>Made for two halves. And a little patience.</span><span><span class="status-dot"></span> Local-first · no account needed</span></footer>
  </div>
  <div id="notice" class="notice" role="status" hidden></div>
  <dialog id="settings-dialog" aria-labelledby="settings-title">
    <div class="dialog-heading"><div><p class="eyebrow">YOUR KEYBOARD, YOUR WAY</p><h2 id="settings-title">Make yourself at home.</h2></div><button id="close-settings" class="icon-button" aria-label="Close settings">×</button></div>
    <p class="muted">Start with the sample, then replace it with a JSON layout matching your ZMK configuration.</p>
    <div class="settings-current"><span class="status-dot"></span><strong id="layout-name"></strong><span>58 keys · split columnar</span></div>
    <div class="callout">Browsers receive logical key events, not ZMK layer state or physical switch positions. Layer tabs are a manual reference. Highlights are hints, not live firmware telemetry.</div>
    <div class="dialog-actions"><button id="download-layout" class="button secondary">Download current JSON</button><label class="button primary file-label">Import layout JSON<input id="import-layout" type="file" accept=".json,application/json" /></label></div>
    <p id="import-status" role="status" class="import-status"></p>
    <details><summary>How to replace the sample</summary><p>Edit the downloaded JSON. Each layer has a name, left and right halves, and five rows per half: four rows of six keys and a thumb row of five. Each key has a <code>label</code>, an optional <code>output</code> (the character sent), and an optional browser <code>code</code> such as <code>KeyA</code>. Import the edited file. Raw ZMK <code>.keymap</code> files are not parsed.</p></details>
    <button id="reset-layout" class="text-button">Restore sample layout</button>
  </dialog>
`;

const main = required<HTMLElement>('#main');
const notice = required<HTMLDivElement>('#notice');
const dialog = required<HTMLDialogElement>('#settings-dialog');

function notify(message: string): void {
  notice.textContent = message;
  notice.hidden = false;
}

function saveProgress(): void {
  if (storageBlocked) {
    notify('Progress is available for this visit only. Existing saved data could not be read and will not be overwritten. Check browser storage or clear this site’s data to start fresh.');
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch (error) {
    notify(`Progress could not be saved; it will last for this visit only. ${error instanceof Error ? error.message : String(error)}`);
  }
}

function render(): void {
  completionShortcut.reset();
  editor?.destroy();
  editor = null;
  nextHighlight = '';
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (view === 'practice') renderPractice();
  else if (view === 'lessons') renderLessons();
  else renderProgress();
}

function keyboardMarkup(): string {
  const layout = currentKeymap();
  const layer = layout.layers[layerIndex] ?? layout.layers[0]!;
  const half = (rows: Key[][], side: string) => `<div class="keyboard-half ${side}">${rows.map((row, i) =>
    `<div class="key-row ${i === 4 ? 'thumbs' : ''}">${row.map((key, index) =>
      `<div class="keycap ${['F', 'J'].includes(key.label) && layerIndex === 0 ? 'home-key' : ''}" style="--column:${side === 'left' ? index : 5 - index}" data-output="${escape(key.output ?? '')}" data-code="${escape(key.code ?? '')}">${escape(key.label)}</div>`,
    ).join('')}</div>`).join('')}</div>`;
  return `
    <section class="keyboard-section" aria-label="Sofle keyboard reference">
      <div class="keyboard-heading"><div><span class="eyebrow">BUILD THE MUSCLE MEMORY</span><span class="layout-caption">${escape(layout.name)}</span></div>
      <div class="layer-tabs" aria-label="Keyboard reference layer">${layout.layers.map((item, index) => `<button data-layer="${index}" class="${index === layerIndex ? 'selected' : ''}" aria-pressed="${index === layerIndex}">${escape(item.name)}</button>`).join('')}</div></div>
      <div class="keyboard-scroll"><div class="keyboard">${half(layer.left, 'left')}<div class="keyboard-center" aria-hidden="true"><span>split</span><span class="center-line"></span><span>flow</span></div>${half(layer.right, 'right')}</div></div>
      <div class="keyboard-legend"><span><i class="legend-next"></i> Next key <i class="legend-pressed"></i> Pressed</span><span>Sample layers are a reference, not detected from ZMK. <button class="text-button configure-layout">Customize layout ↗</button></span></div>
    </section>`;
}

function bindKeyboard(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach(button => {
    button.onclick = () => {
      layerIndex = Number(button.dataset.layer);
      const section = required<HTMLElement>('.keyboard-section');
      section.outerHTML = keyboardMarkup();
      bindKeyboard();
      highlightKeys();
    };
  });
  document.querySelectorAll<HTMLButtonElement>('.configure-layout').forEach(button => button.onclick = openSettings);
}

function highlightKeys(): void {
  document.querySelectorAll<HTMLElement>('.keycap').forEach(keycap => {
    keycap.classList.toggle('next', !!nextHighlight && keycap.dataset.output === nextHighlight);
    keycap.classList.toggle('pressed', !!lastPressed && (keycap.dataset.output === lastPressed || keycap.dataset.code === lastPressed));
  });
}

function renderPractice(): void {
  main.innerHTML = `
    <section class="page-heading"><div><p class="eyebrow"><span class="tiny-line"></span> A LITTLE BETTER, EVERY DAY</p><h1>Find your <em>flow.</em></h1><p class="page-description">A new layout. A fresh start. One keystroke at a time.</p></div><div class="daily-note"><span class="note-icon" aria-hidden="true">✳</span><div>Slow is smooth.<br><span>Smooth becomes fast.</span></div></div></section>
    <section class="practice-card" aria-label="Typing practice">
      <div class="practice-toolbar"><div class="segmented" aria-label="Typing drill">${(Object.keys(drillNames) as Drill[]).map(id => `<button data-drill="${id}" class="${drill === id ? 'selected' : ''}" aria-pressed="${drill === id}">${drillNames[id]}</button>`).join('')}</div><div class="duration-control" aria-label="Test duration"><span aria-hidden="true">◷</span>${([15, 30, 60] as const).map(seconds => `<button data-duration="${seconds}" class="${duration === seconds ? 'selected' : ''}" aria-pressed="${duration === seconds}">${seconds}<span>s</span></button>`).join('')}</div></div>
      <div class="session-stats" aria-label="Live typing statistics"><div class="timer-stat"><span id="time-left">${duration}</span><small>seconds</small></div><div><span id="live-wpm">0</span><small>wpm</small></div><div><span id="live-accuracy">100<span class="percent">%</span></span><small>accuracy</small></div><span id="session-state" class="session-state">Ready when you are</span></div>
      <div class="typing-stage" id="typing-stage">
        <label for="typing-input" class="sr-only">Typing practice input. Type the displayed passage. Paste is disabled.</label>
        <textarea id="typing-input" class="typing-input" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="typing-help accessible-passage"></textarea>
        <p id="accessible-passage" class="sr-only">${escape(session.target)}</p>
        <div id="passage" class="passage" aria-hidden="true"></div>
        <div class="focus-prompt" id="focus-prompt"><span aria-hidden="true">⌨</span> Click here or tab in to start typing</div>
      </div>
      <div id="result" class="result" role="status" hidden></div>
      <div class="practice-bottom"><p id="typing-help"><span class="status-dot"></span> <span id="practice-tip">Aim for accuracy. Speed will follow.</span></p><button id="restart" class="restart-button"><span aria-hidden="true">↻</span> Restart test</button></div>
    </section>
    ${keyboardMarkup()}
    <div class="bottom-tip"><span class="tip-label">A CHANGE OF PACE</span><p>Give your fingers a different kind of practice.</p><button id="try-vim" class="text-button">Explore Vim lessons <span aria-hidden="true">→</span></button></div>
  `;
  const input = required<HTMLTextAreaElement>('#typing-input');
  const stage = required<HTMLDivElement>('#typing-stage');
  stage.onclick = () => { if (session.endedAt === null) input.focus(); };
  input.onfocus = () => stage.classList.add('focused');
  input.onblur = () => stage.classList.remove('focused');
  input.onpaste = event => {
    event.preventDefault();
    notify('Paste is disabled during typing practice. One keystroke at a time.');
  };
  input.ondrop = event => event.preventDefault();
  input.oninput = event => {
    if (event.isComposing) return;
    const now = Date.now();
    const value = input.value.replace(/[\r\n]/g, '');
    let prefix = 0;
    while (prefix < value.length && prefix < session.typed.length && value[prefix] === session.typed[prefix]) prefix++;
    while (session.typed.length > prefix && session.endedAt === null) session.backspace(now);
    for (const char of value.slice(prefix)) session.input(char, now);
    input.value = session.typed;
    input.selectionStart = input.selectionEnd = input.value.length;
    updatePractice();
  };
  input.onkeydown = event => {
    if (['Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) event.preventDefault();
  };
  required<HTMLButtonElement>('#restart').onclick = () => restartPractice(true);
  document.querySelectorAll<HTMLButtonElement>('[data-drill]').forEach(button => button.onclick = () => {
    session.tick(Date.now());
    recordFinishedSession();
    const selected = button.dataset.drill;
    if (selected === 'words' || selected === 'home' || selected === 'symbols') drill = selected;
    restartPractice(false);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-duration]').forEach(button => button.onclick = () => {
    session.tick(Date.now());
    recordFinishedSession();
    const selected = Number(button.dataset.duration);
    if (selected === 15 || selected === 30 || selected === 60) duration = selected;
    restartPractice(false);
  });
  required<HTMLButtonElement>('#try-vim').onclick = () => navigate('lessons');
  input.value = session.typed;
  bindKeyboard();
  updatePractice();
}

function restartPractice(focus: boolean): void {
  session = new TypingSession(makePassage(drill), duration);
  resultSaved = false;
  render();
  if (focus) required<HTMLTextAreaElement>('#typing-input').focus();
}

function updatePractice(): void {
  const now = Date.now();
  session.tick(now);
  const stats = session.stats(now);
  required('#time-left').textContent = String(Math.ceil(session.remaining(session.endedAt ?? now)));
  required('#live-wpm').textContent = String(stats.wpm);
  required('#live-accuracy').innerHTML = `${stats.accuracy}<span class="percent">%</span>`;
  required('#session-state').textContent = session.endedAt !== null ? 'Nice work. Take a breath.' : session.startedAt !== null ? 'You’re finding your rhythm' : 'Ready when you are';
  const passage = required<HTMLDivElement>('#passage');
  // Keep the active word in a small window without reflowing on every character.
  const before = session.target.slice(0, session.typed.length);
  const currentWordStart = before.lastIndexOf(' ') + 1;
  const start = currentWordStart > 100 ? session.target.lastIndexOf(' ', currentWordStart - 65) + 1 : 0;
  const end = Math.min(session.target.length, start + 350);
  passage.innerHTML = [...session.target.slice(start, end)].map((char, index) => {
    const position = index + start;
    const typed = session.typed[position];
    const state = typed === undefined ? '' : typed === char ? 'correct' : 'incorrect';
    const caret = position === session.typed.length && session.endedAt === null ? 'caret' : '';
    return `<span class="${state} ${caret}">${char === ' ' && state === 'incorrect' ? '·' : escape(char)}</span>`;
  }).join('');
  const caret = passage.querySelector<HTMLElement>('.caret');
  const lineHeight = Number.parseFloat(getComputedStyle(passage).lineHeight);
  passage.style.transform = `translateY(-${caret ? Math.max(0, caret.offsetTop - lineHeight) : 0}px)`;
  nextHighlight = session.endedAt === null ? (session.target[session.typed.length] ?? '') : '';
  highlightKeys();
  if (session.endedAt !== null) {
    required<HTMLTextAreaElement>('#typing-input').disabled = true;
    required('#typing-stage').classList.add('finished');
    const result = required<HTMLDivElement>('#result');
    result.hidden = false;
    result.textContent = `${stats.wpm} WPM · ${stats.accuracy}% accuracy · ${stats.errors} missed keystroke${stats.errors === 1 ? '' : 's'}. ${stats.accuracy >= 95 ? 'Steady and accurate. Keep building that muscle memory.' : 'Try a little slower next round. Accuracy comes first.'}`;
    required('#practice-tip').textContent = 'Double-tap Space to restart.';
    recordFinishedSession();
  } else {
    required('#practice-tip').textContent = session.startedAt === null ? 'Aim for accuracy. Speed will follow.' : 'The timer keeps running if you switch away.';
  }
}

function recordFinishedSession(): void {
  if (session.endedAt === null || resultSaved) return;
  resultSaved = true;
  const stats = session.stats(session.endedAt);
  progress.results.push({ at: new Date(session.endedAt).toISOString(), drill, duration, wpm: stats.wpm, accuracy: stats.accuracy, errors: stats.errors });
  progress.results = progress.results.slice(-100);
  saveProgress();
  if (view === 'progress') renderProgress();
}

function lessonInstructions(lesson: Lesson): string {
  const stage = lesson.kind === 'exercise' ? lessonStage(lesson, lessonStepIndex) : null;
  const stageCount = lesson.kind === 'exercise' ? (lesson.stages?.length ?? 1) : 1;
  return `<p class="eyebrow">${escape(lesson.chapter)} · ${lesson.kind === 'reference' ? 'TERMINAL REFERENCE' : `CHECKPOINT ${lessonStepIndex + 1} / ${stageCount}`}</p>
    <h2 id="lesson-title">${lesson.title}</h2><p>${lesson.description}</p>
    <p class="lesson-sources">${lesson.sources.length ? `Tutor topics: ${lesson.sources.join(' · ')}` : 'Combined skills review'}${lesson.kind === 'reference' ? ' · Not executed in this browser' : ''}</p>
    ${stage ? `<div class="lesson-task"><span aria-hidden="true">→</span><strong>${escape(stage.task)}</strong></div>` : ''}
    <div class="command-hints">${lesson.hints.map(hint => `<span><kbd>${escape(hint.keys)}</kbd>${escape(hint.meaning)}</span>`).join('')}</div>`;
}

function nextLessonLabel(): string {
  const lesson = lessons[lessonIndex]!;
  if (lesson.kind === 'exercise' && lessonStepIndex + 1 < (lesson.stages?.length ?? 1)) return 'Continue exercise →';
  return lessonIndex === lessons.length - 1 ? 'Back to practice' : 'Next lesson →';
}

function renderLessons(): void {
  const lesson = lessons[lessonIndex]!;
  lessonSolved = false;
  lessonStepIndex = 0;
  const chapters = [...new Set(lessons.map(item => item.chapter))];
  main.innerHTML = `
    <section class="page-heading"><div><p class="eyebrow"><span class="tiny-line"></span> LESS REACHING. MORE INTENTION.</p><h1>Speak <em>Vim.</em></h1><p class="page-description">Warm up, then build fluency with multi-step edits, registers, and real-world challenges.</p></div><div class="lesson-count"><strong id="lesson-total">${progress.completed.filter(id => lessons.some(item => item.id === id)).length}<span> / ${lessons.length}</span></strong><span>lessons completed</span></div></section>
    <div class="lesson-layout">
      <aside class="lesson-sidebar" aria-label="Vim lesson list"><p class="eyebrow">THE CURRICULUM</p>${chapters.map(chapter => `<div class="lesson-chapter"><h3>${escape(chapter)}</h3>${lessons.flatMap((item, index) => item.chapter === chapter ? [`<button data-lesson="${index}" class="lesson-link ${lessonIndex === index ? 'selected' : ''}" ${lessonIndex === index ? 'aria-current="step"' : ''}><span class="lesson-number ${progress.completed.includes(item.id) ? 'done' : ''}">${progress.completed.includes(item.id) ? '✓' : String(index + 1).padStart(2, '0')}</span><span>${item.title}<small>${item.kind === 'reference' ? 'Reference · ' : ''}${item.subtitle}</small></span></button>`] : []).join('')}</div>`).join('')}</aside>
      <section class="lesson-workspace" aria-labelledby="lesson-title">
        <div class="lesson-intro" id="lesson-instructions">${lessonInstructions(lesson)}</div>
        ${lesson.kind === 'reference' ? `<div class="reference-content"><div class="callout">Terminal Vim only. Read the notes, then answer the check below. No shell, file operation, clipboard integration, or plugin is being simulated.</div>${lesson.notes.map(note => `<p>${escape(note)}</p>`).join('')}<fieldset><legend>${escape(lesson.question)}</legend>${lesson.choices.map((choice, index) => `<label><input type="radio" name="reference-answer" value="${index}" />${escape(choice)}</label>`).join('')}</fieldset></div>` : `
        <div class="editor-heading"><span><span class="status-dot"></span> practice.txt</span><button id="reset-lesson" class="text-button">↻ Reset exercise</button></div>
        <div id="vim-editor"></div>
        <div class="editor-status"><span id="vim-mode">NORMAL</span><span id="vim-position">line 1, col 1</span><span>Click the editor to begin · Esc returns to Normal</span></div>`}
        <div class="lesson-feedback" id="lesson-feedback" role="status"><span>◌</span> ${lesson.kind === 'reference' ? 'Choose an answer, then check your understanding.' : 'Complete this checkpoint in Normal mode, then continue.'}</div>
        <div class="lesson-actions"><button id="check-lesson" class="button secondary">${lesson.kind === 'reference' ? 'Check answer' : 'Check my work'}</button><button id="next-lesson" class="button primary" disabled>${nextLessonLabel()}</button></div>
        ${lesson.kind === 'exercise' ? `<details class="target-preview"><summary>Show the checkpoint goal</summary><pre id="lesson-target">${escape(lessonStage(lesson, lessonStepIndex).target)}</pre><p>Each checkpoint checks the text or cursor position in Normal mode, not an exact keystroke sequence. Continue without resetting to keep your undo history, registers, and marks.</p></details>` : ''}
      </section>
    </div>
    ${keyboardMarkup()}
  `;
  if (lesson.kind === 'exercise') {
    editor = new EditorView({
    state: EditorState.create({
      doc: lesson.initial,
      selection: { anchor: lesson.cursor ?? 0 },
      extensions: [
        ...(lesson.language === 'html' ? [html({ autoCloseTags: false })] : []),
        vim({ status: true }), lineNumbers(), history(), drawSelection(), highlightActiveLine(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.contentAttributes.of({ 'aria-label': 'Vim lesson editor', spellcheck: 'false' }),
        EditorView.theme({
          '&': { backgroundColor: '#131b17', color: '#cbd7cf', fontSize: '16px' },
          '.cm-content': { fontFamily: 'var(--mono)', padding: '25px 0', minHeight: '200px' },
          '.cm-gutters': { backgroundColor: '#131b17', color: '#57655d', border: 'none', paddingRight: '16px' },
          '.cm-line': { padding: '0 20px 0 8px', lineHeight: '1.9' },
          '.cm-activeLine': { backgroundColor: '#ffffff04' },
          '.cm-cursor': { borderLeftColor: '#c6e99a' },
          '&.cm-focused': { outline: 'none' },
          '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: '#c6e99a30' },
          '.cm-panels': { backgroundColor: '#1b251e', color: '#cbd7cf', border: 'none' },
          '.cm-vim-panel': { fontFamily: 'var(--mono)' },
          '.cm-vim-panel input': { color: '#cbd7cf' },
        }, { dark: true }),
      ],
    }),
    parent: required('#vim-editor'),
  });
  const cm = getCM(editor);
  cm?.on('vim-mode-change', updateVimStatus);
  required<HTMLButtonElement>('#reset-lesson').onclick = () => { render(); editor?.focus(); };
  }
  required<HTMLButtonElement>('#check-lesson').onclick = () => checkLesson(true);
  required<HTMLButtonElement>('#next-lesson').onclick = advanceLesson;
  document.querySelectorAll<HTMLButtonElement>('[data-lesson]').forEach(button => button.onclick = () => {
    lessonIndex = Number(button.dataset.lesson);
    render();
  });
  bindKeyboard();
  updateVimStatus();
}

function advanceLesson(): void {
  if (!lessonSolved) return;
  const lesson = lessons[lessonIndex]!;
  if (lesson.kind === 'exercise' && lessonStepIndex + 1 < (lesson.stages?.length ?? 1)) {
    lessonStepIndex++;
    lessonSolved = false;
    completionShortcut.reset();
    required('#lesson-instructions').innerHTML = lessonInstructions(lesson);
    required('#lesson-target').textContent = lessonStage(lesson, lessonStepIndex).target;
    const feedback = required('#lesson-feedback');
    feedback.classList.remove('success');
    feedback.textContent = 'Continue in the same buffer. Your history, registers, and marks are preserved.';
    const next = required<HTMLButtonElement>('#next-lesson');
    next.textContent = nextLessonLabel();
    next.disabled = true;
    editor?.focus();
    return;
  }
  if (lessonIndex < lessons.length - 1) {
    lessonIndex++;
    render();
    editor?.focus();
  } else {
    navigate('practice');
  }
}

function updateVimStatus(): void {
  if (!editor) return;
  const state = getCM(editor)?.state.vim;
  const mode = state?.insertMode ? 'INSERT' : state?.visualMode ? 'VISUAL' : 'NORMAL';
  required('#vim-mode').textContent = mode;
  required('#vim-mode').classList.toggle('insert', mode === 'INSERT');
  const cursor = editor.state.selection.main.head;
  const line = editor.state.doc.lineAt(cursor);
  required('#vim-position').textContent = `line ${line.number}, col ${cursor - line.from + 1}`;
}

function checkLesson(explicit: boolean): void {
  if (lessonSolved) return;
  const lesson = lessons[lessonIndex]!;
  let normal = true;
  let complete = false;
  if (lesson.kind === 'exercise') {
    if (!editor) return;
    const state = getCM(editor)?.state.vim;
    normal = !!state && !state.insertMode && !state.visualMode && !state.exMode;
    complete = lessonStage(lesson, lessonStepIndex).complete({
      doc: editor.state.doc.toString(),
      cursor: editor.state.selection.main.head,
      normal,
    });
  } else {
    if (!explicit) return;
    const selected = document.querySelector<HTMLInputElement>('input[name="reference-answer"]:checked');
    complete = selected !== null && Number(selected.value) === lesson.answer;
  }
  const feedback = required<HTMLDivElement>('#lesson-feedback');
  if (complete) {
    lessonSolved = true;
    const finalStage = lesson.kind === 'reference' || lessonStepIndex + 1 === (lesson.stages?.length ?? 1);
    feedback.classList.add('success');
    feedback.textContent = `✓ ${finalStage ? 'Lesson complete' : 'Checkpoint complete'}. Double-tap Space to ${!finalStage ? 'continue this exercise' : lessonIndex === lessons.length - 1 ? 'return to practice' : 'go to the next lesson'}.`;
    required<HTMLButtonElement>('#next-lesson').disabled = false;
    if (finalStage && !progress.completed.includes(lesson.id)) {
      progress.completed.push(lesson.id);
      saveProgress();
    }
    if (finalStage) {
      const badge = required<HTMLElement>(`[data-lesson="${lessonIndex}"] .lesson-number`);
      badge.textContent = '✓';
      badge.classList.add('done');
    }
    required('#lesson-total').innerHTML = `${lessons.filter(item => progress.completed.includes(item.id)).length}<span> / ${lessons.length}</span>`;
  } else if (explicit) {
    feedback.textContent = lesson.kind === 'reference' ? 'Not quite. Review the notes and choose the answer that matches the command’s actual behavior.' : normal ? 'Not quite yet. Compare the checkpoint goal with your text or cursor position. You can reset and try again.' : 'Press Escape to return to Normal mode, then check again.';
  }
}

function renderProgress(): void {
  const results = [...progress.results].reverse();
  const best = results.reduce((max, r) => Math.max(max, r.wpm), 0);
  const average = results.length ? Math.round(results.reduce((sum, r) => sum + r.accuracy, 0) / results.length) : 0;
  const completed = lessons.filter(lesson => progress.completed.includes(lesson.id)).length;
  const recent = progress.results.slice(-20);
  const chartMax = Math.max(10, ...recent.map(result => result.wpm));
  main.innerHTML = `
    <section class="page-heading"><div><p class="eyebrow"><span class="tiny-line"></span> EVERY LITTLE SESSION COUNTS</p><h1>Look how far <em>you’ve come.</em></h1><p class="page-description">Your practice, saved in this browser. Progress over perfection.</p></div></section>
    <div class="progress-stats"><div><span class="eyebrow">COMPLETED TESTS</span><strong>${results.length}</strong><small>last 100 kept</small></div><div><span class="eyebrow">PERSONAL BEST</span><strong>${best}<small> wpm</small></strong><small>across all drills</small></div><div><span class="eyebrow">AVERAGE ACCURACY</span><strong>${results.length ? average : '—'}<small>${results.length ? '%' : ''}</small></strong><small>accuracy first, always</small></div><div><span class="eyebrow">VIM FOUNDATIONS</span><strong>${completed}<small> / ${lessons.length}</small></strong><small>lessons completed</small></div></div>
    <section class="history-panel"><div class="section-title"><h2>Your rhythm</h2><span class="muted">Last ${recent.length} tests · WPM</span></div>${recent.length ? `<div class="chart" role="img" aria-label="Words per minute for the last ${recent.length} typing tests: ${recent.map(r => r.wpm).join(', ')}">${recent.map((result, index) => `<div class="chart-column"><span>${result.wpm}</span><div style="height:${Math.max(3, (result.wpm / chartMax) * 125)}px"></div><small>${index + 1}</small></div>`).join('')}</div>` : `<div class="empty-state"><span aria-hidden="true">↗</span><h3>Your first session is a fresh start.</h3><p>Finish a typing test and your results will appear here.</p><button id="start-practice" class="button primary">Let’s practice →</button></div>`}</section>
    ${results.length ? `<section class="history-panel"><div class="section-title"><h2>Session history</h2><span class="muted">Small steps, real progress</span></div><div class="table-scroll"><table><thead><tr><th>When</th><th>Practice</th><th>Duration</th><th>Speed</th><th>Accuracy</th></tr></thead><tbody>${results.map(result => `<tr><td>${escape(new Date(result.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</td><td>${drillNames[result.drill]}</td><td>${result.duration}s</td><td class="accent">${result.wpm} wpm</td><td>${result.accuracy}%</td></tr>`).join('')}</tbody></table></div></section>` : ''}
    <p class="storage-note">Stored only on this browser and origin. No cloud sync, no telemetry. Clearing site data removes your history and custom layout.</p>
  `;
  const start = document.querySelector<HTMLButtonElement>('#start-practice');
  if (start) start.onclick = () => navigate('practice');
}

function navigate(next: typeof view): void {
  session.tick(Date.now());
  recordFinishedSession();
  if (view === 'practice' && session.endedAt !== null) updatePractice();
  view = next;
  render();
}

function openSettings(): void {
  completionShortcut.reset();
  required('#layout-name').textContent = currentKeymap().name;
  required('#import-status').textContent = '';
  required<HTMLInputElement>('#import-layout').value = '';
  dialog.showModal();
}

document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => button.onclick = () => {
  const next = button.dataset.view;
  if (next === 'practice' || next === 'lessons' || next === 'progress') navigate(next);
});
required<HTMLAnchorElement>('.brand').onclick = event => { event.preventDefault(); navigate('practice'); };
required<HTMLButtonElement>('#layout-settings').onclick = openSettings;
required<HTMLButtonElement>('#close-settings').onclick = () => dialog.close();
required<HTMLButtonElement>('#download-layout').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(currentKeymap(), null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sofle-layout.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
required<HTMLInputElement>('#import-layout').onchange = async event => {
  const input = event.currentTarget;
  if (!(input instanceof HTMLInputElement)) return;
  const file = input.files?.[0];
  if (!file) return;
  const status = required<HTMLElement>('#import-status');
  try {
    if (file.size > 100_000) throw new Error('Keymap must be smaller than 100 KB.');
    progress.keymap = parseKeymap(await file.text());
    layerIndex = 0;
    saveProgress();
    render();
    required('#layout-name').textContent = currentKeymap().name;
    status.textContent = 'Layout imported. Your exercises are ready.';
    status.classList.remove('error');
  } catch (error) {
    status.textContent = `Could not import layout. ${error instanceof Error ? error.message : String(error)}`;
    status.classList.add('error');
  }
};
required<HTMLButtonElement>('#reset-layout').onclick = () => {
  progress.keymap = null;
  layerIndex = 0;
  saveProgress();
  render();
  required('#layout-name').textContent = currentKeymap().name;
  required('#import-status').textContent = 'Sample layout restored.';
};
document.addEventListener('keydown', event => {
  if (!dialog.open && event.key === ' ') {
    if (view === 'practice' && session.tick(Date.now())) updatePractice();
    if (view === 'lessons') checkLesson(false);
  }
  const target = event.target instanceof Element ? event.target : null;
  const control = target?.closest('button, a, input, textarea, select, summary, [contenteditable]');
  const practiceControl = control?.matches('#typing-input, #restart, #check-lesson, #next-lesson');
  const vimState = editor ? getCM(editor)?.state.vim : null;
  const normalEditor = control?.matches('.cm-content') && vimState
    && !vimState.insertMode && !vimState.visualMode && !vimState.exMode;
  const enabled = !dialog.open && (!control || !!practiceControl || !!normalEditor)
    && ((view === 'practice' && session.endedAt !== null) || (view === 'lessons' && lessonSolved));
  const action = completionShortcut.handle(event, performance.now(), enabled);
  if (action === 'ignored') return;
  // Capture before Vim motions or native Space-to-click/scroll behavior.
  event.preventDefault();
  event.stopImmediatePropagation();
  if (action === 'triggered') {
    if (view === 'practice') restartPractice(true);
    else advanceLesson();
  }
}, true);
window.addEventListener('blur', () => completionShortcut.reset());
document.addEventListener('pointerdown', () => completionShortcut.reset());
document.addEventListener('keydown', event => {
  if (dialog.open) return;
  lastPressed = event.key.length === 1 ? event.key : event.code;
  highlightKeys();
  clearTimeout(highlightTimeout);
  highlightTimeout = setTimeout(() => { lastPressed = ''; highlightKeys(); }, 180);
});

setInterval(() => {
  session.tick(Date.now());
  if (view === 'practice' && session.startedAt !== null && !resultSaved) updatePractice();
  else recordFinishedSession();
  if (view === 'lessons' && editor) {
    updateVimStatus();
    checkLesson(false);
  }
}, 100);

render();
if (initialWarning) notify(initialWarning);
