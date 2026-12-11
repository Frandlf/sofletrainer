# Split / flow

A local-first Sofle practice app: Monkeytype-style typing drills and original,
interactive Vim lessons. Runs in a browser, served from a small Docker container.
No account, backend, external fonts, analytics, or runtime network dependencies.

## Run with Docker

```sh
docker compose up --build -d
```

Open **http://localhost:8080**. Stop with `docker compose down`.
The image builds the app with Node 24 and serves the production bundle through
Nginx as a non-root user. Compose binds to loopback only, uses a read-only
filesystem with temporary scratch space, and includes a container health check.
Change the host port in `compose.yaml` if 8080 is already in use.

## Practice

- **Common words**, **Home row**, and **Symbols & code** drills, with 15-, 30-,
  and 60-second tests. The clock begins with the first character and continues
  when the input loses focus or you switch tabs.
- **Net WPM** = correctly positioned characters / 5 / elapsed minutes.
  **Accuracy** counts all attempted characters, including mistakes later fixed
  with Backspace. Paste and drag/drop are disabled in typing practice.
- **40 chapter-grouped Vim lessons**: 32 live exercises with 64 checkpoints,
  plus 8 explicitly labelled terminal-reference assessments. The ten original
  lessons remain as optional warm-ups; jump straight to operators, search,
  text objects, registers/marks, or multi-operation challenges using the sidebar.
- Multi-step exercises keep the same editor buffer, undo history, registers,
  and marks between checkpoints. Finish every checkpoint to complete a lesson.
  Goals check exact text or cursor position in Normal mode, not a prescribed
  command sequence. Suggested commands are learning aids, not enforced rules.
  Reset starts that exercise's buffer and undo history over.
- The embedded CodeMirror Vim implementation supports modal editing, not a
  full Vim/Neovim process. Terminal-only lessons explain the missing integration
  and require a correct knowledge-check answer; there is no fake shell or
  filesystem, Vimscript expression evaluator, vimrc loader, or surround plugin.
- **Double-tap Space** (two separate presses within 500 ms) after completing a
  typing test to restart it, or after completing a Vim lesson to advance. The
  In a multi-step exercise it continues to the next completed checkpoint.
  The last lesson returns to practice. The shortcut leaves active tests, unfinished
  checkpoints, Vim Insert/Visual/search modes, settings, and other controls alone;
  holding Space or using modifiers does not activate it.
- The **Progress** view keeps your last 100 completed tests and lesson
  completions. In-progress typing tests and lesson buffers are not persisted.

## Vim tutor topic coverage

The curriculum uses original practice documents and explanations, rather than
reproducing the Vim Tutor text. Each lesson displays the relevant numbered topics
from the supplied `tutor1` and `tutor2` (version 1.7).

| Tutor topics | App coverage |
| --- | --- |
| 1.1.1, 1.1.3–1.1.5 | Home-row movement, character edits, insertion, and appending |
| 1.1.2, 1.1.6 | Saving/quitting/discarding: terminal file-lifecycle assessment |
| 1.2.1–1.2.7 | Operator/motion grammar, counted word/line deletions, undo/redo checkpoints |
| 1.3.1–1.3.4 | Cut/put, single-character replacement, and change operators |
| 1.4.1–1.4.4 | Whole-buffer travel, search direction/repetition, delimiter matching, scoped substitution |
| 1.5.1, 1.5.2, 1.5.4 | Shell execution, writing files, reading files/command output: terminal assessments |
| 1.5.3 | Live Visual selections, plus a terminal range-write assessment |
| 1.6.1–1.6.4 | Open above/below, append, Replace mode, Visual copy/paste |
| 1.6.5 | Search options and embedded-editor differences: reference assessment |
| 1.7.1–1.7.3 | Help windows, startup configuration, Ex/path completion: terminal assessments |
| 2.1.1 | Word, bracket, quote/tag, sentence/paragraph objects, formatting, case changes; plugin boundary explained separately |
| 2.1.2 | Independent named registers and Insert-mode register insertion |
| 2.1.3 | Expression register and system-call limitations: terminal assessment |
| 2.1.4 | Numbered deletion history and yank register recovery |
| 2.1.5 | Live black-hole workflow; system clipboard/build differences explained separately |
| 2.1.6 | Mark-based block moves with a named register |

Exercises deliberately vary the work: configuration repairs, deployment
reordering, nested structures, scoped renames, prose cleanup, deletion recovery,
and two combined refactors. Original warm-up IDs are unchanged, so previous
completions remain valid. New exercises have new IDs and must be completed
separately. Checkpoint progress resets when leaving a lesson or reloading.

## Match your Sofle layout

The app starts with a **sample 58-key QWERTY Sofle** and illustrative Base,
Lower, and Raise layers. It does **not** claim to match your ZMK firmware.

1. Click **Sofle / ZMK** in the header.
2. Select **Download current JSON**.
3. Edit the file to reflect your firmware layout.
4. Select **Import layout JSON** to apply it.

The format is `{ "name": "...", "layers": [...] }`. Each layer has a `name`,
`left`, and `right`. Each half contains five arrays: four rows of six keys,
then a thumb row of five. Each key is an object:

```json
{ "label": "A", "output": "a", "code": "KeyA" }
```

`label` is required; `output` and `code` are optional. `output` is the character
emitted (use `" "` for Space). `code` is a browser `KeyboardEvent.code` for
non-character highlights, such as `Escape` or `ArrowLeft`. Layer count is 1–8;
files are limited to 100 KB. See `src/keymap.ts` for the complete sample and
validation rules. Use **Restore sample layout** to undo a custom import.

**Important browser limitation:** ZMK sends logical key events. A web page
cannot reliably read your active firmware layer, physical switch location,
combos, hold-taps, or custom behaviors. Layer tabs are a **manual visual
reference**, and highlights show matching outputs, not firmware telemetry.
Typing drills remain English QWERTY-oriented content; importing a layout
changes the visual reference, not lesson text or key bindings. Raw `.keymap`
files are not imported directly. The app does not flash or modify your keyboard.

## Data and privacy

Results, lesson completions, and your imported layout are saved in
`localStorage` under `split-flow:v1`. Data stays on the current browser profile
and origin; `localhost` and `127.0.0.1`, or different ports, have separate
storage. No Docker volume is needed. Clearing site data clears your progress.
If saved data is unreadable, the app warns and leaves it untouched; clear this
site's data in browser settings to start fresh. If saving is blocked or storage
is full, a warning appears and you can still practice for the current visit.

## Local development

Use Node **22.18+** (Node 24 LTS recommended) and npm.

```sh
npm ci
npm run dev
```

Vite prints the development URL (normally http://localhost:5173).

```sh
npm test          # Focused tests using Node's built-in test runner
npm run build     # Strict TypeScript check and production bundle
npm run preview   # Serve the production bundle locally
```

The focused tests check topic coverage, nontrivial checkpoint goals, validation,
and persistence. `tests/lesson-solutions.mjs` contains real keystroke solutions
for exercising every live checkpoint in browser verification; these are not
shipped as application code.

The app uses TypeScript, Vite, CodeMirror 6, and
`@replit/codemirror-vim`. Docker does not need Node installed on the host.
