import type { ExtendedWord, Play } from './types.ts';

export type SortBy = 'score' | 'alpha';

export interface Group {
  /** Word length, or null when results aren't grouped. */
  length: number | null;
  plays: Play[];
}

const alpha = (a: { word: string }, b: { word: string }) => (a.word < b.word ? -1 : a.word > b.word ? 1 : 0);
const byScore = (a: Play, b: Play) => b.score - a.score || b.word.length - a.word.length || alpha(a, b);

/** Longest words first when grouped; inside a group (or overall) by score or alphabetically. */
export function arrange(plays: readonly Play[], sortBy: SortBy, groupByLength: boolean): Group[] {
  const sorted = [...plays].sort(sortBy === 'score' ? byScore : alpha);
  if (!groupByLength) return sorted.length ? [{ length: null, plays: sorted }] : [];
  const groups = new Map<number, Play[]>();
  for (const p of sorted) {
    const g = groups.get(p.word.length);
    if (g) g.push(p);
    else groups.set(p.word.length, [p]);
  }
  return [...groups].sort(([a], [b]) => b - a).map(([length, list]) => ({ length, plays: list }));
}

export const arrangeExtended = (words: readonly ExtendedWord[], sortBy: SortBy): ExtendedWord[] =>
  [...words].sort((a, b) =>
    sortBy === 'score' ? b.options[0]!.score - a.options[0]!.score || alpha(a, b) : alpha(a, b),
  );
