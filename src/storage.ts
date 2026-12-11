import { parseKeymap } from './keymap.ts';
import type { Keymap } from './keymap.ts';
import type { Drill, Duration } from './typing.ts';

export interface Result {
  at: string;
  drill: Drill;
  duration: Duration;
  wpm: number;
  accuracy: number;
  errors: number;
}

export interface Progress {
  results: Result[];
  completed: string[];
  keymap: Keymap | null;
}

export const storageKey = 'split-flow:v1';
export const emptyProgress = (): Progress => ({ results: [], completed: [], keymap: null });

export function parseProgress(text: string): Progress {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object' || !('results' in value) || !Array.isArray(value.results)
    || !('completed' in value) || !Array.isArray(value.completed) || !value.completed.every(id => typeof id === 'string')
    || !('keymap' in value)) {
    throw new Error('Saved progress has an invalid format.');
  }
  const results: Result[] = value.results.map((entry: unknown): Result => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid saved typing result.');
    const r = entry as Record<string, unknown>;
    if (typeof r.at !== 'string' || !Number.isFinite(Date.parse(r.at))
      || (r.drill !== 'words' && r.drill !== 'home' && r.drill !== 'symbols')
      || (r.duration !== 15 && r.duration !== 30 && r.duration !== 60)
      || typeof r.wpm !== 'number' || !Number.isFinite(r.wpm) || r.wpm < 0
      || typeof r.accuracy !== 'number' || !Number.isFinite(r.accuracy) || r.accuracy < 0 || r.accuracy > 100
      || typeof r.errors !== 'number' || !Number.isFinite(r.errors) || r.errors < 0) {
      throw new Error('Invalid saved typing result.');
    }
    return { at: r.at, drill: r.drill, duration: r.duration, wpm: r.wpm, accuracy: r.accuracy, errors: r.errors };
  });
  return {
    results: results.slice(-100),
    completed: [...new Set<string>(value.completed)],
    keymap: value.keymap === null ? null : parseKeymap(JSON.stringify(value.keymap)),
  };
}
