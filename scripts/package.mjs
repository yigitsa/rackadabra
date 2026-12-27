// Combines the built app with the extension files in release/rackadabra: load it unpacked in Chrome,
// or zip its contents for the Chrome Web Store.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const out = at('release/rackadabra');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(at('dist'), out, { recursive: true });
cpSync(at('extension'), out, { recursive: true });
console.log('release/rackadabra is ready');
