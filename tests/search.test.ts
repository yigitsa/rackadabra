import { describe, expect, it } from 'vitest';
import { search } from '../src/engine/search.ts';
import type { Play } from '../src/engine/types.ts';
import { at, block, ends, fromEnd, query, starts } from './helpers.ts';
import { DICT, hasWordList } from './wordlist.ts';


const names = (ps: { word: string }[]) => ps.map((p) => p.word).sort();
const find = (words: string[], ...args: Parameters<typeof query>) => names(search(words, query(...args)).plays);
const one = (word: string, ...args: Parameters<typeof query>): Play => {
  const p = search([word], query(...args)).plays[0];
  if (!p) throw new Error(`${word} not found`);
  return p;
};
/** Cells as text: rack = upper case, blank = (X), board = [X]. */
const show = (p: Play) => p.cells.map((c) => (c.source === 'board' ? `[${c.letter}]` : c.source === 'blank' ? `(${c.letter})` : c.letter)).join('');

describe('rack only', () => {
  it('uses each tile at most once', () => {
    expect(find(['AN', 'NAN', 'ANNA', 'NAAN'], 'ANN')).toEqual(['AN', 'NAN']);
  });
  it('finds nothing for an empty rack, even with filters', () => {
    expect(search(['AN'], query('', [block('AN')]))).toEqual({ plays: [], extended: [] });
  });
  it.skipIf(!hasWordList)('matches the full dictionary for a known rack', () => {
    expect(find(DICT, 'QI')).toEqual(['QI']);
    expect(find(DICT, 'ZA?').includes('ZAX')).toBe(true);
  });
});

describe('blanks', () => {
  it('score 0 and are marked in the word', () => {
    const p = one('QUIZ', 'QUI?');
    expect(show(p)).toBe('QUI(Z)');
    expect(p.score).toBe(12);
  });
  it('are used only when real tiles run out', () => {
    expect(one('ZA', 'ZA?').score).toBe(11);
  });
  it('supports two blanks', () => {
    expect(show(one('PIZZA', 'PIA??'))).toBe('PI(Z)(Z)A');
    expect(find(['PIZZAZZ'], 'PIA??')).toEqual([]);
  });
  it('take the letter that the board tile would otherwise score', () => {
    // One Z is on the board (10 points), the other is the blank (0).
    expect(one('PIZZA', 'PIA?', [block('Z')]).score).toBe(3 + 1 + 1 + 10);
  });
});

describe('board vs rack filter letters', () => {
  it.skipIf(!hasWordList)('adds board letters to the rack: ANULLT + AN', () => {
    expect(find(DICT, 'ANULLT', [block('AN')])).toEqual(expect.arrayContaining(['ANNUL', 'ANNUAL', 'ANT']));
  });
  it.skipIf(!hasWordList)('keeps to my own letters when they are marked as from the rack', () => {
    const r = find(DICT, 'ANULLT', [block('an')]);
    expect(r).not.toContain('ANNUL');
    expect(r).toContain('ANT');
  });
  it('can mix both in one block', () => {
    expect(show(one('CAT', 'CT', [block('At')]))).toBe('C[A]T');
    expect(find(['CAT'], 'C', [block('At')])).toEqual([]);
  });
  it('a letter from the rack may be a blank', () => {
    expect(show(one('QI', 'I?', [block('q')]))).toBe('(Q)I');
  });
  it('drops words that need no tile from the rack', () => {
    expect(find(['AT', 'CAT'], 'C', [block('AT')])).toEqual(['CAT']);
  });
});

describe('starts, ends, contains', () => {
  const W = ['LATE', 'TALE', 'TEAL', 'LEAT', 'ATELIER'];
  it('anchors starts and ends', () => {
    expect(find(W, 'LATE', [starts('t')])).toEqual(['TALE', 'TEAL']);
    expect(find(W, 'LATE', [ends('le')])).toEqual(['TALE']);
  });
  it('requires every block, and lets blocks overlap', () => {
    expect(find(W, 'LATE', [block('at'), block('te')])).toEqual(['LATE']);
    expect(show(one('LATE', 'L', [block('AT'), block('TE')]))).toBe('L[A][T][E]');
  });
  it('lets starts and ends overlap in a short word', () => {
    expect(find(['AHA', 'AHAH'], 'XX', [starts('AH'), ends('HA')])).toEqual([]);
    expect(find(['AHA'], 'A', [starts('ah'), ends('HA')])).toEqual([]);
    expect(show(one('AHA', 'A', [starts('AH')]))).toBe('[A][H]A');
  });
  it('the same block twice needs two occurrences', () => {
    expect(find(['CAT', 'CABALA'], 'CTBL', [block('A'), block('A')])).toEqual([]);
    expect(find(['CAT', 'CASA'], 'CTS', [block('A'), block('A')])).toEqual(['CASA']);
  });
  it('one letter cannot be both on the board and from the rack', () => {
    expect(find(['CAT', 'CASA'], 'CTSA', [block('A'), block('a')])).toEqual(['CASA']);
  });
  it('either/or matches any option', () => {
    expect(find(['CAT', 'COT', 'CUT'], 'C', [block('AT/OT')])).toEqual(['CAT', 'COT']);
  });
  it('either/or never combines letters of different options', () => {
    expect(find(['TACO'], 'C', [block('TA/O')])).toEqual([]);
  });
  it('ignores empty blocks and empty options', () => {
    expect(find(['CAT'], 'CAT', [{ options: [[]], place: { kind: 'any' } }, { options: [], place: { kind: 'any' } }])).toEqual(['CAT']);
  });
});

