import { RACK_SIZE, scoreCells } from './score.ts';
import type { Block, BoardOption, Cell, ExtendedWord, FilterTile, Play, Query, RackTile, Results } from './types.ts';

const EXTENDED_LENGTH = RACK_SIZE + 1;

/** What the filters say about each letter of the word. */
type Mark = 'free' | 'board' | 'rack';

/** Every start offset at which `option` satisfies the block's placement in `word`. */
export function offsetsOf(word: string, option: readonly FilterTile[], place: Block['place']): number[] {
  const last = word.length - option.length;
  if (last < 0 || option.length === 0) return [];
  const fits = (at: number) =>
    at >= 0 && at <= last && option.every((t, i) => word[at + i] === t.letter);
  if (place.kind === 'start') return fits(place.index - 1) ? [place.index - 1] : [];
  if (place.kind === 'end') return fits(last - (place.index - 1)) ? [last - (place.index - 1)] : [];
  const out: number[] = [];
  for (let at = 0; at <= last; at++) if (fits(at)) out.push(at);
  return out;
}

/**
 * Calls `visit` with the marks of every way to lay all blocks over `word`.
 * Blocks may overlap (LATE satisfies AT + TE) with two exceptions:
 *  - two free "contains" blocks can't sit on exactly the same letters, so A + A needs two As;
 *  - one letter can't be both "on the board" and "from my rack".
 */
export function forEachArrangement(
  word: string,
  blocks: readonly Block[],
  visit: (marks: readonly Mark[]) => void,
): void {
  const marks: Mark[] = Array.from(word, () => 'free');
  const taken = new Set<string>();

  const step = (b: number): void => {
    const block = blocks[b];
    if (!block) return visit(marks);
    for (const option of block.options) {
      for (const at of offsetsOf(word, option, block.place)) {
        const key = `${at}:${option.length}`;
        const free = block.place.kind === 'any';
        if (free && taken.has(key)) continue;
        const clash = option.some((t, i) => {
          const m = marks[at + i];
          return m !== 'free' && m !== (t.fromRack ? 'rack' : 'board');
        });
        if (clash) continue;

        const before = marks.slice(at, at + option.length);
        option.forEach((t, i) => (marks[at + i] = t.fromRack ? 'rack' : 'board'));
        if (free) taken.add(key);
        step(b + 1);
        if (free) taken.delete(key);
        before.forEach((m, i) => (marks[at + i] = m));
      }
    }
  };
  step(0);
}

/** Rack grouped for quick lookup: per letter, its multipliers with the best first. */
interface Rack {
  size: number;
  blanks: number;
  tiles: Map<string, RackTile['multiplier'][]>;
}

function groupRack(rack: readonly RackTile[]): Rack {
  const tiles: Rack['tiles'] = new Map();
  let blanks = 0;
  for (const { letter, multiplier } of rack) {
    if (letter === '?') blanks++;
    else tiles.set(letter, [...(tiles.get(letter) ?? []), multiplier].sort((a, b) => b - a));
  }
  return { size: rack.length, blanks, tiles };
}

/**
 * Fills every non-board letter from the rack, or returns null if it can't be done.
 * Real tiles go first, best premium first, which is always the best-scoring choice
 * because a blank is worth 0 wherever it lands.
 */
function fill(word: string, onBoard: (i: number) => boolean, rack: Rack): Play | null {
  const used = new Map<string, number>();
  let blanksUsed = 0;
  let fromRack = 0;
  const cells: Cell[] = [];
  for (let i = 0; i < word.length; i++) {
    const letter = word[i]!;
    if (onBoard(i)) {
      cells.push({ letter, source: 'board', multiplier: 1 });
      continue;
    }
    fromRack++;
    const n = used.get(letter) ?? 0;
    const multiplier = rack.tiles.get(letter)?.[n];
    if (multiplier !== undefined) {
      used.set(letter, n + 1);
      cells.push({ letter, source: 'rack', multiplier });
    } else if (blanksUsed < rack.blanks) {
      blanksUsed++;
      cells.push({ letter, source: 'blank', multiplier: 1 });
    } else return null;
  }
  if (fromRack === 0) return null; // already on the board: nothing to play
  // With more than 7 letters entered we can't tell which are really on the rack, so no bonus.
  const bingo = rack.size === RACK_SIZE && fromRack === RACK_SIZE;
  return { word, score: scoreCells(cells, bingo), cells, bingo };
}

