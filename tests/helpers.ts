import type { Block, FilterTile, Place, Query, RackTile } from '../src/engine/types.ts';

/** "AN" = on the board, "an" = from my rack, "/" separates alternatives. */
export function block(text: string, place: Place = { kind: 'any' }): Block {
  const options = text.split('/').map((o) =>
    [...o].map((c): FilterTile => ({ letter: c.toUpperCase(), fromRack: c === c.toLowerCase() })),
  );
  return { options, place };
}

/** "QUIZ?" with digits marking premiums: "Z3" is a Z on a triple-letter square. */
export function rack(text: string): RackTile[] {
  return [...text.matchAll(/([A-Z?])([23])?/g)].map((m) => ({
    letter: m[1]!,
    multiplier: (m[2] ? Number(m[2]) : 1) as RackTile['multiplier'],
  }));
}

export const query = (letters: string, blocks: Block[] = [], rest: Partial<Query> = {}): Query => ({
  rack: rack(letters), blocks, ...rest,
});

export const starts = (t: string) => block(t, { kind: 'start', index: 1 });
export const ends = (t: string) => block(t, { kind: 'end', index: 1 });
export const at = (index: number, t: string) => block(t, { kind: 'start', index });
export const fromEnd = (index: number, t: string) => block(t, { kind: 'end', index });
