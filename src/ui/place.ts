export interface Box { top: number; bottom: number; left: number }
export interface Size { width: number; height: number }

const GAP = 6;
const EDGE = 8;

/** Where a tooltip goes next to a word: below it if it fits, else above, always inside the window. CSS lengths need their unit. */
export function placeTip(word: Box, tip: Size, view: Size): { top: string; left: string; maxHeight: string } {
  const below = view.height - EDGE - (word.bottom + GAP);
  const above = word.top - GAP - EDGE;
  const under = tip.height <= below || below >= above;
  const height = Math.max(0, Math.min(tip.height, under ? below : above));
  return {
    top: `${under ? word.bottom + GAP : word.top - GAP - height}px`,
    left: `${Math.max(EDGE, Math.min(word.left, view.width - EDGE - tip.width))}px`,
    maxHeight: `${height}px`,
  };
}
