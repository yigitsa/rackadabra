import { expect, it } from 'vitest';
// @ts-expect-error plain JS build script
import { build, parseSource, resolve } from '../scripts/build-dict.mjs';
import { hasWordList, source } from './wordlist.ts';


// Words per length in NWL2023.
const COUNTS = { 2: 107, 3: 1085, 4: 4247, 5: 9476, 6: 16706, 7: 25473, 8: 31736, 9: 31229, 10: 25028 };

it.skipIf(!hasWordList)('has every word of each length', () => {
  const { words, defs } = build(source) as { words: string[]; defs: string[] };
  for (const [n, count] of Object.entries(COUNTS)) expect(words.filter((w) => w.length === Number(n))).toHaveLength(count);
  expect(defs).toHaveLength(words.length);
  expect(defs.some((d) => /[<>{}\n]/.test(d))).toBe(false);
});
it.skipIf(!hasWordList)('makes definitions readable', () => {
  const raw = parseSource(source);
  expect(resolve(raw, 'ANNUALS')).toBe('(noun) ANNUAL: a publication issued once a year');
  expect(resolve(raw, 'WENT')).toBe('(verb) GO: to move along');
  expect(resolve(raw, 'ZA')).toBe('(noun) a pizza (PIZZA: an Italian open pie)');
  expect(resolve(raw, 'MEDAILLONS')).toBe('(noun) form of MEDAILLON');
});
it('rejects malformed lines', () => {
  expect(() => parseSource('abc def')).toThrow();
  expect(() => parseSource('AB x\nAB y')).toThrow();
});
