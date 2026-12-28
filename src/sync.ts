// Reads the letters shown on your rack in an open playscrabble.com game.
// Only works when the app runs as the Chrome extension.
import { typeRack } from './form.ts';
import type { RackTile } from './engine/types.ts';

/**
 * Runs inside the game's page, so it must not use anything from outside its own body.
 * Tiles on the rack are #isFixedTile. One placed on the board but not submitted leaves an empty
 * slot behind and shows up as #isTile inside a board <td>; it is still yours, so it counts.
 * Submitted tiles are #isFixedTile inside a <td>, and must be left out. A blank shows no score digit, even once it has a letter.
 */
export function readRack(): string {
  return [...document.querySelectorAll('[id="isFixedTile"], td [id="isTile"]')]
    .filter((el) => el.querySelector('span') && (el.id === 'isTile' || !el.closest('td')))
    .map((el) => {
      const letter = (el.querySelector('span')?.textContent ?? '').trim().toUpperCase();
      return /^[A-Z]$/.test(letter) && /\d/.test(el.textContent ?? '') ? letter : '?';
    })
    .join('');
}

interface Tab { id?: number; active: boolean; lastAccessed?: number }
interface ChromeApi {
  tabs: { query(q: { url: string }): Promise<Tab[]> };
  scripting: { executeScript(o: { target: { tabId: number }; func: () => string }): Promise<{ result?: string }[]> };
}
declare const chrome: ChromeApi;

export const canSync = typeof chrome !== 'undefined' && Boolean(chrome.scripting && chrome.tabs);

export async function syncRack(): Promise<RackTile[]> {
  // Written out in full: the Chrome Web Store's check for unused permissions looks for chrome.scripting.
  const open = await chrome.tabs.query({ url: 'https://playscrabble.com/*' });
  if (!open.length) throw new Error('No playscrabble.com tab is open.');
  open.sort((a, b) => Number(b.active) - Number(a.active) || (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
  for (const tab of open) {
    if (tab.id === undefined) continue;
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readRack }).catch(() => []);
    if (res?.result) return typeRack([], 0, res.result).tiles;
  }
  throw new Error('No rack found. Is a game open on the board view?');
}
