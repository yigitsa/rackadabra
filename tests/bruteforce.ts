// Deliberately naive solver sharing no code with the engine: tries every block layout and
// every assignment of individual rack tiles to squares, and keeps the best total.
import type { Block, Query } from '../src/engine/types.ts';

const POINTS: [string, number][] = [['AEIOULNSTR', 1], ['DG', 2], ['BCMP', 3], ['FHVWY', 4], ['K', 5], ['JX', 8], ['QZ', 10]];
const points = (l: string) => POINTS.find(([s]) => s.includes(l))![1];

interface Laid { at: number; len: number; free: boolean; board: number[]; rack: number[] }

function layouts(word: string, blocks: Block[]): Laid[][] {
  let all: Laid[][] = [[]];
  for (const b of blocks) {
    const choices: Laid[] = [];
    for (const o of b.options) {
      const text = o.map((t) => t.letter).join('');
      for (let at = 0; at < word.length; at++) {
        if (word.substring(at, at + text.length) !== text) continue;
        if (b.place.kind === 'start' && at + 1 !== b.place.index) continue;
        if (b.place.kind === 'end' && word.length - (at + text.length) + 1 !== b.place.index) continue;
        choices.push({
          at, len: text.length, free: b.place.kind === 'any',
          board: o.flatMap((t, i) => (t.fromRack ? [] : [at + i])),
          rack: o.flatMap((t, i) => (t.fromRack ? [at + i] : [])),
        });
      }
    }
    all = all.flatMap((prev) => choices.map((c) => [...prev, c]));
  }
  return all.filter((ls) => {
    const board = new Set(ls.flatMap((l) => l.board));
    if (ls.some((l) => l.rack.some((i) => board.has(i)))) return false;
    return !ls.some((a, i) => ls.some((b, j) => i < j && a.free && b.free && a.at === b.at && a.len === b.len));
  });
}

function bestFill(word: string, board: Set<number>, q: Query): number {
  const used = q.rack.map(() => false);
  let best = -1;
  const go = (i: number, sum: number, n: number): void => {
    if (i === word.length) {
      if (n > 0) best = Math.max(best, sum + (q.rack.length === 7 && n === 7 ? 50 : 0));
      return;
    }
    if (board.has(i)) return go(i + 1, sum + points(word[i]!), n);
    q.rack.forEach((t, k) => {
      if (used[k] || (t.letter !== '?' && t.letter !== word[i])) return;
      used[k] = true;
      go(i + 1, sum + (t.letter === '?' ? 0 : points(word[i]!) * t.multiplier), n + 1);
      used[k] = false;
    });
  };
  go(0, 0, 0);
  return best;
}

export function brute(words: string[], q: Query) {
  const plays: Record<string, number> = {};
  const extended: Record<string, Record<string, number>> = {};
  const boardFilter = q.blocks.some((b) => b.options.some((o) => o.some((t) => !t.fromRack)));
  for (const w of words) {
    if (w.length < (q.minLength ?? 2) || w.length > (q.maxLength ?? 99)) continue;
    const ls = layouts(w, q.blocks);
    let best = -1;
    for (const l of ls) best = Math.max(best, bestFill(w, new Set(l.flatMap((x) => x.board)), q));
    if (best >= 0) plays[w] = best;
    if (q.rack.length !== 7 || boardFilter || w.length !== 8) continue;
    for (const l of ls) for (let i = 0; i < 8; i++) {
      if (l.some((x) => x.rack.includes(i))) continue;
      const s = bestFill(w, new Set([i]), q);
      if (s >= 0) (extended[w] ??= {})[w[i]!] = Math.max(extended[w]![w[i]!] ?? -1, s);
    }
  }
  return { plays, extended };
}
