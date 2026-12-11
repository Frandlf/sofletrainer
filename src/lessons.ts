export interface LessonState {
  doc: string;
  cursor: number;
  normal: boolean;
}

interface LessonInfo {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  chapter: string;
  sources: string[];
  hints: { keys: string; meaning: string }[];
}

export interface LessonStage {
  task: string;
  target: string;
  targetCursor?: number;
  complete: (state: LessonState) => boolean;
}

export interface ExerciseLesson extends LessonInfo, LessonStage {
  kind: 'exercise';
  language?: 'html';
  initial: string;
  cursor?: number;
  stages?: LessonStage[];
}

export interface ReferenceLesson extends LessonInfo {
  kind: 'reference';
  notes: string[];
  question: string;
  choices: string[];
  answer: number;
}

export type Lesson = ExerciseLesson | ReferenceLesson;

const documentIs = (target: string) => (state: LessonState): boolean => state.normal && state.doc === target;
const cursorAt = (doc: string, cursor: number) => (state: LessonState): boolean =>
  state.normal && state.doc === doc && state.cursor === cursor;

const warmupSources = [
  ['1.1.1'], ['1.1.4'], ['1.2.3', '1.2.4'], ['1.1.3'], ['1.2.6'],
  ['1.3.3', '1.3.4'], ['1.3.1', '1.6.4'], ['1.2.7'], ['1.4.2'], [],
];

const warmups: ExerciseLesson[] = [
  {
    id: 'movement',
    title: 'Find your way',
    subtitle: 'The home-row motions',
    description: 'Vim starts in Normal mode. Instead of reaching for arrow keys, keep your fingers at home: h moves left, j down, k up, and l right.',
    task: 'Move the cursor onto the X on line 3 without changing the text.',
    hints: [{ keys: 'h j k l', meaning: 'left · down · up · right' }, { keys: 'Esc', meaning: 'return to Normal mode' }],
    initial: 'stay on the home row\nlet your fingers settle\nfind X and stop here',
    target: 'stay on the home row\nlet your fingers settle\nfind X and stop here',
    complete: cursorAt('stay on the home row\nlet your fingers settle\nfind X and stop here', 'stay on the home row\nlet your fingers settle\nfind '.length),
  },
  {
    id: 'insert',
    title: 'Make an entrance',
    subtitle: 'Normal → Insert → Normal',
    description: 'Normal mode is for commands; Insert mode is for typing. Press i to insert before the cursor, then Escape when you are done.',
    task: 'Insert "split " before "keyboard", then return to Normal mode.',
    hints: [{ keys: 'i', meaning: 'insert before the cursor' }, { keys: 'Esc', meaning: 'finish inserting' }],
    initial: 'my keyboard feels like home',
    target: 'my split keyboard feels like home',
    cursor: 3,
    complete: documentIs('my split keyboard feels like home'),
  },
  {
    id: 'words',
    title: 'Think in words',
    subtitle: 'Bigger steps, fewer keys',
    description: 'w jumps to the start of the next word. b goes back to a word start, and e goes to a word end. Motions can take a count: 3w moves three words.',
    task: 'Move to the first letter of "flow" without changing the text.',
    hints: [{ keys: 'w / b', meaning: 'next / previous word' }, { keys: 'e', meaning: 'end of word' }, { keys: '3w', meaning: 'move three words forward' }],
    initial: 'slow steady practice flow',
    target: 'slow steady practice flow',
    complete: cursorAt('slow steady practice flow', 'slow steady practice '.length),
  },
  {
    id: 'delete',
    title: 'Less is more',
    subtitle: 'Delete with intention',
    description: 'x deletes the character under the cursor. A count repeats an action, so 3x deletes three characters. Small edits add up.',
    task: 'Remove the extra "x" so the line reads "hello sofle".',
    hints: [{ keys: 'x', meaning: 'delete the current character' }, { keys: 'u', meaning: 'undo an edit' }],
    initial: 'hellox sofle',
    target: 'hello sofle',
    cursor: 5,
    complete: documentIs('hello sofle'),
  },
  {
    id: 'lines',
    title: 'A clean slate',
    subtitle: 'Work with whole lines',
    description: 'dd deletes a whole line. No selecting, no dragging. The deleted line is also saved for pasting with p.',
    task: 'Delete the middle line. Keep the first and last lines.',
    hints: [{ keys: 'dd', meaning: 'delete a line' }, { keys: 'j / k', meaning: 'move down / up' }],
    initial: 'keep this thought\nremove this distraction\nkeep your flow',
    target: 'keep this thought\nkeep your flow',
    complete: documentIs('keep this thought\nkeep your flow'),
  },
  {
    id: 'change',
    title: 'Change your mind',
    subtitle: 'Combine an operator and a motion',
    description: 'Vim commands compose. ciw means "change inside word": it replaces the word under your cursor and enters Insert mode, wherever you are inside that word.',
    task: 'Change "hard" to "natural", then return to Normal mode.',
    hints: [{ keys: 'ciw', meaning: 'change inside word' }, { keys: 'Esc', meaning: 'finish your edit' }],
    initial: 'a split keyboard feels hard',
    target: 'a split keyboard feels natural',
    cursor: 24,
    complete: documentIs('a split keyboard feels natural'),
  },
  {
    id: 'paste',
    title: 'Good things repeat',
    subtitle: 'Yank and put',
    description: 'yy yanks (copies) a line. p puts a copy below the current line. Unlike delete, yank leaves the original in place.',
    task: 'Duplicate the first line above "repeat tomorrow".',
    hints: [{ keys: 'yy', meaning: 'copy the current line' }, { keys: 'p', meaning: 'put below the cursor' }],
    initial: 'practice a little\nrepeat tomorrow',
    target: 'practice a little\npractice a little\nrepeat tomorrow',
    complete: documentIs('practice a little\npractice a little\nrepeat tomorrow'),
  },
  {
    id: 'undo',
    title: 'Nothing is permanent',
    subtitle: 'Build trust in undo',
    description: 'u undoes your last edit. Try deleting a character with x, undo it with u, and then make the intended edit. Ctrl+r redoes an undone change.',
    task: 'Change "fear" to "flow". Experiment with undo along the way.',
    hints: [{ keys: 'u', meaning: 'undo' }, { keys: 'Ctrl+r', meaning: 'redo' }, { keys: 'ciw', meaning: 'replace a word' }],
    initial: 'find your fear',
    target: 'find your flow',
    cursor: 10,
    complete: documentIs('find your flow'),
  },
  {
    id: 'search',
    title: 'Go straight there',
    subtitle: 'Search instead of stepping',
    description: 'Type / followed by a word, then Enter to jump to it. n finds the next match; N finds the previous one. Escape closes the search prompt.',
    task: 'Search for "sofle" and land on its first letter on line 3. Leave the text unchanged.',
    hints: [{ keys: '/sofle Enter', meaning: 'search forward' }, { keys: 'n / N', meaning: 'next / previous match' }],
    initial: 'less reaching\nmore intention\nwelcome to your sofle',
    target: 'less reaching\nmore intention\nwelcome to your sofle',
    complete: cursorAt('less reaching\nmore intention\nwelcome to your sofle', 'less reaching\nmore intention\nwelcome to your '.length),
  },
  {
    id: 'finish',
    title: 'Put it together',
    subtitle: 'Your first little refactor',
    description: 'Use what you have learned: move by words, change inside a word, delete a line, and return to Normal mode. There is more than one way to get there.',
    task: 'Change "fast" to "steady" and delete the "distractions" line.',
    hints: [{ keys: 'ciw', meaning: 'change a word' }, { keys: 'dd', meaning: 'delete a line' }, { keys: 'Esc', meaning: 'return to Normal mode' }],
    initial: 'practice fast\ndistractions\nfind your flow',
    target: 'practice steady\nfind your flow',
    complete: documentIs('practice steady\nfind your flow'),
  },
].map((lesson, index) => ({
  ...lesson,
  kind: 'exercise',
  chapter: 'Warm-up · quick start',
  sources: warmupSources[index]!,
}));

