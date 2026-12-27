// The same throws at other speeds of the picture: 60, 30, 20 and 15 a second and an uneven rhythm. Whatever a body does must not depend on how often it is drawn.
// node --experimental-strip-types --no-warnings tools/characters/physical/rates.ts [blast,car,horse] [from,from]
import { gait } from '../../../src/shared/gait.ts';
import { pace } from './course.ts';
import type { Kind } from './bars.ts';
import { real, type Cause } from './real.ts';
export const RHYTHMS: Record<string, readonly number[]> = { 60: [1000 / 60], 30: [1000 / 30], 20: [50], 15: [1000 / 15], uneven: [16, 50, 120, 16] };
/** Everything `f` measures, at every rhythm. */
export async function atEach<T>(f: (name: string) => Promise<T>, only = Object.keys(RHYTHMS)): Promise<Record<string, T>> { const out: Record<string, T> = {}; for (const name of only) { pace.beat = RHYTHMS[name]; try { out[name] = await f(name); } finally { pace.beat = RHYTHMS[60]; } } return out; }
if (process.argv[1]?.endsWith('rates.ts')) {
  gait.on = true; const what = process.argv[2] ?? '';
  if (what === 'bars') { const { bars, table } = await import('./bars.ts'); for (const kind of process.argv[3].split(',') as Kind[]) for (const [name, t] of Object.entries(await atEach(async () => table(await bars(kind, 12, 3))))) console.log('RATE', kind, name.padEnd(6), Object.entries(t).map(([k, v]) => `${k} ${v}`).join(' | ')); }
  else if (what === 'kicked') { const { kicked } = await import('./kicked.ts'); for (const who of ['levy', 'knight', 'spearman'] as const) for (const [name, r] of Object.entries(await atEach(() => kicked(who)))) console.log('RATE kicked', who, name.padEnd(6), JSON.stringify(r)); }
  else if (what === 'scenery') { const { scenery } = await import('./scenery.ts'); console.warn = () => {}; for (const g of process.argv[3].split(',')) for (const [name, l] of Object.entries(await atEach(() => scenery(4, [g])))) for (const way of ['falls', 'downed', 'crawls', 'dies']) { const w = l.filter((r) => r.way === way), m = (k: 'deep' | 'long' | 'jump' | 'lift' | 'floats' | 'lost') => Math.max(...w.map((r) => r[k])); console.log('RATE', g, way, name.padEnd(6), 'deep', m('deep'), 'long', m('long'), 'jump', m('jump'), 'lift', m('lift'), 'floats', m('floats'), 'lost', m('lost')); } }
  else
  for (const cause of (process.argv[2] ?? 'blast,car,horse').split(',') as Cause[]) for (const from of (process.argv[3] ?? '0,90,180,270').split(',').map(Number)) for (const [name, rhythm] of Object.entries(RHYTHMS)) {
    const r = await real(cause, from, 1, { rhythm, goes: cause === 'blast' && from === 90 ? 1 : 0 }); console.log('RATE', cause.padEnd(5), String(from).padStart(3), name.padEnd(6), 'fast', String(r.fast).padEnd(6), 'headDown', r.headDown, 'stands', r.stands, 'off', r.off, 'slid', r.slid, 'rest', r.rest, 'begins', r.begins, 'turns', r.turns, 'knees', r.air, 'lost', r.lost);
  }
  process.stdout.write('', () => process.exit(0));
}
