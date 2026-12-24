import type { Vec3 } from '../../../src/shared/types.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { cue, flat, on, pressed, up, type C } from './small.ts';
import { court, inHall, row, seat } from './places.ts';
import { lines } from './lines.ts';

// Before they are at the doors: four things that somebody who works here knows, and then nothing more to do but listen to the ram. Each of them comes back once, on
// the bridge or in the dark, so whoever holds the hall later holds it with what he did here.
export interface Thing { id: string; at: Vec3; work: number }
const high = (p: Vec3, y: number): Vec3 => [p[0], p[1] + y, p[2]];
export const things: Thing[] = [
  /** The weights, on their rack, across the south gate. The first ones from the pool stay outside. */
  { id: 'rack', at: [600.4, -35.2, 99.4], work: 6 },
  /** The chain of the dogs, round the north gate. */
  { id: 'chain', at: high(court(0.6, 0, -33), 1), work: 5 },
  /** Floor wax, in front of the west stand. Nobody told them it was wet. */
  { id: 'wax', at: high(court(-9.4, 0, -11.6), 0.8), work: 6 },
  /** Sixty basketballs in a cage, pushed to the edge of the upper rows. */
  { id: 'cage', at: high(seat(-20.8, -5), 0.8), work: 6 },
];
export const BALLS: Vec3 = high(seat(-20.8, -5), 0.9);
export const done = (c: C, id: string) => c.used(id);
export const count = (c: C) => things.filter((t) => done(c, t.id)).length;
/** Everything is where it should be, and they are not in yet. Seconds after the first of it, and at the latest. */
const QUIET = 66, LATEST = 104;
export const enough = (c: C) => { const t = since(c, 'ready/at'); return (count(c) === things.length && t > QUIET && since(c, 'ready/all') > 9) || t > LATEST; };
export const next = (c: C): Vec3 | null => {
  const all = up(c);
  if (!all.length) return null;
  return things.filter((t) => !done(c, t.id)).map((t) => ({ at: t.at, d: Math.min(...all.map((p) => flat(p.position, t.at) + Math.abs(p.position[1] - t.at[1]) * 2)) })).sort((a, b) => a.d - b.d)[0]?.at ?? null;
};
export function ready(c: C) {
  mark(c, 'ready/at');
  if (count(c) === things.length && mark(c, 'ready/all')) c.act(lines.now);
  for (const t of things) {
    on(c, t.id, !done(c, t.id) && c.big === '' && (c.id === 'ready' || c.id === 'board'));
    if (done(c, t.id) && mark(c, 'ready/' + t.id)) { cue(c, 'ready/' + t.id); if (c.id === 'ready' && t.id !== 'rack') c.act(lines[t.id as 'chain' | 'wax' | 'cage']); }
  }
}
/** Do they stay outside this once? The first who try a door that is barred go away again. */
export function holds(c: C, from: string): boolean {
  const id = from === 'weights' ? 'rack' : from === 'northGate' ? 'chain' : '';
  if (!id || !done(c, id) || !mark(c, id + '/holds')) return false;
  cue(c, id + '/holds');
  return true;
}

// ---- In the dark
const SLIPS = 1.5, WET = { x0: -10.8, x1: -5.4, z0: -8, z1: 9 }, FLOW = 3.8;
/** Flat on his back. Never the big ones. */
function floors(c: C, i: number) { const a = host(c).s.army; if (!a.boss[i] && !a.view.engine[i]) { a.stun[i] = Math.max(a.stun[i], 14); a.wind[i] = 0; } }
export function wax(c: C) {
  if (!done(c, 'wax') || (c.counters['wax/n'] ?? 0) >= 9 + 3 * c.players.length) return;
  const k = c.counters, a = host(c).s.army, v = a.view;
  eachSoldier(c, (i, x, y, z) => {
    const id = v.id[i], key = 'wax/' + id, t = since(c, key), p = inHall([x, y, z]);
    if (t < 0) {
      if (p[1] > 0.6 || p[0] < WET.x0 || p[0] > WET.x1 || p[2] < WET.z0 || p[2] > WET.z1 || /^(host|hound|home|flood)/.test(a.groups[a.group[i]] ?? '')) return;
      k[key] = c.tick;
      k['wax/n'] = (k['wax/n'] ?? 0) + 1;
      if (mark(c, 'wax/first')) cue(c, 'wax/slips');
      floors(c, i);
    } else if (t < SLIPS) floors(c, i);
  });
}
/** Once, and then there are sixty balls on a dark floor. */
export function balls(c: C) {
  on(c, 'balls', done(c, 'cage') && c.counters['balls/go'] === undefined && c.id === 'dark');
  if (pressed(c, 'balls') && mark(c, 'balls/go')) cue(c, 'balls/go');
  const t = since(c, 'balls/go');
  if (t < 1.2 || t > 1.2 + FLOW) return;
  eachSoldier(c, (i, x, y, z) => { const p = inHall([x, y, z]); if (p[0] > -20 + 0 && p[0] < 14 && Math.abs(p[2]) < 17 && p[1] < row(p[0]) + 0.8 && p[1] < 4.6 && !/^(host|hound|home)/.test(host(c).s.army.groups[host(c).s.army.group[i]] ?? '') && (t - 1.2) * 11 > p[0] + 18) floors(c, i); });
}
