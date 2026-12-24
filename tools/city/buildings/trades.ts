import type { Family, Source } from './style.ts';
import { hash } from './style.ts';

// Shops and sheds that a town knows by their shape: a row of coloured doors, a tunnel with brushes, three open bays and a heap of tyres.

export type Trade = 'storage' | 'wash' | 'garage' | 'bar' | 'diner' | 'office' | null;

export function tradeOf(b: Source, family: Family): Trade {
  const name = b.name ?? '';
  if (b.use === 'car_wash' || /\bWash\b/.test(name)) return 'wash';
  if (/Stor(Stuff|age)|Self.?Stor|Mini.?Stor/i.test(name) && family === 'warehouse') return 'storage';
  if (family !== 'shed' && (/Tire|Tyre|Brake|Lube|Auto(motive|s)?\b|Tint|Mechanic|Muffler|Firestone|Body Shop|Grease Monkey/i.test(name) || (b.use === 'garage' && family === 'warehouse'))) return 'garage';
  if (b.use === 'bar' || /\b(Bar|Pub|Icehouse|Brew(ery)?|Saloon|Beer|Biergarten)\b/i.test(name)) return 'bar';
  if (b.use === 'restaurant' || b.use === 'cafe') return 'diner';
  return null;
}
/** Every firm paints its doors one colour, all the way down the row. */
export const firmColor = (b: Source) => ['#b5552e', '#2f5a7a', '#3f6b4a', '#c79a3c', '#8c3a34'][hash((b.name ?? b.id).slice(0, 6)) % 5];
