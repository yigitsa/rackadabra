/** One letter of a filter. `fromRack` false (the default) means it is already on the board. */
export interface FilterTile {
  letter: string;
  fromRack: boolean;
}

/** Where a filter block must sit. Indexes are 1-based; `end` counts back from the last letter. */
export type Place =
  | { kind: 'any' }
  | { kind: 'start'; index: number } // first letter of the block is the index-th letter
  | { kind: 'end'; index: number }; // last letter of the block is the index-th from the end

/** A block matches when ANY of its options matches. All blocks of a query must match. */
export interface Block {
  options: FilterTile[][];
  place: Place;
}

export type Multiplier = 1 | 2 | 3;

export interface RackTile {
  /** 'A'-'Z', or '?' for a blank. */
  letter: string;
  /** Assumed letter premium under this tile when it is used (1 = none, 2 = DL, 3 = TL). */
  multiplier: Multiplier;
}

export interface Query {
  rack: RackTile[];
  blocks: Block[];
  minLength?: number;
  maxLength?: number;
}

export type Source = 'rack' | 'blank' | 'board';

export interface Cell {
  letter: string;
  source: Source;
  multiplier: Multiplier;
}

export interface Play {
  word: string;
  score: number;
  cells: Cell[];
  bingo: boolean;
}

/** An 8-letter word that uses all 7 rack tiles plus one letter already on the board. */
export interface BoardOption extends Play {
  boardLetter: string;
}

export interface ExtendedWord {
  word: string;
  /** One entry per usable board letter, best score first. */
  options: BoardOption[];
}

export interface Results {
  plays: Play[];
  extended: ExtendedWord[];
}
