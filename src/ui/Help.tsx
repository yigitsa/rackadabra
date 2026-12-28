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
      <h3>Read from game</h3>
      <p>In the Chrome extension, this button copies the letters on your rack from a playscrabble.com game open in another tab. It only looks when you click it, changes nothing in the game and sends nothing anywhere.</p>
      <p>It's an unofficial feature. The game's terms of service restrict third-party tools and reading data from the game, so using it could put a game account at risk. That's your choice: typing your letters works just as well.</p>
    </section>
  );
}
