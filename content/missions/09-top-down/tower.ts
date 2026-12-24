import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hurt, launch, wound } from '../../../src/sim/combat.ts';
import { eachSoldier, host, mark, since } from '../06-home-court/host.ts';
import { areas, building, clearance, CORNERS, FURNITURE, inTower, ladders, levels, piles, spot, storey, floorOf } from './places.ts';
import { settled } from './lean.ts';
import { stages } from './stages.ts';

// The building. It comes apart from the top and never overtakes anybody: a stage waits until the last living player is two
// floors below it, because what falls lands on the floor underneath.
type C = MissionContext;
/** Whoever is on the ground can still be picked up, so the building waits for them as well. Not for the dead: they come back beside a friend. */
export const living = (c: C) => c.players.filter((p) => p.health > 0 || p.stance === 'downed');
export const standing = (c: C) => c.players.filter((p) => p.health > 0 && p.stance !== 'dead');
export const lowest = (c: C) => Math.min(13, ...living(c).map((p) => floorOf(p)));
export const highest = (c: C) => Math.max(0, ...living(c).map((p) => floorOf(p)));

/**
 * Takes panels out of the tower at once, with whatever hangs on them, in one event for everybody's screen. The dust before it
 * has been the warning, and nobody of ours is under it, so the engine's own warning and its crushing are left out.
 */
export function drop(c: C, panels: number[], crush = true) {
  const g = host(c), w = g.world, base = w.panelBase(building)!, gone = new Set<number>();
  const sink = { push: (e: { type: string; panel?: number; panels?: number[] }) => { for (const id of e.panels ?? (e.panel === undefined ? [] : [e.panel])) gone.add(id); return 0; } };
  const fx = { events: sink, random: () => g.random(), crush: (p: { center: Vec3; half: Vec3; mass: number }) => { if (crush) under(c, p); } };
  for (const id of panels) if (w.hp[base + id] > 0) w.damage(fx as unknown as Parameters<typeof w.damage>[0], base + id, Infinity, [0, -10, 0], w.boxes[base + id].panel.center);
  if (gone.size) g.events.push({ type: 'collapse', building, panels: [...gone], seed: Math.floor(g.random()) });
}
/** The map of where men can walk looks again at whatever broke, but not at everything within one step. Runs after everything else. */
function queue(c: C) {
  const { stale } = host(c).world;
  for (const [x0, z0, x1, z1] of stale)
    for (let x = Math.floor(x0 / TILE); x <= Math.floor(x1 / TILE); x++) for (let z = Math.floor(z0 / TILE); z <= Math.floor(z1 / TILE); z++) c.counters[`map/${x}/${z}`] = 1;
  stale.length = 0;
}
/** Small: a tile is looked at again on all twelve storeys, and that has to fit into a step beside everything else. */
const TILE = 2;
export function remap(c: C) {
  queue(c);
  let best = '', near = Infinity;
  for (const k in c.counters) {
    if (!k.startsWith('map/')) continue;
    const [, x, z] = k.split('/').map(Number);
    // Where somebody of ours is, men come after him first.
    for (const p of c.players) {
      const d = Math.hypot((x + 0.5) * TILE - p.position[0], (z + 0.5) * TILE - p.position[2]);
      if (d < near) [near, best] = [d, k];
    }
  }
  if (!best) return;
  const [, x, z] = best.split('/').map(Number);
  delete c.counters[best];
  host(c).world.stale.push([x * TILE + 1, z * TILE + 1, x * TILE + TILE - 1.01, z * TILE + TILE - 1.01]);
}
/**
 * Only the stages take floors. Their stones, a sapper or a grenade launcher would otherwise wear down what carries a floor until
 * it goes from under somebody. Windows, partitions and everything that carries nothing break as ever.
 */
export function brace(c: C) {
  if (!mark(c, 'braced')) return;
  const w = host(c).world, base = w.panelBase(building)!, carries: number[] = [];
  for (const q of w.boxes) if (q.b === building && q.owner === base + q.id && /floor|roof|stair/.test(q.panel.kind) && q.panel.center[1] > levels[0] + 1) carries.push(q.id);
  const seen = new Set(carries);
  for (const id of carries) for (const on of w.boxes[base + id].panel.supports) if (!seen.has(on)) seen.add(on), carries.push(on);
  // drop() takes everything, whatever it can bear.
  for (const id of carries) if (w.hp[base + id] > 0) w.hp[base + id] = 1e9;
}
/** Theirs who stand right under a slab. */
function under(c: C, p: { center: Vec3; half: Vec3; mass: number }) {
  if (p.mass < 200) return;
  const g = host(c), r = Math.min(2.5, Math.max(p.half[0], p.half[2]));
  eachSoldier(c, (i, x, y, z) => { if (y < p.center[1] && y > p.center[1] - 5 && Math.hypot(x - p.center[0], z - p.center[2]) < r) wound(g, i, 400, [0, -6, 0], 'crush'); });
}
const fall = (c: C, n: number) => {
  drop(c, stages[n]);
  c.act({ signal: 'kellam/fall/' + n });
};
export const fell = (c: C, n: number) => since(c, 'fell/' + n) >= 0;
export const warned = (c: C, n: number) => since(c, 'warn/' + n) >= 0;

