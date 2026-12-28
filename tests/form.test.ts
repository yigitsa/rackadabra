import { describe, expect, it } from 'vitest';
import {
  clearFilters, cyclePremium, emptyForm, filterLetters, hasFilters, newRow, placePreview, splitOptions, tidyFilter, toQuery, toSimple,
  toggleSource, typeFilter, typeRack, type Form,
} from '../src/form.ts';

const rack = (t: string) => typeRack([], 0, t).tiles;
const field = (t: string) => typeFilter([], 0, t).tiles;
const text = (ts: { letter: string }[]) => ts.map((t) => t.letter).join('');
const form = (p: Partial<Form>): Form => ({ ...emptyForm(), ...p });

describe('typing letters', () => {
  it('upper-cases, drops junk, and inserts at the caret', () => {
    expect(text(rack('a1b é?'))).toBe('AB?');
    const r = typeRack(rack('AC'), 1, 'b');
    expect([text(r.tiles), r.caret]).toEqual(['ABC', 2]);
  });
  it('stops at 12 letters and 2 blanks', () => {
    expect(rack('ABCDEFGHIJKLMNO')).toHaveLength(12);
    expect(text(rack('A???B'))).toBe('A??B');
  });
});

describe('typing filters', () => {
  it('accepts /, comma, | and space between alternatives, never empty ones', () => {
    expect(text(field('at/et, ot|ut'))).toBe('AT/ET/OT/UT');
    expect(text(field('//at//'))).toBe('AT/');
    expect(splitOptions(field('at/')).map(text)).toEqual(['AT']);
  });
  it('leaves no lone separator behind when the letters are gone', () => {
    expect(tidyFilter(field('a/').slice(1))).toEqual([]);
    expect(text(tidyFilter(field('a/')))).toBe('A/');
  });
  it('does not accept blanks', () => expect(text(field('a?t'))).toBe('AT'));
  it('starts on the board and toggles to the rack', () => {
    const t = field('a/t');
    expect(t[0]!.fromRack).toBe(false);
    expect(toggleSource(t, 0)[0]!.fromRack).toBe(true);
    expect(toggleSource(t, 1)).toEqual(t);
  });
});

it('premium marks cycle none, DL, TL, none and skip blanks', () => {
  let r = rack('Z?');
  const seen = [1, 2, 3].map(() => (r = cyclePremium(r, 0))[0]!.multiplier);
  expect(seen).toEqual([2, 3, 1]);
  expect(cyclePremium(r, 1)).toEqual(r);
});

describe('building the query', () => {
  it('leaves out empty fields', () => expect(toQuery(form({ rack: rack('AB') })).blocks).toEqual([]));
  it('maps each field to its place', () => {
    const q = toQuery(form({
      starts: field('a'), ends: field('b'),
      contains: [{ ...newRow(1), tiles: field('c') }, { id: 2, tiles: field('d'), from: 'end', index: 2 }],
    }));
    expect(q.blocks.map((b) => b.place)).toEqual([
      { kind: 'start', index: 1 }, { kind: 'end', index: 1 }, { kind: 'any' }, { kind: 'end', index: 2 },
    ]);
  });
  it('accepts a length range entered backwards', () => {
    expect(toQuery(form({ minLength: 7, maxLength: 4 }))).toMatchObject({ minLength: 4, maxLength: 7 });
  });
});

describe('clearing and switching modes', () => {
  const full = form({
    rack: cyclePremium(rack('Z'), 0), starts: field('a'), minLength: 3, maxLength: 6,
    contains: [newRow(1), { id: 2, tiles: field('x'), from: 'start', index: 3 }],
  });
  it('clear filters keeps only the letters', () => {
    expect(hasFilters(full)).toBe(true);
    const c = clearFilters(full);
    expect(c.rack).toEqual(full.rack);
    expect(hasFilters(c)).toBe(false);
  });
  it('simple mode keeps nothing it cannot show', () => {
    const s = toSimple(full);
    expect(s.contains).toHaveLength(1);
    expect(s.contains[0]).toMatchObject({ from: 'any', index: 1 });
    expect(text(s.contains[0]!.tiles)).toBe('X');
    expect([s.minLength, s.maxLength]).toEqual([undefined, undefined]);
    expect(toSimple(form({ minLength: 5, maxLength: 5 })).maxLength).toBe(5);
  });
});

it('previews positions', () => {
  expect(placePreview({ tiles: field('ati'), from: 'start', index: 3 })).toBe('··ATI…');
  expect(placePreview({ tiles: field('q'), from: 'end', index: 2 })).toBe('…Q·');
});

describe('letters named in the filter note', () => {
  it.each(['ARR', 'RAR', 'RRA'])('keeps repeated letters, in the order typed: %s', (letters) => {
    const all = [...letters];
    expect(filterLetters(form({ starts: field(letters) })).board).toEqual(all);
    expect(filterLetters(form({ ends: field(letters) })).board).toEqual(all);
    expect(filterLetters(form({ contains: [{ ...newRow(1), tiles: field(letters) }] })).board).toEqual(all);
  });
  it('lists letters of several filters one after the other', () => {
    expect(filterLetters(form({ starts: field('re'), ends: field('er') })).board).toEqual(['R', 'E', 'E', 'R']);
  });
  it('counts a letter shared by alternatives once, but a repeat within one twice', () => {
    expect(filterLetters(form({ starts: field('at/et/ott') })).board).toEqual(['A', 'T', 'E', 'O', 'T']);
  });
  it('splits letters by source, without separators', () => {
    const f = form({ starts: field('x'), ends: toggleSource(field('t'), 0), contains: [{ ...newRow(1), tiles: field('at/xt') }] });
    expect(filterLetters(f)).toEqual({ board: ['X', 'A', 'T', 'X'], rack: ['T'] });
  });
  it('is empty once the filters are', () => {
    expect(filterLetters(form({ rack: rack('A') }))).toEqual({ board: [], rack: [] });
    expect(filterLetters(clearFilters(form({ starts: field('a') })))).toEqual({ board: [], rack: [] });
  });
});
