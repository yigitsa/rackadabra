// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';
import { readRack } from '../src/sync.ts';

// The markup of a playscrabble.com game, with class names and styles removed.
const tile = (l: string, score: string) => `<div><div type="board"><span>${l}</span><div>${score}</div></div></div>`;
const inRack = (l: string, score: string) => `<div><div id="isFixedTile" draggable="true">${tile(l, score)}</div></div>`;
const emptySlot = '<div style="opacity: 0;"><div id="isTile"><div style="width: 57px"></div></div></div>';
const placed = (l: string, score: string) => `<td id="7-8"><div id="isTile">${tile(l, score)}</div></td>`;
const submitted = `<td id="4-7"><div id="isFixedTile">${tile('T', '1')}</div></td>`;
const page = (rack: string, cells = '') => {
  document.body.innerHTML = `<table><tbody><tr>${submitted}${cells}</tr></tbody></table><div>${rack}</div>`;
};
beforeEach(() => (document.body.innerHTML = ''));

it('reads the rack in order and ignores submitted tiles', () => {
  page(inRack('E', '1') + inRack('Q', '10'));
  expect(readRack()).toBe('EQ');
});
it('reads a blank, which has neither letter nor score', () => {
  page(inRack('E', '1') + inRack(' ', ''));
  expect(readRack()).toBe('E?');
});
it('still counts tiles placed on the board but not submitted', () => {
  page(inRack('E', '1') + emptySlot, placed('M', '3'));
  expect([...readRack()].sort().join('')).toBe('EM');
});
it('reads a placed blank as a blank, not as the chosen letter', () => {
  page(emptySlot, placed('Q', ''));
  expect(readRack()).toBe('?');
});
it('returns nothing without a game', () => {
  expect(readRack()).toBe('');
});
