import { expect, it } from 'vitest';
import { search } from '../src/engine/search.ts';
import { EXAMPLES } from '../src/examples.ts';
import { toQuery, toSimple } from '../src/form.ts';
import { DICT, hasWordList } from './wordlist.ts';

const run = (title: string) => search(DICT, toQuery(EXAMPLES.find((e) => e.title === title)!.form)).plays.map((p) => p.word);

it.skipIf(!hasWordList).each(EXAMPLES)('help example "$title" finds words', ({ form, advanced }) => {
  expect(search(DICT, toQuery(form)).plays.length).toBeGreaterThan(0);
  // A simple example must not rely on something only Advanced shows.
  if (!advanced) expect(toQuery(toSimple(form))).toEqual(toQuery(form));
});
it.skipIf(!hasWordList)('examples show what their text says', () => {
  expect(run('Build on letters already on the board')).toContain('ANNUAL');
  expect(run('Use only your own letters')).not.toContain('ANNUAL');
  expect(run('A letter in an exact spot').every((w) => w.at(-2) === 'Q')).toBe(true);
});
