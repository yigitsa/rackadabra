import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { search } from '../src/engine/search.ts';
import { cellScore } from '../src/engine/score.ts';
import type { Block, Place, Query, RackTile } from '../src/engine/types.ts';
import { brute } from './bruteforce.ts';
import { DICT, hasWordList } from './wordlist.ts';


// A few letters only, so that random racks and filters collide with real words all the time.
const LETTERS = [...'AENSTLRZ'];
const WORDS = DICT.filter((w) => w.length <= 8 && [...w].every((c) => LETTERS.includes(c)));

const letter = fc.constantFrom(...LETTERS);
const rackTile: fc.Arbitrary<RackTile> = fc.record({ letter, multiplier: fc.constantFrom(1 as const, 1 as const, 2 as const, 3 as const) });
const rack = fc
  .tuple(fc.array(rackTile, { minLength: 1, maxLength: 7 }), fc.integer({ min: 0, max: 2 }))
  .map(([tiles, blanks]) => [...tiles, ...Array.from({ length: blanks }, (): RackTile => ({ letter: '?', multiplier: 1 }))].slice(-7));
const option = fc.array(fc.record({ letter, fromRack: fc.boolean() }), { minLength: 1, maxLength: 2 });
const place: fc.Arbitrary<Place> = fc.oneof(
  fc.constant<Place>({ kind: 'any' }),
  fc.record({ kind: fc.constant('start' as const), index: fc.integer({ min: 1, max: 4 }) }),
  fc.record({ kind: fc.constant('end' as const), index: fc.integer({ min: 1, max: 4 }) }),
);
const block: fc.Arbitrary<Block> = fc.record({ options: fc.array(option, { minLength: 1, maxLength: 3 }), place });
const query: fc.Arbitrary<Query> = fc.record(
  { rack, blocks: fc.array(block, { maxLength: 3 }), minLength: fc.integer({ min: 2, max: 5 }), maxLength: fc.integer({ min: 4, max: 8 }) },
  { requiredKeys: ['rack', 'blocks'] },
);
const fullRack: fc.Arbitrary<Query> = fc.record({
  rack: fc.tuple(fc.array(rackTile, { minLength: 7, maxLength: 7 }), fc.integer({ min: 0, max: 2 }))
    .map(([t, b]) => t.map((x, i): RackTile => (i < b ? { letter: '?', multiplier: 1 } : x))),
  blocks: fc.array(block.map((b) => ({ ...b, options: b.options.map((o) => o.map((t) => ({ ...t, fromRack: true }))) })), { maxLength: 1 }),
});

function check(words: string[], q: Query) {
  const got = search(words, q);
  const want = brute(words, q);
  expect(Object.fromEntries(got.plays.map((p) => [p.word, p.score]))).toEqual(want.plays);
  expect(Object.fromEntries(got.extended.map((w) => [w.word, Object.fromEntries(w.options.map((o) => [o.boardLetter, o.score]))]))).toEqual(want.extended);
  // The highlighted letters must add up to the score that is shown.
  for (const p of [...got.plays, ...got.extended.flatMap((w) => w.options)]) {
    expect(p.cells.map((c) => c.letter).join('')).toBe(p.word);
    expect(p.cells.reduce((s, c) => s + cellScore(c), p.bingo ? 50 : 0)).toBe(p.score);
    expect(p.cells.filter((c) => c.source === 'blank').length).toBeLessThanOrEqual(q.rack.filter((t) => t.letter === '?').length);
  }
  return got;
}

describe.skipIf(!hasWordList)('engine agrees with brute force', () => {
  it('on random queries', () => {
    let hits = 0;
    fc.assert(fc.property(query, (q) => { hits += check(WORDS.filter((w) => w.length <= 6), q).plays.length; }), { numRuns: 250 });
    expect(hits).toBeGreaterThan(200); // guards against a generator that never matches anything
  }, 60_000);

  it('on full racks, including the 8-letter group', () => {
    let hits = 0;
    const words = WORDS.filter((w) => w.length >= 7);
    fc.assert(fc.property(fullRack, (q) => { hits += check(words, q).extended.length; }), { numRuns: 80 });
    expect(hits).toBeGreaterThan(20);
  }, 60_000);
});
