import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useState } from 'preact/hooks';
import { loadDefinitions, loadWords } from '../dictionary.ts';
import { letterValue } from '../engine/score.ts';
import { search } from '../engine/search.ts';
import type { SortBy } from '../engine/sort.ts';
import type { FilterTile, RackTile } from '../engine/types.ts';
import {
  type ContainsRow, type Form, MAX_WORD, OR, clearFilters, cyclePremium, emptyForm, filterLetters, hasFilters, newRow,
  placePreview, toQuery, tidyFilter, toSimple, toggleSource, typeFilter, typeRack,
} from '../form.ts';
import { APP_NAME, AUTHOR, ISSUES, PRIVACY, REPO, WORD_LIST } from '../links.ts';
import { canSync, syncRack } from '../sync.ts';
import { DefinitionArea } from './Definition.tsx';
import { Help } from './Help.tsx';
import { Results } from './Results.tsx';
import { TileInput, type TileView } from './TileInput.tsx';

type Theme = 'auto' | 'light' | 'dark';

const LENGTHS = Array.from({ length: MAX_WORD - 1 }, (_, i) => i + 2);

function useSaved<T extends string | boolean>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try { return (JSON.parse(localStorage.getItem(`wf:${key}`) ?? 'null') as T | null) ?? initial; } catch { return initial; }
  });
  const save = (v: T) => {
    set(v);
    try { localStorage.setItem(`wf:${key}`, JSON.stringify(v)); } catch { /* storage blocked: just don't remember */ }
  };
  return [value, save] as const;
}

const rackView = (t: RackTile): TileView => t.letter === '?'
  ? { letter: '?', kind: 'blank', corner: '0' }
  : {
      letter: t.letter, kind: 'rack',
      corner: t.multiplier === 1 ? String(letterValue(t.letter)) : t.multiplier === 2 ? 'DL' : 'TL',
      premium: t.multiplier === 1 ? undefined : t.multiplier,
      action: ['', 'mark as double letter', 'mark as triple letter', 'remove the mark'][t.multiplier],
    };

const filterView = (t: FilterTile): TileView => t.letter === OR
  ? { letter: OR, kind: 'or' }
  : { letter: t.letter, kind: t.fromRack ? 'rack' : 'board', action: t.fromRack ? 'from my letters, click for on the board' : 'on the board, click for from my letters' };

function FilterInput(p: { label: string; tiles: FilterTile[]; onChange: (t: FilterTile[]) => void; placeholder?: string }) {
  return (
    <TileInput label={p.label} placeholder={p.placeholder} tiles={p.tiles} view={filterView} onType={typeFilter}
      onChange={(t) => p.onChange(tidyFilter(t))} onTileClick={(i) => p.onChange(toggleSource(p.tiles, i))} />
  );
}

const MiniTiles = ({ letters, kind }: { letters: string[]; kind: 'board' | 'rack' }) => (
  <>{letters.map((l, i) => <i key={i} class={`tile ${kind} mini`}>{l}</i>)}</>
);

