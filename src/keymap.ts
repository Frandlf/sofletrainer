export interface Key {
  label: string;
  output?: string;
  code?: string;
}

export interface Layer {
  name: string;
  left: Key[][];
  right: Key[][];
}

export interface Keymap {
  name: string;
  layers: Layer[];
}

const key = (label: string, code?: string, output?: string): Key => ({
  label,
  ...(code ? { code } : {}),
  ...(output !== undefined ? { output } : {}),
});
const letters = (text: string): Key[] => [...text].map(c => key(c.toUpperCase(), `Key${c.toUpperCase()}`, c));
const digits = (text: string): Key[] => [...text].map(c => key(c, `Digit${c}`, c));
const outputs = (labels: string[]): Key[] => labels.map(label => key(label, undefined, label.length === 1 ? label : undefined));

export const sampleKeymap: Keymap = {
  name: 'Sofle · sample QWERTY',
  layers: [
    {
      name: 'Base',
      left: [
        [key('esc', 'Escape'), ...digits('12345')],
        [key('tab', 'Tab'), ...letters('qwert')],
        [key('ctrl', 'ControlLeft'), ...letters('asdfg')],
        [key('shift', 'ShiftLeft'), ...letters('zxcvb')],
        [key('gui', 'MetaLeft'), key('alt', 'AltLeft'), key('lower'), key('space', 'Space', ' '), key('enter', 'Enter', '\n')],
      ],
      right: [
        [...digits('67890'), key('bksp', 'Backspace')],
        [...letters('yuiop'), key('\\', 'Backslash', '\\')],
        [...letters('hjkl'), key(';', 'Semicolon', ';'), key("'", 'Quote', "'")],
        [...letters('nm'), key(',', 'Comma', ','), key('.', 'Period', '.'), key('/', 'Slash', '/'), key('shift', 'ShiftRight')],
        [key('enter', 'Enter', '\n'), key('space', 'Space', ' '), key('raise'), key('alt', 'AltRight'), key('gui', 'MetaRight')],
      ],
    },
    {
      name: 'Lower',
      left: [
        outputs(['esc', '!', '@', '#', '$', '%']),
        outputs(['tab', '`', '~', '[', ']', '\\']),
        outputs(['ctrl', '+', '-', '=', '_', '|']),
        outputs(['shift', '(', ')', '{', '}', ':']),
        outputs(['gui', 'alt', 'lower', 'space', 'enter']),
      ],
      right: [
        outputs(['^', '&', '*', '(', ')', 'bksp']),
        outputs(['7', '8', '9', '/', '*', 'del']),
        outputs(['4', '5', '6', '-', '+', '=']),
        outputs(['1', '2', '3', '0', '.', 'shift']),
        outputs(['enter', 'space', 'raise', 'alt', 'gui']),
      ],
    },
    {
      name: 'Raise',
      left: [
        outputs(['esc', 'F1', 'F2', 'F3', 'F4', 'F5']),
        outputs(['tab', 'F6', 'F7', 'F8', 'F9', 'F10']),
        outputs(['ctrl', 'home', 'pgdn', 'pgup', 'end', 'F11']),
        outputs(['shift', 'undo', 'cut', 'copy', 'paste', 'F12']),
        outputs(['gui', 'alt', 'lower', 'space', 'enter']),
      ],
      right: [
        outputs(['F6', 'F7', 'F8', 'F9', 'F10', 'bksp']),
        outputs(['home', 'pgdn', 'pgup', 'end', 'ins', 'del']),
        [key('left', 'ArrowLeft'), key('down', 'ArrowDown'), key('up', 'ArrowUp'), key('right', 'ArrowRight'), key('vol-'), key('vol+')],
        outputs(['prev', 'play', 'next', 'mute', 'stop', 'shift']),
        outputs(['enter', 'space', 'raise', 'alt', 'gui']),
      ],
    },
  ],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readName(value: unknown, context: string, maxLength: number): string {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > maxLength) {
    throw new Error(`${context} must be a non-empty string of at most ${maxLength} characters.`);
  }
  return value;
}

function readRows(value: unknown, context: string): Key[][] {
  if (!Array.isArray(value) || value.length !== 5) {
    throw new Error(`${context} must have 5 rows: four rows of 6 keys and a thumb row of 5.`);
  }
  return value.map((row: unknown, index: number) => {
    if (!Array.isArray(row) || row.length !== (index === 4 ? 5 : 6)) {
      throw new Error(`${context}, row ${index + 1} must have ${index === 4 ? 5 : 6} keys.`);
    }
    return row.map((entry: unknown): Key => {
      if (!isRecord(entry)) throw new Error('Each key must be an object with a label.');
      const label = readName(entry.label, 'Key label', 12);
      if (entry.output !== undefined && (typeof entry.output !== 'string' || entry.output.length > 2)) {
        throw new Error(`Output for "${label}" must be a string of at most 2 characters.`);
      }
      if (entry.code !== undefined && (typeof entry.code !== 'string' || entry.code.length > 40)) {
        throw new Error(`Code for "${label}" must be a string of at most 40 characters.`);
      }
      return {
        label,
        ...(typeof entry.output === 'string' ? { output: entry.output } : {}),
        ...(typeof entry.code === 'string' ? { code: entry.code } : {}),
      };
    });
  });
}

export function parseKeymap(text: string): Keymap {
  if (text.length > 100_000) throw new Error('Keymap must be smaller than 100 KB.');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON. Download the sample to see the expected format.');
  }
  if (!isRecord(value)) throw new Error('Keymap must be a JSON object.');
  const name = readName(value.name, 'Keymap name', 60);
  if (!Array.isArray(value.layers) || value.layers.length === 0 || value.layers.length > 8) {
    throw new Error('Keymap must include between 1 and 8 layers.');
  }
  const layers = value.layers.map((layer: unknown): Layer => {
    if (!isRecord(layer)) throw new Error('Each layer must be an object.');
    return {
      name: readName(layer.name, 'Layer name', 24),
      left: readRows(layer.left, 'Left half'),
      right: readRows(layer.right, 'Right half'),
    };
  });
  return { name, layers };
}