describe('positions', () => {
  it('counts from the start', () => {
    expect(find(['NATION', 'STATIC', 'ATILT'], 'STCNOL', [at(3, 'ATI')])).toEqual(['STATIC']);
    expect(find(['NATION'], 'NON', [at(2, 'ATI')])).toEqual(['NATION']);
  });
  it('counts from the end', () => {
    expect(find(['TALAQ', 'TRANQS', 'FAQS'], 'TRANSFL', [fromEnd(2, 'Q')])).toEqual(['FAQS', 'TRANQS']);
  });
  it('rejects positions outside the word', () => {
    expect(find(['CAT'], 'CAT', [at(3, 'at')])).toEqual([]);
    expect(find(['CAT'], 'CAT', [fromEnd(3, 'at')])).toEqual([]);
  });
});

describe('length', () => {
  it('honours both ends of a range', () => {
    expect(find(['AT', 'CAT', 'CAST', 'COAST'], 'COAST', [], { minLength: 3, maxLength: 4 })).toEqual(['CAST', 'CAT']);
  });
});

describe('premium letters', () => {
  it('multiplies only the marked tile, and only when it is used', () => {
    expect(one('ZA', 'ZA').score).toBe(11);
    expect(one('ZA', 'Z3A').score).toBe(31);
    expect(one('AT', 'Z3AT').score).toBe(2);
  });
  it('prefers the marked tile among duplicates', () => {
    expect(one('BE', 'BB3E').score).toBe(10);
  });
  it('never applies to board letters or blanks', () => {
    expect(one('ZA', 'Z3A', [block('Z')]).score).toBe(11);
    expect(one('ZA', '?A').score).toBe(1);
  });
});

describe('bingo', () => {
  it('adds 50 only when all 7 tiles are used', () => {
    expect(one('RETAINS', 'RETAINS').score).toBe(57);
    expect(one('RETAIN', 'RETAINS').score).toBe(6);
  });
  it('is not given for 7 letters out of a longer input', () => {
    expect(one('RETAINS', 'RETAINSX').score).toBe(7);
  });
  it('counts rack tiles, not word length', () => {
    expect(one('RETAINS', 'RETAIN', [block('S')]).bingo).toBe(false);
    expect(one('NASTIEST', 'NASTIES', [ends('T')]).score).toBe(58);
  });
});

describe('8 letters with one board tile', () => {
  const ext = (words: string[], ...args: Parameters<typeof query>) =>
    search(words, query(...args)).extended.map((w) => [w.word, Object.fromEntries(w.options.map((o) => [o.boardLetter, o.score]))]);

  it('names the board letter and includes the bonus', () => {
    expect(ext(['RETAINED'], 'RETAIND')).toEqual([['RETAINED', { E: 8 + 1 + 50 }]]);
  });
  it('scores each possible board letter separately when there is a blank', () => {
    // QUIETERS from QUIETR?: board E + blank S, or board S + blank E.
    expect(ext(['QUIETERS'], 'QUIETR?')).toEqual([['QUIETERS', { E: 66, S: 66 }]]);
    // Board Z is worth 10, a blank Z nothing.
    expect(ext(['ZEALOTRY'], 'EALOTR?')).toEqual([['ZEALOTRY', { Z: 66, Y: 60 }]]);
  });
  it('sorts options by score and marks the board square', () => {
    const o = search(['ZEALOTRY'], query('EALOTR?')).extended[0]!.options;
    expect(o.map((x) => x.boardLetter)).toEqual(['Z', 'Y']);
    expect(show(o[0]!)).toBe('[Z]EALOTR(Y)');
    expect(show(o[1]!)).toBe('(Z)EALOTR[Y]');
  });
  it('applies the other filters', () => {
    expect(ext(['RETAINED'], 'RETAIND', [starts('t')])).toEqual([]);
    expect(ext(['RETAINED'], 'RETAIND', [starts('r')])).toHaveLength(1);
    expect(ext(['RETAINED'], 'RETAIND', [], { maxLength: 7 })).toEqual([]);
  });
  it('never uses a letter marked as mine as the board letter', () => {
    expect(ext(['ZEALOTRY'], 'EALOTR?', [starts('z')])).toEqual([['ZEALOTRY', { Y: 60 }]]);
  });
  it('needs exactly 7 letters and no board letters in the filters', () => {
    expect(ext(['RETAINED'], 'RETAIN?D')).toEqual([]);
    expect(ext(['RETAINED'], 'RETAIN')).toEqual([]);
    expect(ext(['RETAINED'], 'RETAIND', [block('E')])).toEqual([]);
    expect(find(['RETAINED'], 'RETAIND', [block('E')])).toEqual(['RETAINED']);
  });
});