const Out = ({ href, children }: { href: string; children: ComponentChildren }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

function LengthSelect(p: { label: string; value?: number; any: string; onChange: (n?: number) => void }) {
  return (
    <select aria-label={p.label} value={p.value ?? ''} onChange={(e) => p.onChange(Number(e.currentTarget.value) || undefined)}>
      <option value="">{p.any}</option>
      {LENGTHS.map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );
}

function PlacePicker({ row, onChange }: { row: ContainsRow; onChange: (r: ContainsRow) => void }) {
  return (
    <div class="place">
      <select aria-label="Position" value={row.from} onChange={(e) => onChange({ ...row, from: e.currentTarget.value as ContainsRow['from'] })}>
        <option value="any">anywhere</option>
        <option value="start">from the start</option>
        <option value="end">from the end</option>
      </select>
      {row.from !== 'any' && (
        <input type="number" min={1} max={MAX_WORD} value={row.index} aria-label={row.from === 'start' ? 'First letter is number' : 'Last letter is number, counted from the end'}
          onInput={(e) => onChange({ ...row, index: Math.min(MAX_WORD, Math.max(1, Math.trunc(Number(e.currentTarget.value)) || 1)) })} />
      )}
      {row.from !== 'any' && <code>{placePreview(row)}</code>}
    </div>
  );
}

export function App() {
  const [words, setWords] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Form>(emptyForm);
  const [advanced, setAdvanced] = useSaved<boolean>('advanced', false);
  const [sortBy, setSortBy] = useSaved<SortBy>('sort', 'score');
  const [group, setGroup] = useSaved<boolean>('group', true);
  const [syncNote, setSyncNote] = useState('');
  const [theme, setTheme] = useSaved<Theme>('theme', 'auto');
  const [help, setHelp] = useState(false);

  // Every colour in style.css is a light-dark() pair, so this one property switches them all.
  useLayoutEffect(() => { document.documentElement.style.colorScheme = theme === 'auto' ? '' : theme; }, [theme]);

  useEffect(() => {
    loadWords().then((w) => { setWords(w); loadDefinitions().catch(() => {}); }, (e: Error) => setError(e.message));
  }, []);

  const found = useMemo(() => (words ? search(words, toQuery(form)) : null), [words, form]);
  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));
  const setRow = (row: ContainsRow) => setForm((f) => ({ ...f, contains: f.contains.map((r) => (r.id === row.id ? row : r)) }));
  const total = found ? found.plays.length + found.extended.length : 0;
  const inFilters = filterLetters(form);
  const hasFilterLetters = inFilters.board.length + inFilters.rack.length > 0;

  const sync = async () => {
    try {
      const rack = await syncRack();
      setForm({ ...emptyForm(), rack });
      setSyncNote('');
    } catch (e) {
      setSyncNote((e as Error).message);
    }
  };

  return (
    <main>
      <header>
        <h1>{APP_NAME}</h1>
        <button type="button" class="link" aria-expanded={help} onClick={() => setHelp(!help)}>{help ? 'Close help' : 'Help'}</button>
      </header>
      {help && <Help onTry={(e) => { setForm(e.form); setAdvanced(e.advanced); setHelp(false); }} />}
      <form onSubmit={(e) => e.preventDefault()}>
        <div class="rack-row">
          <TileInput label="Your letters" placeholder="Your letters, ? for a blank" big autoFocus tiles={form.rack} view={rackView} onType={typeRack}
            onChange={(rack) => patch({ rack })} onTileClick={(i) => patch({ rack: cyclePremium(form.rack, i) })} />
          {canSync && <button type="button" class="primary" title="Copies the letters on your rack from an open playscrabble.com tab" onClick={() => void sync()}>Read from game</button>}
        </div>
        {syncNote && <p class="error" role="alert">{syncNote}</p>}
        {form.rack.length > 0 && <p class="note">Click a letter to mark it as landing on a DL or TL square.</p>}

        <div class="filters">
          <div class="field"><span>Starts</span><FilterInput label="Starts" tiles={form.starts} onChange={(starts) => patch({ starts })} /></div>
          {!advanced && form.contains[0] && (
            <div class="field"><span>Contains</span><FilterInput label="Contains" tiles={form.contains[0].tiles} onChange={(tiles) => setRow({ ...form.contains[0]!, tiles })} /></div>
          )}
          <div class="field"><span>Ends</span><FilterInput label="Ends" tiles={form.ends} onChange={(ends) => patch({ ends })} /></div>
          <div class="field length"><span>Length</span>
            {advanced ? (
              <div class="range">
                <LengthSelect label="Shortest" any="Min" value={form.minLength} onChange={(minLength) => patch({ minLength })} />
                <span>to</span>
                <LengthSelect label="Longest" any="Max" value={form.maxLength} onChange={(maxLength) => patch({ maxLength })} />
              </div>
            ) : <LengthSelect label="Length" any="Any" value={form.minLength} onChange={(n) => patch({ minLength: n, maxLength: n })} />}
          </div>
        </div>

        {advanced && (
          <div class="contains">
            <span class="head">Contains all of</span>
            {form.contains.map((row, i) => (
              <div key={row.id} class="contains-row">
                <FilterInput label={`Contains ${i + 1}`} placeholder="AT, or AT/ET/OT for either" tiles={row.tiles} onChange={(tiles) => setRow({ ...row, tiles })} />
                <PlacePicker row={row} onChange={setRow} />
                {form.contains.length > 1 && (
                  <button type="button" class="clear" aria-label={`Remove contains ${i + 1}`} title="Remove"
                    onClick={() => patch({ contains: form.contains.filter((r) => r.id !== row.id) })}>−</button>
                )}
              </div>
            ))}
            <button type="button" class="link" onClick={() => patch({ contains: [...form.contains, newRow(Math.max(...form.contains.map((r) => r.id)) + 1)] })}>+ Add another</button>
          </div>
        )}

        {inFilters.board.length > 0 && (
          <p class="note"><MiniTiles letters={inFilters.board} kind="board" /> on the board, added to your letters. Click a green tile above to use your own instead.</p>
        )}
        {inFilters.rack.length > 0 && (
          <p class="note"><MiniTiles letters={inFilters.rack} kind="rack" /> from your letters. Click the tile above if it's on the board instead.</p>
        )}

        <div class="actions">
          <button type="button" aria-pressed={advanced} onClick={() => { if (advanced) setForm(toSimple); setAdvanced(!advanced); }}>Advanced</button>
          <button type="button" disabled={!hasFilters(form)} onClick={() => setForm(clearFilters)}>Clear filters</button>
          <span class="spacer" />
          <label>Sort <select value={sortBy} onChange={(e) => setSortBy(e.currentTarget.value as SortBy)}>
            <option value="score">by score</option><option value="alpha">A to Z</option>
          </select></label>
          <label class="check"><input type="checkbox" checked={group} onChange={(e) => setGroup(e.currentTarget.checked)} /> Group by length</label>
        </div>
      </form>

      {error ? <p class="error" role="alert">{error}</p>
        : !found ? <p class="note">Loading the word list…</p>
        : form.rack.length === 0 ? <p class="note">{hasFilterLetters ? 'Add your letters to search with these filters.' : 'Type your letters to see every word they make.'}</p>
        : total === 0 ? <p class="note">No words match. Try clearing a filter.</p>
        : <DefinitionArea><Results found={found} sortBy={sortBy} group={group} /></DefinitionArea>}

      <footer>
        <p>
          <Out href={REPO}>Source code</Out><Out href={ISSUES}>Report a problem</Out><Out href={PRIVACY}>Privacy</Out>
          <span>Made by <Out href={AUTHOR.url}>{AUTHOR.name}</Out></span>
          <label class="theme">Theme <select value={theme} onChange={(e) => setTheme(e.currentTarget.value as Theme)}>
            <option value="auto">Auto</option><option value="light">Light</option><option value="dark">Dark</option>
          </select></label>
        </p>
        <p>Words and definitions: <Out href={WORD_LIST.url}>{WORD_LIST.name}</Out>, © NASPA. SCRABBLE® is a trademark of Hasbro, Inc. in the USA and Canada, and of Mattel elsewhere. {APP_NAME} is not affiliated with or endorsed by Hasbro, Mattel, NASPA or any game publisher.</p>
      </footer>
    </main>
  );
}
