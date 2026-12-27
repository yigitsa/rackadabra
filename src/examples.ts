import { type ContainsRow, type Form, emptyForm, newRow, toggleSource, typeFilter, typeRack } from './form.ts';

export interface Example {
  title: string;
  text: string;
  advanced: boolean;
  form: Form;
}

const rack = (t: string) => typeRack([], 0, t).tiles;
const field = (t: string) => typeFilter([], 0, t).tiles;
const mine = (t: string) => field(t).map((_, i, all) => toggleSource(all, i)[i]!);
const row = (id: number, t: string, place: Partial<ContainsRow> = {}): ContainsRow => ({ ...newRow(id), tiles: field(t), ...place });
const form = (p: Partial<Form>): Form => ({ ...emptyForm(), ...p });

export const EXAMPLES: Example[] = [
  {
    title: 'Use a blank', advanced: false, form: form({ rack: rack('RETAIN?') }),
    text: 'Type ? for a blank, up to two. It scores 0, and results show which letter it stands for.',
  },
  {
    title: 'Build on letters already on the board', advanced: false, form: form({ rack: rack('ANULLT'), contains: [row(1, 'AN')] }),
    text: 'Filter letters are green: they are on the board and added to yours. That is how ANULLT finds ANNUAL.',
  },
  {
    title: 'Use only your own letters', advanced: false, form: form({ rack: rack('ANULLT'), contains: [{ ...newRow(1), tiles: mine('AN') }] }),
    text: 'Click a green tile to turn it tan. It must then come from your letters.',
  },
  {
    title: 'Either, or', advanced: true, form: form({ rack: rack('SCRUBLE'), contains: [row(1, 'AT/ET/OT')] }),
    text: 'Type / between alternatives, such as AT/ET/OT. Add more Contains boxes for parts that must all be there.',
  },
  {
    title: 'A letter in an exact spot', advanced: true, form: form({ rack: rack('TRANSFE'), contains: [row(1, 'Q', { from: 'end', index: 2 })] }),
    text: 'In Advanced, count from the start or the end. Here Q is second to last.',
  },
  {
    title: 'Aim for a DL or TL square', advanced: false,
    form: form({ rack: rack('ZEALOTS').map((t, i) => (i === 0 ? { ...t, multiplier: 3 } : t)) }),
    text: 'Click one of your letters once for double, twice for triple. Scores then assume it lands there.',
  },
];
