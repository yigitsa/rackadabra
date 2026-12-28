// Everything the inputs do, without any UI: typing, toggling, and turning the form into a query.
import type { Block, FilterTile, Multiplier, Place, Query, RackTile } from './engine/types.ts';

export const MAX_RACK = 12;
export const MAX_BLANKS = 2;
export const MAX_WORD = 15;
export const OR = '/';

/** A filter field is a flat list of letters, with OR between alternatives. */
export type FilterField = FilterTile[];

export interface ContainsRow {
  id: number;
  tiles: FilterField;
  from: Place['kind'];
  index: number;
}

export interface Form {
  rack: RackTile[];
  starts: FilterField;
  ends: FilterField;
  contains: ContainsRow[];
  minLength?: number;
  maxLength?: number;
}

export const newRow = (id: number): ContainsRow => ({ id, tiles: [], from: 'any', index: 1 });

export const emptyForm = (): Form => ({ rack: [], starts: [], ends: [], contains: [newRow(1)] });

/** Clears every filter but keeps the letters (and their DL/TL marks). */
export const clearFilters = (form: Form): Form => ({ ...emptyForm(), rack: form.rack });

export const hasFilters = (f: Form): boolean =>
  f.starts.length > 0 || f.ends.length > 0 || f.contains.length > 1 ||
  f.contains.some((r) => r.tiles.length > 0 || r.from !== 'any') ||
  f.minLength !== undefined || f.maxLength !== undefined;

interface Edited<T> { tiles: T[]; caret: number }

/** Inserts typed or pasted text at the caret, ignoring anything that isn't allowed there. */
export function typeRack(tiles: readonly RackTile[], caret: number, text: string): Edited<RackTile> {
  const out = [...tiles];
  for (const ch of text.toUpperCase()) {
    if (!/^[A-Z?]$/.test(ch) || out.length >= MAX_RACK) continue;
    if (ch === '?' && out.filter((t) => t.letter === '?').length >= MAX_BLANKS) continue;
    out.splice(caret++, 0, { letter: ch, multiplier: 1 });
  }
  return { tiles: out, caret };
}

/** Letters land "on the board" by default; "/", "," or space start an alternative. */
export function typeFilter(tiles: readonly FilterTile[], caret: number, text: string): Edited<FilterTile> {
  const out = [...tiles];
  for (let ch of text.toUpperCase()) {
    if (/^[/,|\s]$/.test(ch)) ch = OR;
    if (!/^[A-Z/]$/.test(ch) || out.length >= 24) continue;
    // No empty alternatives: a separator needs a letter before it and none right after.
    if (ch === OR && (caret === 0 || out[caret - 1]!.letter === OR || out[caret]?.letter === OR)) continue;
    out.splice(caret++, 0, { letter: ch, fromRack: false });
  }
  return { tiles: out, caret };
}

/** Drops separators left over once every letter has been deleted. */
export const tidyFilter = (tiles: FilterTile[]): FilterTile[] => (tiles.some((t) => t.letter !== OR) ? tiles : []);

const NEXT: Record<Multiplier, Multiplier> = { 1: 2, 2: 3, 3: 1 };

/** none -> DL -> TL -> none. Blanks are always worth 0, so they take no mark. */
export const cyclePremium = (tiles: readonly RackTile[], i: number): RackTile[] =>
  tiles.map((t, k) => (k === i && t.letter !== '?' ? { ...t, multiplier: NEXT[t.multiplier] } : t));

export const toggleSource = (tiles: readonly FilterTile[], i: number): FilterTile[] =>
  tiles.map((t, k) => (k === i && t.letter !== OR ? { ...t, fromRack: !t.fromRack } : t));

export function splitOptions(field: FilterField): FilterTile[][] {
  const options: FilterTile[][] = [[]];
  for (const t of field) {
    if (t.letter === OR) options.push([]);
    else options.at(-1)!.push(t);
  }
  return options.filter((o) => o.length > 0);
}

/**
 * The letters now in the filters, by where they come from, as typed: ARR gives A, R, R.
 * Alternatives share letters because only one of them is used: AT/ET gives A, T, E.
 */
export function filterLetters(form: Form): { board: string[]; rack: string[] } {
  const tiles = [form.starts, ...form.contains.map((r) => r.tiles), form.ends].flatMap((field) => {
    const needed: FilterTile[] = [];
    for (const option of splitOptions(field)) {
      const spare = [...needed];
      for (const t of option) {
        const at = spare.findIndex((s) => s.letter === t.letter && s.fromRack === t.fromRack);
        if (at < 0) needed.push(t);
        else spare.splice(at, 1);
      }
    }
    return needed;
  });
  const pick = (fromRack: boolean) => tiles.filter((t) => t.fromRack === fromRack).map((t) => t.letter);
  return { board: pick(false), rack: pick(true) };
}

export function toQuery(form: Form): Query {
  const blocks: Block[] = [];
  const add = (field: FilterField, place: Place) => {
    const options = splitOptions(field);
    if (options.length) blocks.push({ options, place });
  };
  add(form.starts, { kind: 'start', index: 1 });
  add(form.ends, { kind: 'end', index: 1 });
  for (const r of form.contains) add(r.tiles, r.from === 'any' ? { kind: 'any' } : { kind: r.from, index: r.index });

  let { minLength, maxLength } = form;
  if (minLength !== undefined && maxLength !== undefined && minLength > maxLength) {
    [minLength, maxLength] = [maxLength, minLength];
  }
  return { rack: form.rack, blocks, minLength, maxLength };
}

/** Leaving Advanced drops whatever Simple can't show, so no hidden filter stays active. */
export function toSimple(form: Form): Form {
  const first = form.contains.find((r) => r.tiles.length > 0) ?? newRow(1);
  const exact = form.minLength === form.maxLength ? form.minLength : undefined;
  return { ...form, contains: [{ ...first, from: 'any', index: 1 }], minLength: exact, maxLength: exact };
}

/** Text picture of a position: "··ATI…" is ATI from the 3rd letter, "…Q·" is Q second to last. */
export function placePreview(row: Pick<ContainsRow, 'tiles' | 'from' | 'index'>): string {
  const text = splitOptions(row.tiles).map((o) => o.map((t) => t.letter).join('')).join('/') || '□';
  const dots = '·'.repeat(row.index - 1);
  return row.from === 'any' ? `…${text}…` : row.from === 'start' ? `${dots}${text}…` : `…${text}${dots}`;
}
