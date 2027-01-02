import { hole, warnedStone } from './siege.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hurt, launch, wound } from '../../../src/sim/combat.ts';
import { eachSoldier, host, mark, since } from '../06-home-court/host.ts';
import { airOf, areas, building, clearance, CORNERS, FURNITURE, HEAP, HOARDING, inTower, ladders, levels, lift, LOW, nineLeaves, piles, RAILINGS, spot, storey, STOREYS, UPPER, floorOf } from './places.ts';
import { settled, split } from './lean.ts';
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
  // Only what is his: a city whose tower was compiled before this list has other houses behind its last number.
  for (const id of panels) if (w.boxes[base + id]?.b === building && w.hp[base + id] > 0) w.damage(fx as unknown as Parameters<typeof w.damage>[0], base + id, Infinity, [0, -10, 0], w.boxes[base + id].panel.center);
  if (gone.size) g.events.push({ type: 'collapse', building, panels: [...gone], seed: Math.floor(g.random()) });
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
/** The collapsing floor takes the men on it with it. Use the normal crush and fall so they leave bodies and dropped equipment. */
function clear(c: C, n: number) {
  const g = host(c), gone: number[] = [];
  eachSoldier(c, (i, x, y, z) => {
    if (storey(y) < from[n] || clearance(x, z) > 1) return;
    if (n < 2) {
      const [a, b] = inTower(x, z), q = CORNERS[n];
      if (a < q[0] || a > q[2] || b < q[1] || b > q[3]) return;
    }
    gone.push(i);
  });
  for (const i of gone) wound(g, i, 400, [0, -6, 0], 'crush');
}
/** A stone from one of their engines that is really in the air, and lands there after `seconds`. */
export function hurl(c: C, engine: 'engineWest' | 'engineSouth' | 'engineHill', to: Vec3, seconds: number, radius = 0, damage = 0) {
  const [x, y, z] = areas[engine].center, o: Vec3 = [x, y + 7, z], g = 9.81;
  launch(host(c), 'boulder', o, [(to[0] - x) / seconds, (to[1] - o[1]) / seconds + (g * seconds) / 2, (to[2] - z) / seconds], false, damage, g, radius ? 'boulder' : undefined, radius, Math.round(seconds * 30) + 20);
}
/** Where each stage is hit: high on the side the engines see. */
const hits: Vec3[] = [spot(12, -14.8, 11.6, 0.6), spot(11, 9.5, -8, 2), spot(12, 0, 12, 0.2), spot(10, -4, 12, 1.5), spot(8, 6, 12, 1.5), spot(6, -14.9, 9, 1.5)];
export const FLIGHT = 2.4;