interface Scenario extends Omit<ExerciseLesson, 'kind' | 'task' | 'target' | 'complete' | 'stages'> {
  stages: Omit<LessonStage, 'complete'>[];
}

function scenario(input: Scenario): ExerciseLesson {
  const stages = input.stages.map(stage => ({
    ...stage,
    complete: stage.targetCursor === undefined ? documentIs(stage.target) : cursorAt(stage.target, stage.targetCursor),
  }));
  const final = stages[stages.length - 1]!;
  return { ...input, ...final, kind: 'exercise', stages };
}

export function lessonStage(lesson: ExerciseLesson, index: number): LessonStage {
  return lesson.stages?.[index] ?? lesson;
}

export const lessons: Lesson[] = [
  ...warmups,
  scenario({
    id: 'append-config', chapter: 'Editing · operators & recovery', sources: ['1.1.5', '1.6.2'],
    title: 'Finish the configuration', subtitle: 'a · A · I · line boundaries',
    description: 'Stop walking to every insertion point. a inserts after a character, A appends at the line end, and I inserts before the first nonblank character. Build a three-line configuration without replacing the whole buffer.',
    hints: [{ keys: 'a / A', meaning: 'append after cursor / at line end' }, { keys: 'I / $', meaning: 'first nonblank / line end' }],
    initial: 'name = split\nlayout = sofle\nwireless = tru',
    stages: [
      { task: 'Quote only split and sofle; leave the third line unchanged.', target: 'name = "split"\nlayout = "sofle"\nwireless = tru' },
      { task: 'Finish true on the last line and append a semicolon to every line.', target: 'name = "split";\nlayout = "sofle";\nwireless = true;' },
      { task: 'Prefix the first line with "const " and leave the other lines alone.', target: 'const name = "split";\nlayout = "sofle";\nwireless = true;' },
    ],
  }),
  scenario({
    id: 'delete-motions', chapter: 'Editing · operators & recovery', sources: ['1.2.1', '1.2.2', '1.2.3'],
    title: 'Trim the release notes', subtitle: 'dw · de · d$',
    description: 'An operator describes the action; a motion describes its reach. dw includes the gap to the next word, de reaches a word end, and d$ removes the rest of a line. Keep the useful text and its spacing intact.',
    hints: [{ keys: 'dw / de', meaning: 'delete to next word / word end' }, { keys: 'd$', meaning: 'delete to line end' }],
    initial: 'release stale notes\nstatus: ready DELETE THIS\nremove keep',
    stages: [
      { task: 'Delete "stale " from line 1 and "remove " from line 3.', target: 'release notes\nstatus: ready DELETE THIS\nkeep' },
      { task: 'Remove the space and everything after ready on line 2.', target: 'release notes\nstatus: ready\nkeep' },
    ],
  }),
  scenario({
    id: 'counted-edits', chapter: 'Editing · operators & recovery', sources: ['1.2.4', '1.2.5', '1.2.6'],
    title: 'Make counts earn their keep', subtitle: '2w · d2w · 2dd',
    description: 'Counts can multiply motions and operators: d2w and 2dw both delete two words; 2d2w deletes four. Practice counted changes across a longer buffer rather than repeating single-character deletions.',
    hints: [{ keys: 'd2w / 2d2w', meaning: 'delete two / four words' }, { keys: '2dd', meaning: 'delete two complete lines' }],
    initial: 'one two three four keep this\nscratch A\nscratch B\nend',
    stages: [
      { task: 'Remove the first four words and their following spaces. Keep "keep this".', target: 'keep this\nscratch A\nscratch B\nend' },
      { task: 'Delete both scratch lines in one counted line operation.', target: 'keep this\nend' },
    ],
  }),
  scenario({
    id: 'undo-workflow', chapter: 'Editing · operators & recovery', sources: ['1.2.7'],
    title: 'A controlled mistake', subtitle: 'u · Ctrl+r · edit history',
    description: 'Undo is part of editing, not an emergency exit. Make a change, reverse it, then bring it back. Check each checkpoint before continuing so the same editor history carries through the exercise.',
    hints: [{ keys: 'dd', meaning: 'remove a line' }, { keys: 'u / Ctrl+r', meaning: 'undo / redo' }],
    initial: 'keep header\nobsolete record\nkeep footer', cursor: 12,
    stages: [
      { task: 'Delete the obsolete record line.', target: 'keep header\nkeep footer' },
      { task: 'Undo that deletion to restore the complete original buffer.', target: 'keep header\nobsolete record\nkeep footer' },
      { task: 'Redo the deletion. Keep both surrounding lines.', target: 'keep header\nkeep footer' },
    ],
  }),
  scenario({
    id: 'reorder-lines', chapter: 'Editing · operators & recovery', sources: ['1.3.1', '1.6.4'],
    title: 'Resequence a deployment', subtitle: 'dd · p · yy · P',
    description: 'Deleting puts text in a register; p and P put it after or before the cursor. Reorder a small checklist, then duplicate a verification step. Pasting whole lines behaves differently from pasting words.',
    hints: [{ keys: 'dd / p', meaning: 'cut a line / put below' }, { keys: 'yy / P', meaning: 'copy a line / put above' }],
    initial: 'deploy\nbuild\nverify',
    stages: [
      { task: 'Move build above deploy, keeping verify last.', target: 'build\ndeploy\nverify' },
      { task: 'Copy verify so it appears both before and after deploy.', target: 'build\nverify\ndeploy\nverify' },
    ],
  }),
  scenario({
    id: 'replace-open', chapter: 'Editing · operators & recovery', sources: ['1.3.2', '1.6.1', '1.6.3'],
    title: 'Patch a service record', subtitle: 'r · R · o · O',
    description: 'r replaces one character without entering Insert mode. R overwrites a run of characters until Escape. o and O create a new line below or above. Use all three styles in a record that grows as you work.',
    hints: [{ keys: 'r / R', meaning: 'replace one / overwrite several' }, { keys: 'o / O', meaning: 'new line below / above' }],
    initial: 'port=808x\nmode=slow',
    stages: [
      { task: 'Correct the port to 8080 and overwrite slow with fast.', target: 'port=8080\nmode=fast' },
      { task: 'Add "[service]" above the record and "enabled=true" below it.', target: '[service]\nport=8080\nmode=fast\nenabled=true' },
    ],
  }),
  scenario({
    id: 'file-navigation', chapter: 'Navigation · search & substitution', sources: ['1.4.1'],
    title: 'Cross the whole buffer', subtitle: 'gg · G · line numbers',
    description: 'Use gg for the first line, G for the last, and a count with G for an absolute line. 0 goes to column one; $ goes to the line end. Terminal Vim also uses Ctrl+g for file status; this editor shows line and column in its status strip instead.',
    hints: [{ keys: 'gg / G / 5G', meaning: 'first / last / specified line' }, { keys: '0 / $', meaning: 'line start / line end' }],
    initial: 'manifest\nalpha\nbeta\ngamma\ndelta\nomega\nEND',
    stages: [
      { task: 'Land on the E of END on line 7 without editing.', target: 'manifest\nalpha\nbeta\ngamma\ndelta\nomega\nEND', targetCursor: 38 },
      { task: 'Return to the first character of delta on line 5.', target: 'manifest\nalpha\nbeta\ngamma\ndelta\nomega\nEND', targetCursor: 26 },
      { task: 'Finish on the first character of the buffer.', target: 'manifest\nalpha\nbeta\ngamma\ndelta\nomega\nEND', targetCursor: 0 },
    ],
  }),
  scenario({
    id: 'search-route', chapter: 'Navigation · search & substitution', sources: ['1.4.2'],
    title: 'Follow a search trail', subtitle: '/ · ? · n · N',
    description: 'Search can move forward or backward and wrap around the buffer. n repeats in the current search direction; N reverses it. Visit several identical labels rather than succeeding at just one jump.',
    hints: [{ keys: '/ready Enter', meaning: 'forward search' }, { keys: '?ready Enter', meaning: 'backward search' }, { keys: 'n / N', meaning: 'repeat / reverse direction' }],
    initial: 'queue\nready alpha\nwaiting\nready beta\nready gamma',
    stages: [
      { task: 'Search forward to the ready label on line 2.', target: 'queue\nready alpha\nwaiting\nready beta\nready gamma', targetCursor: 6 },
      { task: 'Visit the ready label on line 4, then stop there.', target: 'queue\nready alpha\nwaiting\nready beta\nready gamma', targetCursor: 26 },
      { task: 'Reach the ready label on line 5.', target: 'queue\nready alpha\nwaiting\nready beta\nready gamma', targetCursor: 37 },
      { task: 'Reverse the search direction and return to the ready label on line 4.', target: 'queue\nready alpha\nwaiting\nready beta\nready gamma', targetCursor: 26 },
    ],
  }),
  scenario({
    id: 'matching-pairs', chapter: 'Navigation · search & substitution', sources: ['1.4.3'],
    title: 'Navigate nested structure', subtitle: '% · matching delimiters',
    description: '% moves between matching parentheses, brackets, and braces. Nested pairs are matched structurally, so you need not count characters. The checkpoints identify exact delimiter positions.',
    hints: [{ keys: '%', meaning: 'jump to a matching delimiter' }, { keys: 'f(', meaning: 'find a delimiter on this line' }],
    initial: 'send([left, {right: 2}]);', cursor: 4,
    stages: [
      { task: 'From the opening parenthesis, jump to its matching closing parenthesis (column 24).', target: 'send([left, {right: 2}]);', targetCursor: 23 },
      { task: 'Find the opening brace at column 13 and jump to its closing brace at column 22.', target: 'send([left, {right: 2}]);', targetCursor: 21 },
    ],
  }),
  scenario({
    id: 'substitution', chapter: 'Navigation · search & substitution', sources: ['1.4.4'],
    title: 'Rename with a boundary', subtitle: ':s · ranges · g · c',
    description: ':s changes the first match on the current line; g changes all matches in the addressed lines. A range limits the operation. The c flag asks for confirmation, where y accepts and n skips. Do not accidentally change the archived record.',
    hints: [{ keys: ':s/old/new/', meaning: 'first match on this line' }, { keys: ':1,2s/old/new/g', meaning: 'all matches in a range' }, { keys: ':%s/old/new/gc', meaning: 'confirm each buffer-wide match' }],
    initial: 'old old\nold old\narchive: old',
    stages: [
      { task: 'Change only the first old on line 1 to new.', target: 'new old\nold old\narchive: old' },
      { task: 'Change the remaining old values on lines 1 and 2 to new; leave the archive untouched.', target: 'new new\nnew new\narchive: old' },
      { task: 'Change only the two new values on line 2 to live, using a line address or confirmation.', target: 'new new\nlive live\narchive: old' },
    ],
  }),
  scenario({
    id: 'visual-selection', chapter: 'Text objects · select by meaning', sources: ['1.5.3', '1.6.4'],
    title: 'Select, copy, reshape', subtitle: 'v · V · y · p',
    description: 'v selects characters and V selects complete lines. Move the selection endpoint before applying an operator. This browser can edit and yank selections; exporting a selected range to a file is covered in the terminal reference.',
    hints: [{ keys: 'viw / y', meaning: 'select a word / copy selection' }, { keys: 'Vj / y', meaning: 'select two lines / copy' }],
    initial: 'north south\ncopy: \nkeep',
    stages: [
      { task: 'Copy south after "copy: " on line 2 without changing line 1.', target: 'north south\ncopy: south\nkeep' },
      { task: 'Duplicate the first two lines immediately above keep.', target: 'north south\ncopy: south\nnorth south\ncopy: south\nkeep' },
    ],
  }),
  scenario({
    id: 'word-objects', chapter: 'Text objects · select by meaning', sources: ['2.1.1'],
    title: 'Whitespace is part of the edit', subtitle: 'iw · aw · ciw · daw',
    description: 'iw targets the word itself; aw includes adjacent whitespace. Word text objects work from inside a word, unlike w, which travels forward from the cursor. Clean a record while preserving its separators.',
    hints: [{ keys: 'ciw', meaning: 'replace the surrounding word' }, { keys: 'diw / daw', meaning: 'delete word / word with whitespace' }],
    initial: 'owner=temporary\nremove this extra word', cursor: 9,
    stages: [
      { task: 'Replace temporary with operator, keeping owner= intact.', target: 'owner=operator\nremove this extra word' },
      { task: 'Delete "extra " on line 2, including its trailing space.', target: 'owner=operator\nremove this word' },
    ],
  }),
  scenario({
    id: 'bracket-objects', chapter: 'Text objects · select by meaning', sources: ['2.1.1'],
    title: 'Inside versus around', subtitle: 'di( · da[ · ci{',
    description: 'Inner objects preserve their delimiters; around objects include them. These operations work from inside a nested structure. Keep the enclosing expression valid as you replace and remove components.',
    hints: [{ keys: 'ci( / ci{', meaning: 'change inside delimiters' }, { keys: 'da[', meaning: 'delete brackets and their contents' }],
    initial: 'call(stale, values)\ncache = [temporary]\nflags = {old: false}', cursor: 8,
    stages: [
      { task: 'Replace the arguments inside call(...) with "fresh". Preserve the parentheses.', target: 'call(fresh)\ncache = [temporary]\nflags = {old: false}' },
      { task: 'Remove [temporary], including its square brackets. Keep the space after "=".', target: 'call(fresh)\ncache = \nflags = {old: false}' },
      { task: 'Replace the contents of the braces with "ready: true".', target: 'call(fresh)\ncache = \nflags = {ready: true}' },
    ],
  }),
  scenario({
    id: 'quote-tag-objects', chapter: 'Text objects · select by meaning', sources: ['2.1.1'],
    language: 'html',
    title: 'Edit content, keep its wrapper', subtitle: 'ci" · cit · gUit',
    description: 'Quotes and HTML tags are text objects too. ci" changes quoted content. cit changes the content of a tag, and gUit uppercases it. This exercise enables HTML parsing so the embedded editor can identify tag boundaries.',
    hints: [{ keys: 'ci"', meaning: 'change inside double quotes' }, { keys: 'cit / gUit', meaning: 'change / uppercase tag contents' }],
    initial: 'label="temporary"\n<strong>quiet</strong>', cursor: 9,
    stages: [
      { task: 'Change the quoted label to stable without replacing its quotes.', target: 'label="stable"\n<strong>quiet</strong>' },
      { task: 'Uppercase the word inside the strong tag without changing the markup.', target: 'label="stable"\n<strong>QUIET</strong>' },
    ],
  }),
  scenario({
    id: 'prose-objects', chapter: 'Text objects · select by meaning', sources: ['2.1.1'],
    title: 'Edit prose in larger pieces', subtitle: 'as · ip · ap',
    description: 'Sentence and paragraph objects let you edit prose without measuring character ranges. as includes the surrounding sentence spacing. ip excludes separator blank lines, while ap includes adjacent paragraph spacing.',
    hints: [{ keys: 'das', meaning: 'delete a sentence and its spacing' }, { keys: 'dip / dap', meaning: 'delete inner / around paragraph' }],
    initial: 'Keep this. Remove this. Keep that.\n\nDiscard this paragraph.\nIt has two lines.\n\nFinal paragraph.', cursor: 11,
    stages: [
      { task: 'Delete the middle sentence and its following space, leaving "Keep this. Keep that." on line 1.', target: 'Keep this. Keep that.\n\nDiscard this paragraph.\nIt has two lines.\n\nFinal paragraph.' },
      { task: 'Remove the entire two-line Discard paragraph and one adjacent blank line. Keep a single blank line between the surviving paragraphs.', target: 'Keep this. Keep that.\n\nFinal paragraph.' },
    ],
  }),
  scenario({
    id: 'format-prose', chapter: 'Text objects · select by meaning', sources: ['2.1.1'],
    title: 'Give a paragraph a measure', subtitle: ':set textwidth · gqip',
    description: 'gq formats text to the configured width. Set textwidth to 18, then format the current paragraph. This is actual buffer formatting, not visual wrapping. A later checkpoint changes the width again.',
    hints: [{ keys: ':set tw=18', meaning: 'set the formatting width' }, { keys: 'gqip', meaning: 'format the inner paragraph' }],
    initial: 'alpha beta gamma delta epsilon zeta eta theta',
    stages: [
      { task: 'Format the paragraph to width 18: lines should be "alpha beta gamma", "delta epsilon zeta", and "eta theta".', target: 'alpha beta gamma\ndelta epsilon zeta\neta theta' },
      { task: 'Set width to 80 and reformat the paragraph back onto one line.', target: 'alpha beta gamma delta epsilon zeta eta theta' },
    ],
  }),
  scenario({
    id: 'named-registers', chapter: 'Registers & marks · keep your place', sources: ['2.1.2'],
    title: 'Carry two values at once', subtitle: '"a · "b · Ctrl+r',
    description: 'Named registers keep independent pieces of text. Yank one word into a and another into b, then insert them into different placeholders. In Insert mode, Ctrl+r followed by the register name inserts its contents.',
    hints: [{ keys: '"ayiw / "byiw', meaning: 'copy words into a / b' }, { keys: 'Ctrl+r a', meaning: 'insert register a while typing' }, { keys: ':reg a b', meaning: 'inspect named registers' }],
    initial: 'source: cedar maple\nprimary: TODO\nsecondary: TODO', cursor: 8,
    stages: [
      { task: 'Store cedar in register a and maple in register b. Replace the first TODO with cedar; keep the source line.', target: 'source: cedar maple\nprimary: cedar\nsecondary: TODO' },
      { task: 'Replace the remaining TODO with maple from register b.', target: 'source: cedar maple\nprimary: cedar\nsecondary: maple' },
    ],
  }),
  scenario({
    id: 'numbered-registers', chapter: 'Registers & marks · keep your place', sources: ['2.1.4'],
    title: 'Recover a deletion trail', subtitle: '"0 · "1 · "2 · :reg',
    description: 'Register 0 holds the latest yank. Whole-line deletions enter register 1 and shift earlier deletions toward 9. Inspect :reg, then retrieve the right historical deletion instead of undoing unrelated work.',
    hints: [{ keys: ':reg', meaning: 'inspect register contents' }, { keys: '"2p / "0p', meaning: 'put an older deletion / latest yank' }],
    initial: 'alpha\nbeta\ngamma\nanchor',
    stages: [
      { task: 'Yank alpha, then delete alpha and beta as two separate dd commands. Leave gamma and anchor.', target: 'gamma\nanchor' },
      { task: 'Put alpha from register 2 below anchor.', target: 'gamma\nanchor\nalpha' },
      { task: 'Put a second alpha from the yank register 0 at the end.', target: 'gamma\nanchor\nalpha\nalpha' },
    ],
  }),
  scenario({
    id: 'blackhole-register', chapter: 'Registers & marks · keep your place', sources: ['2.1.5'],
    title: 'Throw away without forgetting', subtitle: '"_ · unnamed register',
    description: 'The black-hole register discards text without overwriting your yank. Save a useful line in the unnamed register, remove two noisy records through the black hole, and put the saved line back. Avoid yanking anything else in between.',
    hints: [{ keys: 'yy', meaning: 'copy the useful line' }, { keys: '"_dd', meaning: 'discard without changing registers' }, { keys: 'p', meaning: 'put the retained copy' }],
    initial: 'token\nnoise one\nnoise two\nanchor',
    stages: [
      { task: 'Yank token, then discard both noise lines through the black hole.', target: 'token\nanchor' },
      { task: 'Put the retained token line after anchor using the unnamed register.', target: 'token\nanchor\ntoken' },
    ],
  }),
  scenario({
    id: 'marked-block', chapter: 'Registers & marks · keep your place', sources: ['2.1.6'],
    title: 'Move a block without counting', subtitle: 'ma · \'a · "a',
    description: 'A mark remembers a buffer location; a register remembers text. They are separate namespaces. Mark the beginning of a block, use a mark motion to cut it into register a, then move it below the anchor without counting lines.',
    hints: [{ keys: 'ma / \'a', meaning: 'set mark a / jump to its line' }, { keys: '"ad\'a', meaning: 'cut through mark a into register a' }, { keys: '"ap', meaning: 'put register a below' }],
    initial: 'HEADER\nfunction start() {\n  run();\n}\nANCHOR\nFOOTER', cursor: 7,
    stages: [
      { task: 'Mark the function start with ma, reach its closing brace, and cut the whole three-line function into register a.', target: 'HEADER\nANCHOR\nFOOTER' },
      { task: 'Put that function between ANCHOR and FOOTER.', target: 'HEADER\nANCHOR\nfunction start() {\n  run();\n}\nFOOTER' },
    ],
  }),
  scenario({
    id: 'release-capstone', chapter: 'Challenges · combine the skills', sources: ['1.2.5', '1.3.4', '1.4.4', '2.1.1'],
    title: 'Ship the configuration', subtitle: 'Multi-operation refactor',
    description: 'A realistic edit mixes operators, text objects, line removal, and a scoped substitution. No single-word finish line: complete three dependent checkpoints while preserving the comments and archived section.',
    hints: [{ keys: 'ci" / ciw', meaning: 'edit a string / word' }, { keys: ':2,4s/dev/prod/g', meaning: 'limit a replacement to active settings' }],
    initial: '# active\nname = "draft"\nenv = dev\nurl = dev.example\nobsolete = true\n# archive\nenv = dev',
    stages: [
      { task: 'Rename draft to release inside its quotes, and remove the obsolete setting.', target: '# active\nname = "release"\nenv = dev\nurl = dev.example\n# archive\nenv = dev' },
      { task: 'Change dev to prod only in the active env and url settings. Preserve the archive.', target: '# active\nname = "release"\nenv = prod\nurl = prod.example\n# archive\nenv = dev' },
      { task: 'Insert "enabled = true" immediately before the archive heading.', target: '# active\nname = "release"\nenv = prod\nurl = prod.example\nenabled = true\n# archive\nenv = dev' },
    ],
  }),
  scenario({
    id: 'document-capstone', chapter: 'Challenges · combine the skills', sources: ['1.6.4', '2.1.1', '2.1.2'],
    language: 'html',
    title: 'Restructure a handoff', subtitle: 'Prose, registers, and structure',
    description: 'Bring the more advanced skills together: edit tagged content, move a paragraph, and retain an important identifier. The goal is an exact final document, not a prescribed keystroke sequence.',
    hints: [{ keys: 'cit', meaning: 'replace tag content' }, { keys: 'dap / p', meaning: 'move a paragraph' }, { keys: 'yiw', meaning: 'retain a word for reuse' }],
    initial: '<h1>Draft</h1>\n\nOwner: cedar\n\nNotes: remove this paragraph.\n\nStatus: pending',
    stages: [
      { task: 'Change the heading content to Handoff and remove the Notes paragraph, including one surrounding blank line.', target: '<h1>Handoff</h1>\n\nOwner: cedar\n\nStatus: pending' },
      { task: 'Move Status above Owner, with one blank line between each section.', target: '<h1>Handoff</h1>\n\nStatus: pending\n\nOwner: cedar' },
      { task: 'Change pending to ready and append "Reviewer: cedar" on a new line after Owner, reusing the owner name.', target: '<h1>Handoff</h1>\n\nStatus: ready\n\nOwner: cedar\nReviewer: cedar' },
    ],
  }),
  {
    kind: 'reference', id: 'terminal-files', chapter: 'Beyond the browser · terminal Vim', sources: ['1.1.2', '1.1.6', '1.5.2'],
    title: 'Save, leave, and recover', subtitle: 'Write · quit · discard',
    description: 'A browser buffer is not a Vim process or an operating-system file. These commands belong in terminal Vim, not in this embedded editor.',
    hints: [{ keys: ':w / :wq / :q!', meaning: 'write / write and quit / discard and quit' }],
    notes: ['In terminal Vim, :w writes the current file, :w other.txt writes to another path, and :wq writes before quitting. :q! discards unsaved edits; it is not an undo command.',
      'Practice safely on a disposable file: start vim scratch.txt, make an edit, write it, edit again, and discard only the unsaved second edit. This app neither writes that file nor closes Vim.',
      'Terminal Vim also has U to restore changes on the current line. That differs from u, which traverses undo history. This embedded implementation does not provide Normal-mode U; practice it in terminal Vim instead.'],
    question: 'You need to keep your current edits and exit terminal Vim. Which command does both?',
    choices: [':q!', ':wq', ':q'], answer: 1,
  },
  {
    kind: 'reference', id: 'terminal-shell-read', chapter: 'Beyond the browser · terminal Vim', sources: ['1.5.1', '1.5.4'],
    title: 'Bring outside data into a buffer', subtitle: ':! · :r · :r!',
    description: 'Terminal Vim can launch shell commands and read files. The browser intentionally has no shell or arbitrary filesystem access.',
    hints: [{ keys: ':!pwd', meaning: 'display shell output outside the buffer' }, { keys: ':r notes.txt', meaning: 'insert a file after the current line' }, { keys: ':r!date', meaning: 'insert command output' }],
    notes: ['In a disposable terminal file, compare :!date with :r!date: the former displays command output, while the latter inserts it into your document.',
      ':r notes.txt inserts file contents after the current line. Only run shell commands you understand; their effects occur on your machine, not in a sandbox provided by this app.'],
    question: 'Which terminal command inserts the contents of notes.txt into the current buffer?',
    choices: [':!notes.txt', ':w notes.txt', ':r notes.txt'], answer: 2,
  },
  {
    kind: 'reference', id: 'terminal-range-write', chapter: 'Beyond the browser · terminal Vim', sources: ['1.5.3'],
    title: 'Export only the selected lines', subtitle: 'V · :\'<,\'>w',
    description: 'Visual selections can become Ex ranges. The selection exercise teaches selection itself; writing that range to disk needs terminal Vim.',
    hints: [{ keys: 'Vj', meaning: 'select two lines' }, { keys: ":'<,'>w excerpt.txt", meaning: 'write the selected range' }],
    notes: ['After selecting lines with V and a motion, pressing : pre-fills the Visual range \'<,\'>. Adding w excerpt.txt writes only those lines.',
      'An explicit range such as :3,6w excerpt.txt writes lines 3 through 6. The current buffer stays open; this is not the same as writing the whole file and quitting.'],
    question: 'What does :3,6w excerpt.txt write in terminal Vim?',
    choices: ['Only lines 3 through 6', 'The complete file six times', 'Only the current word'], answer: 0,
  },
  {
    kind: 'reference', id: 'terminal-search-options', chapter: 'Beyond the browser · terminal Vim', sources: ['1.6.5'],
    title: 'Make search behavior explicit', subtitle: 'ignorecase · hlsearch · incsearch',
    description: 'Terminal Vim search options and the embedded implementation are not identical. In particular, do not assume :set ic, :set hls, or :set is is implemented here.',
    hints: [{ keys: ':set ic / :set noic', meaning: 'enable / disable case-insensitive search' }, { keys: ':set hls is', meaning: 'highlight matches and search incrementally' }, { keys: ':nohlsearch', meaning: 'clear current search highlighting' }],
    notes: ['In terminal Vim, ignorecase changes case matching; hlsearch highlights matches; incsearch updates the search position while the pattern is being entered.',
      'Use :set noic to disable ignorecase. The pattern escape \\c can request case-insensitivity for one search. The embedded editor has its own search behavior, so the lesson does not pretend these options are interchangeable.'],
    question: 'Which option controls case-insensitive matching, rather than match highlighting?',
    choices: ['hlsearch', 'ignorecase', 'incsearch'], answer: 1,
  },
  {
    kind: 'reference', id: 'terminal-help', chapter: 'Beyond the browser · terminal Vim', sources: ['1.7.1'],
    title: 'Read the editor’s own manual', subtitle: ':help · Ctrl+w',
    description: 'The terminal help system is a searchable collection of Vim buffers. This app does not open real Vim help windows or emulate window management.',
    hints: [{ keys: ':help iw', meaning: 'open documentation for a topic' }, { keys: 'Ctrl+w Ctrl+w', meaning: 'cycle Vim windows' }, { keys: ':q', meaning: 'close the current help window' }],
    notes: ['In terminal Vim, try :help iw, :help registers, or :help user-manual. Help opens in another window, not a new browser tab.',
      'Ctrl+w Ctrl+w changes the active Vim window. Use :q in the help window to close it without quitting the other editing window.'],
    question: 'Which command opens the built-in documentation for registers in terminal Vim?',
    choices: [':registers-help', ':help registers', ':!registers'], answer: 1,
  },
  {
    kind: 'reference', id: 'terminal-startup-completion', chapter: 'Beyond the browser · terminal Vim', sources: ['1.7.2', '1.7.3'],
    title: 'Keep settings and discover commands', subtitle: 'vimrc · Ctrl+d · Tab',
    description: 'A startup script persists terminal Vim preferences. Ex completion discovers command names and paths; neither is a web-app settings file.',
    hints: [{ keys: ':e ~/.vimrc', meaning: 'edit a Unix Vim startup file' }, { keys: 'Ctrl+d / Tab', meaning: 'list / complete Ex candidates' }],
    notes: ['On Unix, ~/.vimrc is a common Vim startup file. In terminal Vim, add a setting such as set number, write the file, and check it in a new Vim process. Other operating systems and Neovim use different configuration locations.',
      'While entering an Ex command, Ctrl+d lists candidates and Tab completes them. This is command-line completion, not Insert-mode word completion. The app does not load your vimrc or promise filesystem completion.'],
    question: 'Why put set number in a terminal Vim startup file rather than entering :set number once?',
    choices: ['To repeat the preference in future Vim sessions', 'To change ZMK firmware', 'To export the current selection'], answer: 0,
  },
  {
    kind: 'reference', id: 'expression-register', chapter: 'Beyond the browser · terminal Vim', sources: ['2.1.3'],
    title: 'Compute while inserting', subtitle: 'Ctrl+r = · expression register',
    description: 'Terminal Vim can insert evaluated expressions. The embedded Vim implementation does not supply a Vimscript evaluator or system() execution.',
    hints: [{ keys: 'Ctrl+r =', meaning: 'start an expression in Insert mode' }],
    notes: ['In terminal Vim Insert mode, Ctrl+r followed by = opens an expression prompt. Entering 24*60 and pressing Enter inserts 1440 at the cursor.',
      'system() calls depend on the operating system and execute a command. They are not available in this app. Named-register insertion with Ctrl+r a is covered by a live exercise instead.'],
    question: 'What does 24*60 in the terminal Vim expression register insert?',
    choices: ['The literal text 24*60', '1440', 'A shell script file'], answer: 1,
  },
  {
    kind: 'reference', id: 'clipboard-and-plugins', chapter: 'Beyond the browser · terminal Vim', sources: ['2.1.1', '2.1.5'],
    title: 'Know where the integration ends', subtitle: '"+ · "* · plugins',
    description: 'Not every command shown in a tutor is universal. Clipboard access depends on the Vim build and desktop; surrounding text with yss" is a plugin convention, not a stock Vim operator.',
    hints: [{ keys: '"+yy / "+p', meaning: 'system clipboard copy / paste when supported' }, { keys: '"_dd', meaning: 'black-hole deletion, available in the live exercise' }],
    notes: ['In supported terminal builds, + addresses the system clipboard. On X11, * usually addresses the primary selection. Check :version and the relevant clipboard help; browser permissions and mappings are a separate integration.',
      'The tutor’s surround-style example needs a plugin such as vim-surround. This app does not install it or silently reinterpret it. Core quote/tag objects, named and numbered registers, and black-hole deletion have separate live exercises.'],
    question: 'Which operation is a plugin convention rather than a stock Vim command?',
    choices: ['diw', '"_dd', 'yss"'], answer: 2,
  },
];
