import { useRef, useState } from 'preact/hooks';

export interface TileView {
  letter: string;
  kind: 'rack' | 'blank' | 'board' | 'or';
  /** Small value or premium mark in the corner. */
  corner?: string;
  premium?: 2 | 3;
  /** What a click does, e.g. "Mark as double letter". Omit for tiles that can't be clicked. */
  action?: string;
}

interface Props<T> {
  label: string;
  placeholder?: string;
  tiles: readonly T[];
  view: (tile: T) => TileView;
  onType: (tiles: readonly T[], caret: number, text: string) => { tiles: T[]; caret: number };
  onChange: (tiles: T[]) => void;
  onTileClick: (index: number) => void;
  autoFocus?: boolean;
  big?: boolean;
}

export function TileInput<T>(props: Props<T>) {
  const { label, placeholder, tiles, view, onType, onChange, onTileClick, autoFocus, big } = props;
  const input = useRef<HTMLInputElement>(null);
  const [caretState, setCaret] = useState(tiles.length);
  const caret = Math.min(caretState, tiles.length);

  const remove = (index: number, caretAfter: number) => {
    if (index < 0 || index >= tiles.length) return;
    onChange(tiles.filter((_, i) => i !== index));
    setCaret(caretAfter);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Backspace' && (e.ctrlKey || e.metaKey || e.altKey)) {
      e.preventDefault();
      onChange(tiles.slice(caret));
      setCaret(0);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const moves: Record<string, () => void> = {
      Backspace: () => remove(caret - 1, caret - 1),
      Delete: () => remove(caret, caret),
      ArrowLeft: () => setCaret(Math.max(0, caret - 1)),
      ArrowRight: () => setCaret(Math.min(tiles.length, caret + 1)),
      Home: () => setCaret(0),
      End: () => setCaret(tiles.length),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    move();
  };

  const onInput = (e: Event) => {
    const el = e.currentTarget as HTMLInputElement;
    const next = onType(tiles, caret, el.value);
    el.value = '';
    onChange(next.tiles);
    setCaret(next.caret);
  };

  return (
    <div
      class={`tile-input${big ? ' big' : ''}`}
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        setCaret(tiles.length);
        input.current?.focus();
      }}
    >
      {tiles.map((tile, i) => {
        const v = view(tile);
        const cls = `tile ${v.kind}${v.premium ? ` p${v.premium}` : ''}`;
        const body = <>{v.kind === 'or' ? 'or' : v.letter}{v.corner && <small>{v.corner}</small>}</>;
        // The input keeps its place in the DOM (and so its focus); `order` moves it visually.
        const style = { order: i * 2 + 1 };
        return v.action ? (
          <button type="button" key={i} class={cls} style={style} title={v.action} aria-label={`${v.letter}: ${v.action}`}
            onClick={() => { onTileClick(i); input.current?.focus(); }}>{body}</button>
        ) : (
          <span key={i} class={cls} style={style}>{body}</span>
        );
      })}
      <input
        key="input" ref={input} aria-label={label} style={{ order: caret * 2 }} class={tiles.length ? 'caret' : ''}
        placeholder={tiles.length ? '' : placeholder} autoFocus={autoFocus}
        autocomplete="off" autocapitalize="characters" spellcheck={false}
        onKeyDown={onKeyDown} onInput={onInput}
      />
      {tiles.length > 0 && (
        <button type="button" class="clear" aria-label={`Clear ${label}`} title="Clear"
          onClick={() => { onChange([]); setCaret(0); input.current?.focus(); }}>×</button>
      )}
    </div>
  );
}