/** The storey each stage begins at. */
const from = [10, 9, 11, 9, 7, 6, 1];
/** Seconds between the stone and the fall. Their hill engine without its sling costs them the time of another stone. */
const DUST = 7;
export const patience = (c: C) => DUST + (c.used('sling') ? 9 : 0);
/** Somebody who runs has it on his heels. The further below they are, the less it waits. */
const haste = (c: C, n: number) => Math.max(0.25, 1 - 0.25 * Math.max(0, from[n] - 1 - highest(c)));

/** Is anybody on it, or where it lands? */
export function occupied(c: C, n: number) {
  return living(c).some((p) => {
    const level = floorOf(p);
    if (level < from[n] - 1) return false;
    if (n > 1) return n < 6 || clearance(p.position[0], p.position[2]) < 8;
    const [x, y] = inTower(p.position[0], p.position[2]), [a, b, X, Y] = CORNERS[n];
    return x > a && x < X && y > b && y < Y;
  });
}
/** Nobody falls out of the sky. Whoever of theirs is still up there is gone before it goes. */
function clear(c: C, n: number) {
  const g = host(c), v = g.s.army.view, gone: number[] = [];
  eachSoldier(c, (i, x, y, z) => {
    if (storey(y) < from[n] || clearance(x, z) > 1) return;
    if (n < 2) {
      const [a, b] = inTower(x, z), q = CORNERS[n];
      if (a < q[0] || a > q[2] || b < q[1] || b > q[3]) return;
    }
    gone.push(v.id[i]);
  });
  for (const id of gone) c.retire(id);
}
/** A stone from one of their engines that is really in the air, and lands there after `seconds`. */
export function hurl(c: C, engine: 'engineWest' | 'engineSouth' | 'engineHill', to: Vec3, seconds: number, radius = 0, damage = 0) {
  const [x, y, z] = areas[engine].center, o: Vec3 = [x, y + 7, z], g = 9.81;
  launch(host(c), 'boulder', o, [(to[0] - x) / seconds, (to[1] - o[1]) / seconds + (g * seconds) / 2, (to[2] - z) / seconds], false, damage, g, radius ? 'boulder' : undefined, radius, Math.round(seconds * 30) + 20);
}
/** Where each stage is hit: high on the side the engines see. */
const hits: Vec3[] = [spot(12, -14.8, 11.6, 0.6), spot(11, 9.5, -8, 2), spot(12, 0, 12, 0.2), spot(10, -4, 12, 1.5), spot(8, 6, 12, 1.5), spot(6, -14.9, 9, 1.5)];
const FLIGHT = 2.4;

function strike(c: C, n: number) {
  if (!mark(c, 'throw/' + n)) return;
  c.act({ signal: 'stone/loose' });
  hurl(c, n === 1 ? 'engineHill' : n % 2 ? 'engineSouth' : 'engineWest', hits[n], FLIGHT);
}
/** Everything on this floor and above is gone with that stage. */
const LEAVES: Record<number, number> = { 2: 11, 3: 9, 4: 7, 5: 6, 6: 1 };
function gone(c: C, n: number) {
  mark(c, 'fell/' + n);
  clear(c, n);
  fall(c, n);
  if (n === 4) c.act({ course: 'net8', open: false });
  // A ladder goes with the floor it stands on or the one it leans against.
  for (const l of ladders) if (n === (l.level === 9 ? 3 : 2)) c.act({ ladder: l.id, state: 'disable' });
  // What was piled up on a floor goes with it.
  for (const q of [...piles, ...FURNITURE]) if ('stage' in q ? q.stage === n : q.level >= (LEAVES[n] ?? 99) && q.level < (LEAVES[n - 1] ?? 99)) c.act({ collapse: q.id });
}
/** For whoever begins further on: the crown came down before. */
export function crowned(c: C) {
  for (const n of [0, 1, 2]) if (!fell(c, n)) for (const what of ['throw/', 'warn/']) mark(c, what + n);
  for (const n of [0, 1, 2]) if (!fell(c, n)) gone(c, n);
}
/** One stage: thrown, hit, dust, gone. Everything but the last. */
function stage(c: C, n: number) {
  if (fell(c, n) || since(c, 'throw/' + n) < FLIGHT) return;
  if (mark(c, 'warn/' + n)) {
    c.act({ signal: 'stone/hit' });
    c.act({ signal: 'kellam/warn/' + n });
  }
  if (since(c, 'warn/' + n) < patience(c) * (n ? haste(c, n) : 0.35) || occupied(c, n)) return;
  gone(c, n);
}
export function follow(c: C) {
  if (!standing(c).length) return;
  // The first one is aimed at the red on the corner. The second comes for whoever is still up there.
  // It hits four seconds after the opening has handed over.
  if (c.tick > 30 * 11.6) strike(c, 0);
  if ((c.used('radio') || highest(c) < 11 || c.tick > 30 * 95) && fell(c, 0) && since(c, 'fell/0') > 14) strike(c, 1);
  // The crown is hit once more while they are on it, and holds.
  if (highest(c) >= 11 && fell(c, 1) && since(c, 'fell/1') > 30 && mark(c, 'crown/hit')) {
    c.act({ signal: 'stone/loose' });
    hurl(c, 'engineWest', hits[2], FLIGHT);
  }
  if (since(c, 'crown/hit') > FLIGHT && mark(c, 'crown/holds')) c.act({ signal: 'stone/hit' });
  for (let n = 2; n < 6; n++) {
    if (fell(c, n)) continue;
    // Nine and ten lean over with eight. What is left of them waits for that.
    if (n === 3 && !settled(c)) break;
    // Floors nobody is on any more, and nothing above them that still stands.
    if (highest(c) < from[n] && (n === 2 || since(c, 'fell/' + (n - 1)) > 4 * haste(c, n))) strike(c, n);
    break;
  }
  // What comes first in the building comes first in time, however fast they are.
  if (!fell(c, 0) && highest(c) < 9) mark(c, 'throw/0');
  for (let n = 0; n < 6; n++) if ((n < 2 || fell(c, n - 1)) && since(c, 'throw/' + n) >= 0) stage(c, n);
}
/** The end, once the last of them is out. The bottom gives way at `at` seconds, whatever still stands above it before that. */
export function finale(c: C, at: number) {
  if (fell(c, 6) || occupied(c, 6)) return;
  if (c.elapsed < at - 0.45 * [0, 1, 2, 3, 4, 5].filter((k) => !fell(c, k)).length) return;
  // Whatever is left of it above goes first, one after the other, and takes the rest along.
  if (since(c, 'fell/last') >= 0 && since(c, 'fell/last') < 0.45) return;
  const n = [0, 1, 2, 3, 4, 5, 6].find((k) => !fell(c, k))!;
  mark(c, 'fell/' + n);
  c.counters['fell/last'] = c.tick;
  clear(c, n);
  fall(c, n);
}

