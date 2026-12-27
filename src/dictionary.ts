async function load(name: 'words' | 'defs'): Promise<string[]> {
  const res = await fetch(`./${name}.txt`);
  if (!res.ok) throw new Error(`Could not load ${name}.txt (${res.status})`);
  return (await res.text()).split('\n');
}

let words: Promise<string[]> | undefined;
let defs: Promise<Map<string, string>> | undefined;

export const loadWords = () => (words ??= load('words'));

export const loadDefinitions = () =>
  (defs ??= Promise.all([loadWords(), load('defs')]).then(([w, d]) => new Map(w.map((word, i) => [word, d[i] ?? '']))));
