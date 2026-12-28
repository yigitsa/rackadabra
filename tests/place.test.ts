import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { placeTip } from '../src/ui/place.ts';

const view = { width: 380, height: 760 };
const word = (top: number, left = 8) => ({ top, bottom: top + 36, left });

describe('placing the definition', () => {
  it('sits just below the word, in pixels', () => {
    expect(placeTip(word(100), { width: 328, height: 70 }, view)).toEqual({ top: '142px', left: '8px', maxHeight: '70px' });
  });
  it('goes just above when there is no room below', () => {
    expect(placeTip(word(700), { width: 328, height: 70 }, view).top).toBe('624px');
  });
  it('moves left to stay inside the window', () => {
    expect(placeTip(word(100, 200), { width: 328, height: 70 }, view).left).toBe('44px');
  });
  it('never leaves the window or covers its word', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 724 }), fc.integer({ min: 0, max: 370 }), fc.integer({ min: 20, max: 700 }), (top, left, height) => {
      const p = placeTip(word(top, left), { width: 328, height }, view);
      const [t, l, h] = [p.top, p.left, p.maxHeight].map(parseFloat) as [number, number, number];
      expect(h === 0 || (t >= 0 && t + h <= view.height && l >= 0 && l + 328 <= view.width)).toBe(true);
      expect(t >= top + 36 || t + h <= top).toBe(true);
    }));
  });
});
