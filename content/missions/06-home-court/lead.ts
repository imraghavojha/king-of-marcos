import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from './host.ts';
import { calm, cue, flat, on, pressed, up, violence, type C } from './small.ts';
import { scatter, scattered, unseen } from './army.ts';
import { benches, court, held, sides } from './places.ts';
import { lines } from './lines.ts';
import { solid } from './solid.ts';

// Out by the way of the pool. Whoever has gone ahead looks which way the lantern is walking, and waves: once across the lane, once through
// the pool. It was four waves, four people at a time, and after the second one had to go back the way he had just come. And when all eight stand at the last door and the bar is off it, the army is coming home by that road.
export const eight = sides.flatMap((s) => held[s]);
/** Behind the south gate of the hall, in the passage of the pool, and at its end. */
export const GATE: Vec3 = [600.5, -36.05, 101.6], PASSAGE: Vec3 = [598.3, -36.11, 118.6], DOOR: Vec3 = [598.4, -36.11, 146.8];
/** The beam across that door, until somebody lifts it off. It was only drawn: one walked through it. The size of `longBar` as the stage puts it there. */
export const gateBar = solid(30017, 'gateBar', 'wood', [{ at: [598.21, -35.24, 150.94], half: [2.26, 0.13, 0.11], yaw: 0 }]);
const spot = (at: Vec3, i: number, z: number): Vec3 => [at[0] - 0.9 + (i % 2) * 1.5, at[1], at[2] + z + (i >> 1) * 1.25];
/** Where they wait for each other in the hall: in the corner behind the last row, with the gate beside them. */
export const waits = (i: number): Vec3 => court(-1.6 + (i % 4) * 1.1, 0, 16.6 + (i >> 2) * 1.2);
/** Men who walk up and down there with a lantern. */
export const LANES: { id: string; route: Vec3[]; z: [number, number] }[] = [
  { id: 'lane', route: [[586, -36.1, 110], [614, -36.1, 110]], z: [103.5, 115.5] },
  { id: 'cross', route: [[612, -36.1, 137.6], [586, -36.1, 137.6]], z: [134.6, 141] },
];
/** Whom the pens have called (people.ts). */
const LATE = ['west', 'south', 'dogs', 'front'];
/** Seconds after which they come without a wave, and after which nobody waits for the last of them. */
const COME = 4, LATEST = 14;
/** How many times somebody has waved. */
export const waved = (c: C) => c.counters['out/n'] ?? 0;
const WAVES = 2;
const target = (n: number): Vec3 => (n < 1 ? PASSAGE : DOOR);
/** Where he who leads them should stand. */
export const ahead = (c: C): Vec3 => target(waved(c));
/** Between the foot of the boarded ramp and the door. The map of the ground knows nothing of the rail on that ramp: whoever was sent past its foot
 * was led over it, and stood at the rail for good. So everybody goes round it, and only then where he is going. */
const ROUND = (i: number): Vec3 => [600.9 + (i % 3) * 0.6, -36.05, 94.6];
const goes = (c: C, id: string, to: Vec3) => {
  const h = c.person(id), i = eight.indexOf(id), round = !!h && h.position[2] < 94.4 && to[2] > 95;
  if (round) c.counters['out/round/' + id] = c.tick; else delete c.counters['out/round/' + id];
  c.act({ person: id, to: round ? ROUND(i) : to, pace: 'run' });
};
/** Up into the west stand. Whoever is still on their way round the ramp forgets where that was to lead: it took them back to the middle of the floor. */
export const toBench = (c: C, id: string) => { delete c.counters['out/round/' + id]; c.act({ person: id, to: benches[id], pace: 'run' }); };
/** Whoever is round it goes on. In every act in which they are sent somewhere. */
export function rounds(c: C) {
  eight.forEach((id, i) => {
    if (c.counters['out/round/' + id] === undefined) return;
    const h = c.person(id);
    if (!h) return void delete c.counters['out/round/' + id];
    if (flat(h.position, ROUND(i)) > 1.7 && h.position[2] < 95) return;
    delete c.counters['out/round/' + id];
    c.act({ person: id, to: c.id === 'out' && waved(c) ? place(waved(c) - 1, i) : waits(i), pace: 'run' });
  });
}
/** Out of the pen, and down to the others. */
export const gather = (c: C, id: string) => goes(c, id, waits(eight.indexOf(id)));
const place = (n: number, i: number) => spot(target(n), i, 1.4);
const there = (c: C, n: number) => eight.every((id, i) => { const h = c.person(id); return !h || flat(h.position, place(n, i)) < 1.6; });