function strike(c: C, n: number) {
  if (!mark(c, 'throw/' + n)) return;
  c.act({ signal: 'stone/loose' });
  hurl(c, n === 1 ? 'engineHill' : n % 2 ? 'engineSouth' : 'engineWest', hits[n], FLIGHT);
}
/** Everything on this floor and above is gone with that stage. */
const LEAVES: Record<number, number> = { 2: 11, 3: 9, 4: 7, 5: 6, 6: 1 };
/** `whole`: its floors and walls are on their way already, in one piece with the rest. */
function gone(c: C, n: number, whole = false) {
  mark(c, 'fell/' + n);
  clear(c, n);
  if (whole) c.act({ signal: 'kellam/fall/' + n });
  else fall(c, n);
  if (n === 3) { c.act({ setProp: 'nineShut', active: false }); for (const { id } of nineLeaves) c.act({ piece: id, do: 'remove' }); }
  if (n === 4) {
    c.act({ course: 'net8', open: false });
    c.act({ collapse: HOARDING });
    // A direct start can leave the loose desks and wall on eight in
    // their original positions. A wing that tipped has its own landing.
    if (!split(c)) for (const piece of ['things', 'stub']) c.act({ piece, do: 'remove' });
  }
  if (n === 6) {
    for (const q of lift) c.act({ collapse: q.id });
    for (const piece of ['car', 'gate', 'bale0', 'bale1', 'stones', 'landing0', 'landing1']) c.act({ piece, do: 'remove' });
    for (const course of ['net4', 'net6']) c.act({ course, open: false });
  }
  // A ladder goes with the floor it stands on or the one it leans against.
  for (const l of ladders) if (n === (l.level === 9 ? 3 : 2)) c.act({ ladder: l.id, state: 'disable' });
  // What was piled up on a floor goes with it.
  for (const q of [...piles, ...RAILINGS, ...FURNITURE]) if ('stage' in q ? q.stage === n : q.level >= (LEAVES[n] ?? 99) && q.level < (LEAVES[n - 1] ?? 99)) c.act({ collapse: q.id });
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
  // Or as soon as somebody has her on the radio.
  if (c.used('radio')) mark(c, 'radio/on');
  if (c.tick > 30 * 11.6 || since(c, 'radio/on') > 1.2) strike(c, 0);
  // Not while one of them has the aerial in his arms, unless he takes for ever.
  const talks = c.used('radio') && since(c, 'mast/held') < 1 && c.tick < 30 * 120;
  if ((highest(c) < 11 || (c.used('radio') ? !talks : c.tick > 30 * 95)) && fell(c, 0) && since(c, 'fell/0') > 14) strike(c, 1);
  // The crown is hit once more while they are on it, and holds.
  if (highest(c) >= 11 && fell(c, 1) && since(c, 'fell/1') > 30 && mark(c, 'crown/hit')) {
    warnedStone(c, hits[2], 'engineWest');
  }
  if (since(c, 'crown/hit') >= FLIGHT && mark(c, 'crown/holds')) hole(c, hits[2]);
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
/** The end, once the last of them is out. The ground floor gives way at `at` seconds, and everything that still stands above it comes down on it as one body (STOREYS in places.ts). */
export function finale(c: C, at: number) {
  if (fell(c, 6)) return ground(c);
  if (occupied(c, 6) || c.elapsed < at) return;
  // They leave the building before anything under them breaks, or it would take them out one by one.
  const { course, hp } = host(c).world, base = host(c).world.panelBase(building)!, left = (id: string) => course!.taken[course!.piece(id)].filter((p) => hp[base + p] > 0).length;
  const tipped = course!.begun(course!.piece('half')), roof = left('heap1') > 0;
  // By now the stones have mostly taken everything above five, and of the rest only the shafts are left: seven to fourteen panels each.
  const storeys = roof ? STOREYS : [...STOREYS.filter((id) => id !== 'storey5'), ...LOW], breathes = STOREYS.filter((id) => left(id) > 20).map((id) => airOf(STOREYS.indexOf(id) + 2));
  for (const piece of [...storeys, ...(tipped ? [] : UPPER), ...HEAP, ...breathes, 'cloud']) c.act({ piece, do: 'start' });
  // What stands in it on a floor of its own goes too: three chairs of the slant hung in the sky, where whoever began at the end had never seen it tip.
  for (const piece of tipped ? ['car', 'gate', 'bale0', 'bale1'] : ['things', 'stub', 'car', 'gate', 'bale0', 'bale1']) c.act({ piece, do: 'remove' });
  for (const n of [0, 1, 2, 3, 4, 5, 6]) if (!fell(c, n)) gone(c, n, true);
}
/** Under it the ground floor bursts, and when the first storeys strike, the low wings beside it go too. */
function ground(c: C) {
  const course = host(c).world.course!, t = since(c, 'fell/6');
  // The pieces begin a few ticks after they were told to. Before that the shafts still stood on the ground floor, and hung in the air in parts when it went.
  if (!course.begun(course.piece(STOREYS[0]))) return;
  for (const [k, when] of [[0, 0.1], [1, 0.75]] as const) {
    if (t < when || !mark(c, 'ground/' + k)) continue;
    const { boxes, hp } = host(c).world, base = host(c).world.panelBase(building)!;
    drop(c, stages.flat().filter((id) => {
      if (!(hp[base + id] > 0)) return false;
      const [x, y, z] = boxes[base + id].panel.center, [a, b] = inTower(x, z);
      return k === 1 || (y < levels[1] && a > -17.2 && a < 11.2 && b > -16 && b < 12.4);
    }));
  }
}

// ---- Whoever stands still
const STILL = 40;
/** The next stone comes down beside him: he hears it, sees it come and is shouted at, and then a window wall goes, wind comes in, papers fly. It costs nothing but nerve. */
export function linger(c: C) {
  const n = c.counters;
  if (since(c, 'beside/from') >= FLIGHT) {
    delete n['beside/from'];
    besides(c, [n['beside/x'], n['beside/y'], n['beside/z']], n['beside/level']);
  }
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
    if (n['beside/from'] !== undefined) continue;
    const [window] = windows(c, p.position), at = window?.at ?? p.position, away = (e: 'engineWest' | 'engineSouth' | 'engineHill') => Math.hypot(areas[e].center[0] - at[0], areas[e].center[2] - at[2]);
    Object.assign(n, { 'beside/from': c.tick, 'beside/x': x, 'beside/y': y, 'beside/z': z, 'beside/level': level });
    warnedStone(c, at, (['engineWest', 'engineSouth', 'engineHill'] as const).reduce((a, b) => (away(b) < away(a) ? b : a)));
  }
}
/** The window panes beside a place, the nearest first. */
function windows(c: C, [x, y, z]: Vec3) {
  const g = host(c), w = g.world, near: { id: number; at: Vec3; d: number }[] = [];
  for (const q of w.boxes) {
    if (q.b !== building || q.panel.kind !== 'window' || !(w.hp[q.owner] > 0)) continue;
    const at = q.panel.center;
    if (at[1] < y - 0.5 || at[1] > y + 4) continue;
    near.push({ id: q.id, at, d: Math.hypot(at[0] - x, at[2] - z) });
  }
  return near.sort((a, b) => a.d - b.d);
}
function besides(c: C, at: Vec3, level: number) {
  const near = windows(c, at);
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
