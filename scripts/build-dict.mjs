// Turns data/NWL2023.txt ("WORD definition [pos INFLECTIONS]") into two files with matching
// line numbers: public/words.txt and public/defs.txt (readable definitions, may be empty).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);

export function parseSource(text) {
  const raw = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const i = line.indexOf(' ');
    const word = i < 0 ? line : line.slice(0, i);
    if (!/^[A-Z]{2,15}$/.test(word)) throw new Error(`Unexpected word: ${JSON.stringify(line)}`);
    if (raw.has(word)) throw new Error(`Duplicate word: ${word}`);
    raw.set(word, i < 0 ? '' : line.slice(i + 1).trim());
  }
  return raw;
}

const POS = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', interj: 'interjection', prep: 'preposition', conj: 'conjunction', pron: 'pronoun', article: 'article' };

/** `a {pizza=n} [n ZAS]` -> `a pizza`. */
const inline = (s) => s.replace(/[{<]([^=}>]+)=[^}>]+[}>]/g, '$1');

/** Splits "a [n AS] / b [v BS] : C [n]" into senses, dropping derived-form listings. */
function senses(def) {
  return def.split(' / ').map((s) => {
    const m = s.match(/^(.*?)\s*\[(\w+)[^\]]*\]/);
    return m ? { text: m[1].trim(), pos: m[2] } : { text: s.trim(), pos: '' };
  });
}

/** Readable texts of a word's senses; `pos` limits them to one part of speech. */
const textsOf = (raw, word, pos) =>
  senses(raw.get(word) ?? '')
    .filter((s) => !pos || s.pos === pos)
    .map((s) => inline(s.text.replace(/^<\s+([A-Z]+),?\s*/, '$1: ')))
    .filter(Boolean);

export function resolve(raw, word) {
  const out = [];
  for (const { text, pos } of senses(raw.get(word) ?? '')) {
    const label = POS[pos] ? `(${POS[pos]}) ` : '';
    const inflected = text.match(/^<([^=>]+)=([^>]+)>$/); // <annual=n>: a form of ANNUAL
    const irregular = text.match(/^<\s+([A-Z]+),?\s*(.*)$/); // < GO, to move along
    const synonym = text.match(/^(?:to |an? |the )?\{([^=}]+)=([^}]+)\}$/); // to {aby=v}
    let body;
    if (inflected) {
      const base = inflected[1].toUpperCase();
      const texts = textsOf(raw, base, inflected[2]);
      body = texts.length ? `${base}: ${texts.join('; ')}` : `form of ${base}`;
    } else if (irregular) {
      body = irregular[2] ? `${irregular[1]}: ${inline(irregular[2])}` : `form of ${irregular[1]}`;
    } else {
      body = inline(text);
      const base = synonym?.[1].toUpperCase();
      const texts = base ? textsOf(raw, base, synonym[2]) : [];
      if (texts.length) body += ` (${base}: ${texts.join('; ')})`;
    }
    if (body) out.push(label + body);
  }
  return out.join(' / ').replaceAll('{mdash}', '\u2014');
}

export function build(text) {
  const raw = parseSource(text);
  const words = [...raw.keys()].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  return { words, defs: words.map((w) => resolve(raw, w)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(new URL('data/NWL2023.txt', root))) {
    console.error('data/NWL2023.txt is missing. See data/README.md.');
    process.exit(1);
  }
  const { words, defs } = build(readFileSync(new URL('data/NWL2023.txt', root), 'utf8'));
  mkdirSync(new URL('public/', root), { recursive: true }); // only generated files, so not in git
  writeFileSync(new URL('public/words.txt', root), words.join('\n'));
  writeFileSync(new URL('public/defs.txt', root), defs.join('\n'));
  console.log(`${words.length} words, ${defs.filter((d) => !d).length} without a definition`);
}