/** Has he got them in front of him? */
const sees = (c: C, id: string, at: Vec3, reach: number) => {
  const m = calm(c, id), g = host(c);
  if (!m) return false;
  const yaw = g.s.army.view.yaw[m.i], d = flat(m.at, at), x = at[0] - m.at[0], z = at[2] - m.at[2];
  return d < 2.4 || (d < reach && (-Math.sin(yaw) * x - Math.cos(yaw) * z) / d > 0.3 && !g.world.covered(m.at[0], m.at[1] + 1.5, m.at[2], at[0], at[1] + 1.2, at[2]));
};
/** A man with a lantern. If he sees one of them, or you upright, he calls, and those who are not far come. Standing still would be worse. */
export function watch(c: C, id: string, key: string, them: Vec3[], on_: (p: Vec3) => boolean, from: 'pool' | 'laneEnd') {
  const m = calm(c, id);
  if (since(c, key) >= 0 || !m) return;
  const seen = them.some((p) => on_(p) && sees(c, id, p, 13));
  if (!seen && !up(c).some((p) => on_(p.position) && p.stance !== 'crouch' && sees(c, id, p.position, 9)) && !violence(c, m.at, 16)) return;
  mark(c, key);
  cue(c, key);
  if (seen && mark(c, 'say/seen')) c.act(lines.seen);
  c.act({ group: id, pose: 'join' });
  // In the changing room only the first of them brings somebody. The others are company enough.
  if (c.id === 'missing' && !mark(c, 'one/called')) return;
  c.act({ send: ['levy', 'levy', ...(c.players.length > 1 ? ['spearman' as const] : []), ...(c.players.length > 2 ? ['manAtArms' as const, 'levy' as const] : [])], from, group: 'called/' + id });
}
// The street runs straight back between two fences. Start them at its
// far end while the pens are opening. A friend can watch the door for
// the entire escape, so lifting the bar must never create a rank there.
export function approach(c: C) {
  if (c.counters['out/column'] !== undefined) return;
  const near = c.id === 'out' && [173, 178, 186, 194].every(z => [-3, 0, 3].every(x => unseen(c, 598 + x, -36.1, z)));
  if (!near && c.id === 'out' && since(c, 'out') < 3.5 && !c.used('bar')) return;
  const z = near ? 173 : 218;
  mark(c, 'out/column');
  c.act({ spawn: { at: [598, -36.1, z], unit: 'levy', count: 6, yaw: 0, pose: 'guard', wakes: 'hurt', group: 'van', fixed: true } });
  for (let r = 1; r <= 4; r++) c.act({ spawn: { at: [598, -36.1, z + r * 5], unit: 'levy', count: 12, yaw: 0, pose: 'guard', wakes: 'hurt', group: 'host2', fixed: true } });
  c.act({ spawn: { at: [598, -36.1, z + 1.5], unit: 'bearer', yaw: 0, pose: 'guard', wakes: 'hurt', group: 'host2', fixed: true } });
  if (!near) {
    c.act({ herd: 'van', way: [[598, -36.1, 173]], press: true, pace: 1.9, width: 4 });
    c.act({ herd: 'host2', way: [[598, -36.1, 178]], press: true, pace: 1.9, width: 5 });
  }
}
export function lead(c: C) {
  const k = c.counters, n = waved(c), last = since(c, 'out/waved');
  // Late ones come down from wherever they were.
  if (mark(c, 'out')) {
    // The last gate is still moving: pens() sends those two.
    for (const s of sides) if (k['pen/out/' + s] !== undefined) for (const id of held[s]) gather(c, id);
    // Whoever still stands in the hall has seen enough. They run, and not from you: they run to tell the others.
    if (host(c).s.counters.wake !== undefined) { scatter(c); cue(c, 'hall/empties'); }
  }
  // Each pen has called somebody, and those for the last one are still on their way. They come into an empty hall with four open pens, and run after the others.
  for (const id of LATE) if (k['scatter/' + id] === undefined && c.alive(id)) { c.act({ group: id, pose: 'flee' }); mark(c, 'scatter/' + id); }
  if (c.tick % 15 === 0) scattered(c);
  const walking = eight.flatMap((id) => { const h = c.person(id); return h ? [h.position] : []; });
  LANES.forEach((l, i) => watch(c, l.id, 'out/seen/' + i, walking, (p) => p[2] > l.z[0] && p[2] < l.z[1], i ? 'pool' : 'laneEnd'));
  // One after the other, and running.
  if (n) eight.forEach((id, i) => { if (last > i * 0.25 && mark(c, `out/go/${n}/${id}`)) goes(c, id, place(n - 1, i)); });
  const ready = n === 0 ? c.elapsed > 2 : there(c, n - 1) || last > LATEST;
  // Whoever stands there and does not wave has them come by themselves, and so has whoever is further on already.
  const at = target(n), waits = n < WAVES && ready && up(c).some((p) => flat(p.position, at) < 5 || (p.position[2] > at[2] && p.position[2] < 152 && Math.abs(p.position[0] - at[0]) < 12));
  if (!waits) delete k['out/waits']; else k['out/waits'] ??= c.tick;
  if ((pressed(c, 'wave') || since(c, 'out/waits') > COME) && n < WAVES) { k['out/n'] = n + 1; k['out/waved'] = c.tick; cue(c, 'out/wave/' + n); return (delete k['out/waits'], on(c, 'wave', false)); }
  if (n < WAVES) { const prop = c.prop('wave'); if (prop && flat(prop.position, at) > 0.1) c.act({ moveProp: 'wave', at: [at[0], at[1] + 1.1, at[2]] }); }
  on(c, 'wave', n < WAVES && ready);
  on(c, 'bar', n >= WAVES && (there(c, WAVES - 1) || last > LATEST) && !c.used('bar'));
  // A checkpoint may start here, without the march during the pens.
  if (since(c, 'out') > 0.5 || c.used('bar')) approach(c);
  if (c.used('bar') && mark(c, 'out/opens')) {
    cue(c, 'out/opens');
    c.act({ setProp: 'gateBar', active: false });
    c.act({ herd: 'van', way: [[598, -36.1, 163]], pace: 1.6, width: 4 });
    c.act({ herd: 'host2', way: [[598, -36.1, 168]], pace: 1.6, width: 5 });
  }
}
/** Back, all of them, and up under the wall of the west stand. */
export function back(c: C) {
  if (mark(c, 'back')) {
    for (const id of eight) toBench(c, id);
    // The corridor ends at iron. They turn round and go where the ram is.
    for (const herd of ['van', 'host2']) c.act({ herd, way: [[598.2, -36.1, 174]], pace: 4, width: 1.6 });
  }
  if (c.tick % 15 === 0 && c.id === 'ready') scattered(c);
  if (since(c, 'back') > 12 && c.tick % 15 === 0) { const a = host(c).s.army, v = a.view, ids: number[] = []; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && (a.groups[a.group[i]] === 'host2' || a.groups[a.group[i]] === 'van') && unseen(c, v.x[i], v.y[i], v.z[i])) ids.push(v.id[i]); for (const id of ids) c.retire(id); }
  for (const id of ['wave', 'bar']) on(c, id, false);
}
/** Whoever is hit steps out of the column, and the column walks on. Only its first row turns round. */
export function column(c: C) {
  const a = host(c).s.army, v = a.view, n = a.groups.indexOf('host2');
  if (n < 1 || c.tick % 5) return;
  for (let i = 0; i < v.count; i++) if (a.group[i] === n && a.hp[i] >= a.max[i] && !v.pose[i]) v.pose[i] = 3;
}
