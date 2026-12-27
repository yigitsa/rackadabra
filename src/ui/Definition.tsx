import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { loadDefinitions } from '../dictionary.ts';

const HOVER_DELAY = 1000;

interface Shown { word: string; text: string; top: number; left: number; above: boolean }

/** Shows the definition of any [data-word] inside it: after a 1 s hover, or at once on click. */
export function DefinitionArea({ children }: { children: ComponentChildren }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const current = useRef<Element | null>(null);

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
    const r = el.getBoundingClientRect();
    const above = r.bottom + 170 > innerHeight && r.top > 170;
    setShown({ word, text, above, top: above ? r.top - 6 : r.bottom + 6, left: Math.max(8, Math.min(r.left, innerWidth - 336)) });
  };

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
        <div class="definition" role="status" style={{ top: shown.top, left: shown.left, transform: shown.above ? 'translateY(-100%)' : undefined }}>
          <strong>{shown.word}</strong>
          {shown.text.split(' / ').map((s) => <p key={s}>{s}</p>)}
        </div>
      )}
    </div>
  );
}