/** Best-scoring way to play `word`, or null if the query doesn't allow it. */
function bestPlay(word: string, blocks: readonly Block[], rack: Rack): Play | null {
  let best: Play | null = null;
  forEachArrangement(word, blocks, (marks) => {
    const play = fill(word, (i) => marks[i] === 'board', rack);
    if (play && (!best || play.score > best.score)) best = play;
  });
  return best;
}

/** All single board letters that turn a full rack into the 8-letter `word`, best first. */
function boardOptions(word: string, blocks: readonly Block[], rack: Rack): BoardOption[] {
  const best = new Map<string, BoardOption>();
  forEachArrangement(word, blocks, (marks) => {
    for (let at = 0; at < word.length; at++) {
      if (marks[at] === 'rack') continue;
      const play = fill(word, (i) => i === at, rack);
      if (!play) continue;
      const boardLetter = word[at]!;
      const known = best.get(boardLetter);
      if (!known || play.score > known.score) best.set(boardLetter, { ...play, boardLetter });
    }
  });
  return [...best.values()].sort((a, b) => b.score - a.score || (a.boardLetter < b.boardLetter ? -1 : 1));
}

const code = (letter: string) => letter.charCodeAt(0) - 65;

/** Upper bound on the letters available for a word: rack + the most each block could add. */
function supply(rack: readonly RackTile[], blocks: readonly Block[]) {
  const counts = new Array<number>(26).fill(0);
  let extraLetters = 0;
  for (const t of rack) if (t.letter !== '?') counts[code(t.letter)]!++;
  for (const { options } of blocks) {
    const most = new Array<number>(26).fill(0);
    let longest = 0;
    for (const option of options) {
      const own = new Array<number>(26).fill(0);
      const board = option.filter((t) => !t.fromRack);
      for (const t of board) own[code(t.letter)]!++;
      own.forEach((n, i) => (most[i] = Math.max(most[i]!, n)));
      longest = Math.max(longest, board.length);
    }
    most.forEach((n, i) => (counts[i]! += n));
    extraLetters += longest;
  }
  return { counts, letters: rack.length + extraLetters };
}

export const hasBoardLetters = (blocks: readonly Block[]): boolean =>
  blocks.some((b) => b.options.some((o) => o.some((t) => !t.fromRack)));

export function search(words: readonly string[], query: Query): Results {
  const rack = groupRack(query.rack);
  const plays: Play[] = [];
  const extended: ExtendedWord[] = [];
  if (rack.size === 0) return { plays, extended };

  // A block whose options are all empty is an unfilled input, not an impossible filter.
  const blocks = query.blocks
    .map((b) => ({ ...b, options: b.options.filter((o) => o.length > 0) }))
    .filter((b) => b.options.length > 0);

  const min = query.minLength ?? 2;
  const max = query.maxLength ?? Infinity;
  const extend = rack.size === RACK_SIZE && !hasBoardLetters(blocks) && min <= EXTENDED_LENGTH && max >= EXTENDED_LENGTH;
  const { counts, letters } = supply(query.rack, blocks);
  const left = new Array<number>(26);

  for (const word of words) {
    const n = word.length;
    if (n < min || n > max) continue;
    const tryExtended = extend && n === EXTENDED_LENGTH;
    if (n > letters && !tryExtended) continue;

    // Cheap rejection: more missing letters than blanks (plus the one free board letter).
    let spare = rack.blanks + (tryExtended ? 1 : 0);
    for (let i = 0; i < 26; i++) left[i] = counts[i]!;
    for (let i = 0; i < n && spare >= 0; i++) {
      const c = word.charCodeAt(i) - 65;
      if (left[c]! > 0) left[c]!--;
      else spare--;
    }
    if (spare < 0) continue;

    if (tryExtended) {
      const options = boardOptions(word, blocks, rack);
      if (options.length) extended.push({ word, options });
    } else {
      const play = bestPlay(word, blocks, rack);
      if (play) plays.push(play);
    }
  }
  return { plays, extended };
}
