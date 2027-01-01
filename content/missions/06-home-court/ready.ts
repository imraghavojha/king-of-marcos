import type { Vec3 } from '../../../src/shared/types.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { cue, flat, on, pressed, up, type C } from './small.ts';
import { court, inHall, row, seat } from './places.ts';
import { lines } from './lines.ts';
import { HOLES, leaves, type Gate } from './gates.ts';

// Before they are at the doors: four things that somebody who works here knows, and then nothing more to do but listen to the ram. Each of them comes back once, on
// the bridge or in the dark, so whoever holds the hall later holds it with what he did here.
export interface Thing { id: string; at: Vec3; work: number; says: string }
const high = (p: Vec3, y: number): Vec3 => [p[0], p[1] + y, p[2]];
export const things: Thing[] = [
  /** The weights, on their rack, against the south gate. The first ones from the pool stay outside. */
  { id: 'rack', at: high(court(HOLES.rack.x, 0, HOLES.rack.z - 1.3), 0.85), work: 2, says: 'Hold: block the gate' },
  /** The chain of the dogs, round the north gate. */
  { id: 'chain', at: high(court(HOLES.chain.x, 0, HOLES.chain.z + 1), 1), work: 1.5, says: 'Hold: chain the gate' },
  /** Floor wax, in front of the west stand. Nobody told them it was wet. */
  { id: 'wax', at: high(court(-9.4, 0, -11.6), 0.8), work: 1.5, says: 'Hold: wax the floor' },
  /** Sixty basketballs in a cage, pushed to the edge of the upper rows. */
  { id: 'cage', at: high(seat(-20.8, -5), 0.8), work: 2, says: 'Hold: push the cage' },
];
export const BALLS: Vec3 = high(seat(-20.8, -5), 0.9);
export const done = (c: C, id: string) => c.used(id);
export const count = (c: C) => things.filter((t) => done(c, t.id)).length;
/** Everything is where it should be, and they are not in yet. Seconds after the first of it, and at the latest. */
const HEARS = 6, LATEST = 62, MORE = 13;
/** Somebody has his hands on one of them now. What was begun and left again counted as well: after one tick at the rack nobody ever came. */
const busy = (c: C) => { const t = since(c, 'ready/hands'); return t >= 0 && t < 0.5; };
/** All four: then one sits there and hears the ram, three times. Otherwise they come sooner to whoever does nothing, and nobody is taken away from what he has in his hands. */
export const enough = (c: C) => since(c, 'ready/all') > HEARS || (since(c, 'ready/at') > LATEST + MORE * count(c) && count(c) < things.length && !busy(c));
export const next = (c: C): Vec3 | null => {
  const all = up(c);
  if (!all.length) return null;
  return things.filter((t) => !done(c, t.id)).map((t) => ({ at: t.at, d: Math.min(...all.map((p) => flat(p.position, t.at) + Math.abs(p.position[1] - t.at[1]) * 2)) })).sort((a, b) => a.d - b.d)[0]?.at ?? null;
};
export function ready(c: C) {
  const k = c.counters;
  mark(c, 'ready/at');
  const sum = things.reduce((n, t) => n + c.work(t.id), 0);
  if (sum > (k['ready/work'] ?? 0)) k['ready/hands'] = c.tick;
  k['ready/work'] = sum;
  if (count(c) === things.length && mark(c, 'ready/all')) c.act(lines.now);
  for (const t of things) {
    on(c, t.id, !done(c, t.id) && c.big === '' && (c.id === 'ready' || c.id === 'board'));
    if (done(c, t.id) && mark(c, 'ready/' + t.id)) { cue(c, 'ready/' + t.id); if (t.id in HOLES) for (const piece of leaves(t.id as Gate)) c.act({ piece, do: 'start' }); if (c.id === 'ready' && t.id !== 'rack') c.act(lines[t.id as 'chain' | 'wax' | 'cage']); }
  }
}
export const barred = (c: C, from: string) => done(c, from === 'weights' ? 'rack' : 'chain') && c.counters[(from === 'weights' ? 'rack' : 'chain') + '/holds'] === undefined;
/** Do they stay outside this once? The first who try a door that is barred go away again. */
export function holds(c: C, from: string): boolean {
  const id = from === 'weights' ? 'rack' : from === 'northGate' ? 'chain' : '';
  if (!id || !done(c, id) || !mark(c, id + '/holds')) return false;
  cue(c, id + '/holds');
  return true;
}

/** They come back with more, and then it gives. */
export function forced(c: C, from: string) {
  const id = from === 'weights' ? 'rack' : from === 'northGate' ? 'chain' : null;
  if (!id || c.counters['ready/' + id] === undefined || !mark(c, id + '/gives')) return;
  for (const piece of leaves(id)) c.act({ piece, do: 'then' });
  cue(c, id + '/gives');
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
/** The drum comes in at the north gate, and everybody down there runs behind it: this is when. He asks for as long as somebody can still say yes. */
const WHEN = 31, ASKS = 8, LETS = 60;
export const when = (c: C) => done(c, 'cage') && c.id === 'dark' && c.counters['balls/go'] === undefined && since(c, 'night') > WHEN && since(c, 'night') < WHEN + ASKS;
/** Once, and then there are sixty balls on a dark floor. */
export function balls(c: C) {
  on(c, 'balls', done(c, 'cage') && c.counters['balls/go'] === undefined && c.id === 'dark');
  if (((c.prop('balls')?.active && since(c, 'night') > LETS) || pressed(c, 'balls')) && mark(c, 'balls/go')) cue(c, 'balls/go');
  const t = since(c, 'balls/go');
  if (t < 1.2 || t > 1.2 + FLOW) return;
  eachSoldier(c, (i, x, y, z) => { const p = inHall([x, y, z]); if (p[0] > -20 + 0 && p[0] < 14 && Math.abs(p[2]) < 17 && p[1] < row(p[0]) + 0.8 && p[1] < 4.6 && !/^(host|hound|home)/.test(host(c).s.army.groups[host(c).s.army.group[i]] ?? '') && (t - 1.2) * 11 > p[0] + 18) floors(c, i); });
}
