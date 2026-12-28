import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { loadDefinitions } from '../dictionary.ts';
import { placeTip } from './place.ts';

const HOVER_DELAY = 1000;

interface Shown { word: string; text: string; el: HTMLElement }

/** Shows the definition of any [data-word] inside it: after a 1 s hover, or at once on click. */
export function DefinitionArea({ children }: { children: ComponentChildren }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const current = useRef<Element | null>(null);
  const tip = useRef<HTMLDivElement>(null);

  const close = () => {
    clearTimeout(timer.current);
    current.current = null;
    setShown(null);
  };

  const open = async (el: HTMLElement) => {
    clearTimeout(timer.current);
    current.current = el;
    const word = el.dataset.word!;
    const text = await loadDefinitions().then((d) => d.get(word) || 'No definition in the word list.', () => 'Definitions could not be loaded.');
    if (current.current !== el || !el.isConnected) return; // moved on while loading
    setShown({ word, text, el });
  };

  // Runs before the browser paints, so the tooltip never shows in the wrong place.
  useLayoutEffect(() => {
    const box = tip.current;
    if (!box || !shown) return;
    box.style.maxHeight = '';
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    Object.assign(box.style, placeTip(shown.el.getBoundingClientRect(), box.getBoundingClientRect(), { width, height }));
  }, [shown]);

  const target = (e: Event) => (e.target as Element).closest<HTMLElement>('[data-word]');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', onKey);
    addEventListener('scroll', close, true);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('scroll', close, true);
    };
  }, []);

  return (
    <div
      onPointerOver={(e) => {
        const el = target(e);
        if (el === current.current || e.pointerType === 'touch') return;
        close();
        if (!el) return;
        current.current = el;
        timer.current = window.setTimeout(() => void open(el), HOVER_DELAY);
      }}
      onPointerLeave={close}
      onClick={(e) => { const el = target(e); if (el) void open(el); else close(); }}
    >
      {children}
      {shown && (
        <div class="definition" role="status" ref={tip}>
          <strong>{shown.word}</strong>
          {shown.text.split(' / ').map((s) => <p key={s}>{s}</p>)}
        </div>
      )}
    </div>
  );
}