// ---- Whoever stands still
const STILL = 40;
/** The next stone comes down beside him. A window wall goes, wind comes in, papers fly. It costs nothing but nerve. */
export function linger(c: C) {
  const n = c.counters;
  for (const p of c.players) {
    const k = 'still/' + p.id, [x, y, z] = p.position;
    const moved = n[k + '/x'] === undefined || Math.hypot(x - n[k + '/x'], z - n[k + '/z']) > 5 || Math.abs(y - n[k + '/y']) > 2.5;
    if (p.health <= 0 || moved) {
      n[k] = c.tick;
      n[k + '/x'] = x;
      n[k + '/y'] = y;
      n[k + '/z'] = z;
      continue;
    }
    const level = storey(y);
    if (c.tick - n[k] < STILL * 30 || clearance(x, z) > 0 || level > 11 || level < 2) continue;
    n[k] = c.tick;
    besides(c, p.position, level);
  }
}
function besides(c: C, [x, y, z]: Vec3, level: number) {
  const g = host(c), w = g.world, near: { id: number; at: Vec3; d: number }[] = [];
  for (const q of w.boxes) {
    if (q.b !== building || q.panel.kind !== 'window' || !(w.hp[q.owner] > 0)) continue;
    const at = q.panel.center;
    if (at[1] < y - 0.5 || at[1] > y + 4) continue;
    near.push({ id: q.id, at, d: Math.hypot(at[0] - x, at[2] - z) });
  }
  near.sort((a, b) => a.d - b.d);
  c.act({ signal: 'stone/loose' });
  c.act({ signal: 'stone/hit' });
  c.act({ signal: 'stone/beside' });
  c.counters['beside'] = c.tick;
  c.counters['beside/level'] = level;
  if (!near.length) return;
  c.act({ blast: near[0].at, radius: 2.6, damage: 0, kind: 'boulder' });
  drop(c, near.slice(0, 4).map((q) => q.id));
}

// ---- Falling. The engine lets everybody roll it off, whatever the height. From a tower that will not do.
const FREE = 5, DEADLY = 13;
export function drops(c: C) {
  const n = c.counters, g = host(c);
  for (const p of c.players) {
    const k = 'air/' + p.id, y = p.position[1];
    // On a net, hanging or sliding he holds on to something.
    const held = !!p.stunt || p.vehicle !== null || p.stance === 'mantle';
    if (held || n[k] === undefined || y > n[k] || p.stance === 'dead') n[k] = y;
    if (Math.abs(p.velocity[1]) > 0.8 || held) continue;
    const down = n[k] - y;
    n[k] = y;
    if (down < FREE || p.health <= 0) continue;
    hurt(g, p, down > DEADLY ? 1000 : (down - FREE) * 11, [p.position[0], y - 1, p.position[2]]);
    // Unless nothing can hurt him. Somebody dead with health left would be saved like that, and restart for ever.
    if (down > DEADLY && p.health <= 0) p.stance = 'dead';
  }
}
