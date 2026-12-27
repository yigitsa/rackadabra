import { existsSync, readFileSync } from 'node:fs';

// The word list is licensed and not in the repo, so tests that need it are skipped without it.
const file = new URL('../data/NWL2023.txt', import.meta.url);
export const hasWordList = existsSync(file);
export const source = hasWordList ? readFileSync(file, 'utf8') : '';
export const DICT = source.split('\n').filter(Boolean).map((l) => l.split(' ')[0]!);
