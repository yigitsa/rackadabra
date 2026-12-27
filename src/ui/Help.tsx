import { EXAMPLES, type Example } from '../examples.ts';

export function Help({ onTry }: { onTry: (example: Example) => void }) {
  return (
    <section class="help">
      <h2>How it works</h2>
      <p>Type your letters and every word they make appears, longest first. Rest the pointer on a word for a second, or click it, to see its meaning.</p>
      <ul>
        {EXAMPLES.map((e) => (
          <li key={e.title}>
            <div><h3>{e.title}</h3><p>{e.text}</p></div>
            <button type="button" aria-label={`Try it: ${e.title}`} onClick={() => onTry(e)}>Try it</button>
          </li>
        ))}
      </ul>
      <h3>About the scores</h3>
      <p>Enter exactly 7 letters to get the +50 bonus for using them all, plus 8-letter words that need one more tile from the board. Word multipliers and crossing words aren't counted.</p>
    </section>
  );
}
