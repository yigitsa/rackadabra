import type { Cell } from './types.ts';

const VALUES: Record<string, number> = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

export const RACK_SIZE = 7;
export const BINGO_BONUS = 50;

/** Face value of a letter; blanks and anything unknown are worth 0. */
export const letterValue = (letter: string): number => VALUES[letter] ?? 0;

/** Blanks are always 0. Letters already on the board count at face value, without premiums. */
export function cellScore(cell: Cell): number {
  if (cell.source === 'blank') return 0;
  return letterValue(cell.letter) * (cell.source === 'rack' ? cell.multiplier : 1);
}

export const scoreCells = (cells: readonly Cell[], bingo: boolean): number =>
  cells.reduce((sum, c) => sum + cellScore(c), bingo ? BINGO_BONUS : 0);
