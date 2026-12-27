import { expect, it } from 'vitest';
import { arrange, arrangeExtended } from '../src/engine/sort.ts';
import type { BoardOption, Play } from '../src/engine/types.ts';

const play = (word: string, score: number): Play => ({ word, score, cells: [], bingo: false });
const plays = [play('ZAX', 19), play('STONE', 5), play('NOTES', 5), play('QUIZ', 22), play('ONSET', 7), play('AX', 9)];
const flat = (gs: ReturnType<typeof arrange>) => gs.map((g) => [g.length, g.plays.map((p) => p.word)]);

it('groups longest first, then by score, then alphabetically', () => {
  expect(flat(arrange(plays, 'score', true))).toEqual([[5, ['ONSET', 'NOTES', 'STONE']], [4, ['QUIZ']], [3, ['ZAX']], [2, ['AX']]]);
});
it('sorts by score across lengths when ungrouped', () => {
  expect(flat(arrange(plays, 'score', false))).toEqual([[null, ['QUIZ', 'ZAX', 'AX', 'ONSET', 'NOTES', 'STONE']]]);
});
it('sorts alphabetically, grouped or not', () => {
  expect(flat(arrange(plays, 'alpha', true))[0]).toEqual([5, ['NOTES', 'ONSET', 'STONE']]);
  expect(flat(arrange(plays, 'alpha', false))[0]![1]).toEqual(['AX', 'NOTES', 'ONSET', 'QUIZ', 'STONE', 'ZAX']);
});
it('gives no groups for no results', () => {
  expect(arrange([], 'score', true)).toEqual([]);
  expect(arrange([], 'score', false)).toEqual([]);
});
it('ranks 8-letter words by their best board letter', () => {
  const w = (word: string, ...s: number[]) => ({ word, options: s.map((x): BoardOption => ({ ...play(word, x), boardLetter: 'A' })) });
  expect(arrangeExtended([w('AAA', 60, 58), w('BBB', 66, 57)], 'score').map((x) => x.word)).toEqual(['BBB', 'AAA']);
});
