import { useEffect, useMemo, useState } from 'preact/hooks';
import { arrange, arrangeExtended, type SortBy } from '../engine/sort.ts';
import type { Cell, ExtendedWord, Play, Results as Found } from '../engine/types.ts';

const PAGE = 150;
const EXTENDED_PAGE = 18;

function Word({ cells }: { cells: Cell[] }) {
  return <span class="word">{cells.map((c, i) => (c.source === 'rack' ? c.letter : <b key={i} class={c.source}>{c.letter}</b>))}</span>;
}

const describe = (p: Play) => {
  const list = (s: Cell['source']) => p.cells.filter((c) => c.source === s).map((c) => c.letter).join(', ');
  return [`${p.word}, ${p.score} points`, list('blank') && `blank as ${list('blank')}`, list('board') && `on the board: ${list('board')}`]
    .filter(Boolean).join('; ');
};

function More({ total, shown, onMore }: { total: number; shown: number; onMore: () => void }) {
  return total > shown ? <button type="button" class="link" onClick={onMore}>Show all {total.toLocaleString('en-US')}</button> : null;
}

function PlayGroup({ title, plays }: { title: string; plays: Play[] }) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [plays]);
  const list = all ? plays : plays.slice(0, PAGE);
  return (
    <section>
      <h2>{title} <span>{plays.length.toLocaleString('en-US')}</span></h2>
      <div class="plays">
        {list.map((p) => (
          <button type="button" key={p.word} class={`play${p.bingo ? ' bingo' : ''}`} data-word={p.word} aria-label={describe(p)}>
            <Word cells={p.cells} /><span class="score">{p.score}</span>
          </button>
        ))}
      </div>
      <More total={plays.length} shown={list.length} onMore={() => setAll(true)} />
    </section>
  );
}

function ExtendedGroup({ words }: { words: ExtendedWord[] }) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [words]);
  const list = all ? words : words.slice(0, EXTENDED_PAGE);
  return (
    <section class="extended">
      <h2>8 letters with one board tile <span>{words.length.toLocaleString('en-US')}</span></h2>
      <p class="note">Uses all 7 of your letters, +50 included. The green letter must already be on the board.</p>
      <div class="ext-words">
        {list.map((w) => (
          <div key={w.word} class="ext-word">
            {w.options.map((o) => (
              <button type="button" key={o.boardLetter} class="play" data-word={w.word} aria-label={describe(o)}>
                <span class="need">{o.boardLetter}</span><Word cells={o.cells} /><span class="score">{o.score}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <More total={words.length} shown={list.length} onMore={() => setAll(true)} />
    </section>
  );
}

export function Results({ found, sortBy, group }: { found: Found; sortBy: SortBy; group: boolean }) {
  const groups = useMemo(() => arrange(found.plays, sortBy, group), [found, sortBy, group]);
  const extended = useMemo(() => arrangeExtended(found.extended, sortBy), [found, sortBy]);
  return (
    <>
      {extended.length > 0 && <ExtendedGroup words={extended} />}
      {groups.map((g) => (
        <PlayGroup key={g.length ?? 'all'} title={g.length ? `${g.length} letters` : 'All lengths'} plays={g.plays} />
      ))}
    </>
  );
}
