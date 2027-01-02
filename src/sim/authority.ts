import { Bodies, type Body, type Build } from '../physics/bodies.ts';
import { Kind, Space } from '../physics/space.ts';
import { STEP } from '../shared/over.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import type { Game } from './index.ts';
import { contact } from './body.ts';
import { wound } from './combat.ts';
import { before } from './jostle.ts';
import { fits } from './horse.ts';
import { drop } from './kick.ts';
import { anim as A, unit as U } from './state.ts';

// The last word on where everybody is. Plans, scenes, pushes, horses and cars have all said by now where they want somebody to be. That was a wish.
// Here the engine moves everybody there at once, past walls, furniture, cars and each other, and where it leaves them is where they are: for the
// picture, for the next tick, and for whoever aims at them. Nothing after this moves anybody, and nothing before it can put anybody into something.

/** Metres from a player within which somebody is a body, and from which he is none any more. Out there nobody sees him, and his plans move him alone. */
const NEAR = 85, FAR = 95;
const MAN: Build = { r: 0.28, h: 1.72, mass: 85 }, HEAVY: Build = { r: 0.3, h: 1.8, mass: 125 }, RIDER: Build = { r: 0.35, h: 2.6, mass: 560 }, DOG: Build = { r: 0.24, h: 0.8, mass: 35 },
  PLAYER: Build = { r: 0.3, h: 1.75, mass: 100 }, LOW: Build = { r: 0.3, h: 1.29, mass: 100 }, PERSON: Build = { r: 0.27, h: 1.66, mass: 75 };
/** Whoever sits, eats, works or lies has a chair, a bench or a bed round him, and is where his author put him. */
const SETTLED = new Set([1, 2, 4]);
/** Metres over the floor from which somebody hangs in the air, and in a pose: his author may have sat him on something the world does not know. A step of a stair is less. */
const HANGS = 0.45, POSED = 0.6, /** From which he does not come down on his feet. */ DEEP = 1.2, /** Metres a second he gains in a tick, and with which it kills him, as in army.ts. */ GAINS = 0.6, KILLS = 12;
/** A mission stands him there with both hands on something. He has the pose of somebody who walks, and whoever squeezed past shoved him into his friend (the two at the door of 10). */
const atWork = (b: Game['s']['army']['view'], i: number) => b.pose[i] === 8 && b.anim[i] === A.operate;
const heavy = new Set<number>([U.knight, U.boss, U.porter]);

interface Kept { space: Space; bodies: Bodies; people: Map<string, number>; /** Where the people of the stage stood on something at the end of the last tick. */ stood: Map<string, Vec3>; /** How high the soldiers were at the end of it, by number. */ left: Map<number, number>; next: number; state: Game['s']; /** Nobody has been moved in it yet. */ anew: boolean }
const kept = new WeakMap<Game, Kept>();
/** The engine's world of a game. It belongs to the state it was made for: after a restart there is a new one, or the same save would go on differently each time. */
export function engineOf(g: Game): Kept {
  let k = kept.get(g);
  if (k && k.state === g.s) return k;
  k?.space.free();
  const space = new Space(g.world);
  kept.set(g, (k = { space, bodies: new Bodies(space), people: new Map(), stood: new Map(), left: new Map(), next: 0, state: g.s, anew: true }));
  return k;
}
/** With the next tick it starts from what the state says, as whoever loads this state will. */
export function forgetEngine(g: Game) {
  g.world.rest();
  kept.get(g)?.space.free();
  kept.delete(g);
}
/** Somebody else moves him, or he holds on to something: his place follows from that and not from his feet. */
const carried = (p: PlayerState) => p.vehicle !== null || p.stance === 'dead' || !!p.stunt || p.draggedBy !== undefined || p.hooked !== undefined || !!p.swimming || p.deck !== undefined || (!!p.motion?.ticks && p.stance === 'mantle');

/** Metres between the place the engine gives a horse and the one its own rules keep, from which the engine is right in any case. */
const APART = 0.5;

type Person = Game['s']['people'][number];
const moved: [number, Body][] = [], folk: [Person, Body][] = [];
/** Only for a comparison with the game as it was. It goes when the old rules go. */
const off = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.KOM_ENGINE === '0';
export function authority(g: Game) {
  if (off) return;
  const { s } = g, a = s.army, b = a.view;
  const { bodies, people, stood } = engineOf(g), k = kept.get(g)!;
  const eyes = s.players.map((p) => (p.vehicle === null ? p : (s.vehicles[p.vehicle] ?? p)).position);
  moved.length = folk.length = 0;
  // After a save or a load everybody has been there before, whoever has just made this engine. Else the one that was loaded would go on differently from the one it was saved from.
  const was = before(g), here = k.anew && s.time > 2;
  k.anew = false;
  const broke = g.events.some((e) => e.type === 'panelBreak' || e.type === 'collapse');
  for (let i = 0; i < b.count; i++) {
    if (!(a.hp[i] > 0) || b.engine[i] || a.climb[i] || a.deck[i] || b.water[i] === 1 || b.water[i] === 2 || b.water[i] === 3 || b.y[i] < -800) continue;
    const key = b.id[i], x = b.x[i], z = b.z[i], reach = bodies.all.has(key) ? FAR : NEAR;
    if (!eyes.some((e) => (e[0] - x) ** 2 + (e[2] - z) ** 2 < reach * reach)) continue;
    if (known(was, i, key) && b.y[i] > was!.y[i] - 0.003 && (a.vy[i] < 0 || Math.max(b.y[i] - was!.y[i], b.y[i] - (k.left.get(key) ?? b.y[i])) < 0.003) && (broke || a.vy[i] < 0 || (s.time + i) % 3 === 0)) unsupported(g, i, was!.y[i]);
    if ((s.time + i) % 3 === 0 && a.vy[i] >= 0 && !b.pose[i]) sunk(g, i);
    if (SETTLED.has(b.pose[i]) && !(b.flags[i] & 8)) continue;
    // Into the saddle or out of it, or over somebody's shoulder: then he is in his horse or on that man, and goes where they go.
    if ((s.counters[`saddle/${b.id[i]}`] ?? -9) >= s.time - 1) continue;
    const mounted = !!(b.flags[i] & 8), build = mounted ? RIDER : b.unit[i] === U.dog ? DOG : heavy.has(b.unit[i]) ? HEAVY : MAN;
    moved.push([i, bodies.want(key, mounted ? Kind.horse : Kind.person, x, b.y[i], z, mounted ? b.yaw[i] : 0, { build, firm: !!(b.pose[i] && b.pose[i] < 7) || atWork(b, i) || a.stun[i] > 0 && !a.thrown[i] && !a.vx[i], loose: !!a.thrown[i], drops: a.vy[i] < 0, fresh: !here && !known(was, i, key) })]);
  }
  for (const h of s.people) {
    if (h.mode === 'carry' || h.mode === 'drag' || h.kind === 'wounded' || h.hang || h.grip !== undefined || h.health === 0 || h.down || s.climbs.has(h.id) || h.position[1] < -800) continue;
    let key = people.get(h.id);
    const known = key !== undefined;
    if (key === undefined) people.set(h.id, (key = 1e6 + k.next++));
    if (h.falls || stood.has(h.id)) lost(g, h, stood.get(h.id));
    const [x, y, z] = h.position;
    if (!eyes.some((e) => (e[0] - x) ** 2 + (e[2] - z) ** 2 < NEAR * NEAR) || seated(g, x, y, z)) continue;
    folk.push([h, bodies.want(key, Kind.person, x, y, z, 0, { build: PERSON, fresh: !known && !here })]);
  }
  for (const p of s.players) if (!carried(p)) bodies.want(2e6 + p.id, Kind.player, ...p.position, 0, { build: p.stance === 'stand' || p.stance === 'air' ? PLAYER : LOW, led: true });
  bodies.solve();
  for (const [i, o] of moved) {
    if (o.x === b.x[i] && o.z === b.z[i] && o.Y === b.y[i]) continue;
    const at = feet(g, o);
    b.x[i] = at[0]; b.y[i] = at[1]; b.z[i] = at[2];
    // Where the wall has left it is where the horse goes on from. horse.ts kept a place of its own, up to 70 cm away, and in every tick each put him back to his.
    // Only where the whole horse has room, though: the engine's is shorter by a hand at both ends, and without the last place where it stood free it finds no way out.
    if (a.rein[i] && (Math.hypot(at[0] - a.reinX[i], at[2] - a.reinZ[i]) > APART || fits(g.world, ...at, b.yaw[i]))) { a.reinX[i] = at[0]; a.reinZ[i] = at[2]; }
  }
  for (const [h, o] of folk) if (o.x !== h.position[0] || o.z !== h.position[2] || o.Y !== h.position[1]) { const at = feet(g, o); h.position[0] = at[0]; h.position[1] = at[1]; h.position[2] = at[2]; }
  k.left.clear();
  for (const [i] of moved) k.left.set(b.id[i], b.y[i]);
  stood.clear();
  for (const [h] of folk) if (h.falls || Math.abs(floorOf(g, ...h.position) - h.position[1]) < 0.12) stood.set(h.id, [...h.position]);
}
const known = (was: ReturnType<typeof before>, i: number, id: number) => !!was && i < was.count && was.id[i] === id;
/**
 * He is no lower than a tick ago, and nobody has lifted him since: on a ladder a script gives him his rung. If there is nothing under him he falls, whatever he was about to do: told to stand guard while the scaffold went from
 * under him he hung over the gap for a minute, and hit at the top of a climb he stood in the air until the blow was over. Whoever plans his way does not
 * see that, for in a flinch, a pose or a push he has no legs of his own.
 */
function unsupported(g: Game, i: number, from: number) {
  const a = g.s.army, b = a.view, x = b.x[i], z = b.z[i];
  if (a.boss[i] || a.aboard[i] || a.thrown[i] || a.cling[i] || a.drag[i] || !g.world.course && !g.world.boxes.length && !g.world.ground) return;
  if (g.s.counters[`props/${b.id[i]}`]) { if (b.pose[i]) return; delete g.s.counters[`props/${b.id[i]}`]; }
  // Who is told his place anew in every tick would else begin to fall anew each time.
  const y = a.vy[i] < 0 ? Math.min(b.y[i], from) : b.y[i], under = floorOf(g, x, y, z), high = y - under;
  if (high < (a.vy[i] < 0 ? 0.03 : b.pose[i] ? POSED : HANGS)) { if (b.pose[i]) a.vy[i] = 0; return; }
  if (b.pose[i] && high > DEEP && drop(g, i)) { contact(g, i, { what: 'fall', cause: 'floor', push: [0, 0, 0] }); return; }
  a.vy[i] = Math.min(a.vy[i], 0) - GAINS;
  b.y[i] = Math.max(under, y + a.vy[i] / 30);
  if (b.y[i] > under) return;
  const hard = a.vy[i] < -KILLS;
  a.vy[i] = 0;
  if (hard) wound(g, i, 150, [0, -4, 0], 'fall');
}
/** Metres in three ticks by which somebody comes up out of a slab. */
const RISES = 0.12;
/**
 * He stands in the edge of a slab that is no higher than a step: his body begins above it, so the engine has nothing against that, and whoever stands still takes no step that would put him on top (mission 16, a guard
 * with his feet 35 cm in a lip of the yard). Unless a mission tells him his place again in every tick: then he stays where it wants him, or he would go up and down.
 */
function sunk(g: Game, i: number) {
  const { army: a, counters } = g.s, b = a.view, key = `lip/${b.id[i]}`, given = counters[key];
  if (a.boss[i] || a.aboard[i] || a.thrown[i] || a.cling[i] || a.drag[i] || !g.world.boxes.length && !g.world.ground || counters[`props/${b.id[i]}`]) return;
  const y = b.y[i], top = g.world.groundHeight(b.x[i], b.z[i], y + STEP);
  if (top < y + 0.04) { if (given !== undefined) delete counters[key]; return; }
  if (given === HELD) return;
  if (given !== undefined && y < given - 0.05) { counters[key] = HELD; return; }
  b.y[i] = counters[key] = Math.min(top, y + RISES);
}
const HELD = -1e6;
/** The highest floor under his soles: over a crack between two boards he stands on both of them. */
function floorOf(g: Game, x: number, y: number, z: number) {
  let under = g.world.groundHeight(x, z, y + STEP);
  for (let k = 0; k < 4 && y - under > 0.03; k++) under = Math.max(under, g.world.groundHeight(x + SOLES[k], z + SOLES[(k + 1) % 4], y + STEP));
  return under;
}
const SOLES = [0.16, 0, -0.16, 0];
/** Metres in a tick that somebody goes by himself: seven a second and some. */ const GOES = 0.3;
/**
 * Whoever only stands somewhere asks for no way, so nobody asked for his floor either. If it is gone he falls, and so does whoever has gone out over its edge on his own feet: no faster than a man runs, and no higher or lower than he was.
 * Whom his scene holds up there never stood on a floor, or is put back to his height in the next tick: then it has him, and he is left alone until he has stood on one again. `at`: where this left him a tick ago.
 */
function lost(g: Game, h: Person, at?: readonly number[]) {
  const [x, y, z] = h.position, under = floorOf(g, x, y, z);
  const led = at && (h.falls ? y > at[1] + 0.005 : Math.abs(at[1] - y) > 0.02 || Math.hypot(at[0] - x, at[2] - z) > GOES);
  if (led || y - under < (h.falls ? 0.03 : HANGS)) { if (h.falls) { h.position[1] = Math.max(y, under); delete h.falls; } return; }
  h.falls = (h.falls ?? 0) + GAINS;
  h.position[1] = Math.max(under, y - h.falls / 30);
  if (h.position[1] === under) delete h.falls;
}
/** In a car's seat the car carries him. */
function seated(g: Game, x: number, y: number, z: number) {
  return g.s.vehicles.some((v) => {
    const dx = x - v.position[0], dz = z - v.position[2];
    return dx * dx + dz * dz < 9 && y > v.position[1] + 0.25 && y < v.position[1] + 1.6 && Math.hypot(dx, dz) < 2.4;
  });
}
const spot: [number, number, number] = [0, 0, 0];
/** Where the floor is under the place at which the engine has left him. */
function feet(g: Game, o: Body) {
  const { world: w } = g, moving = Math.hypot(o.x - o.X, o.z - o.Z) > 0.003;
  spot[0] = o.x; spot[1] = o.Y; spot[2] = o.z;
  if (!moving) return spot;
  const under = w.groundHeight(o.X, o.Z, o.Y + STEP);
  // In the air he falls on.
  if (o.Y - under > 0.3) return spot;
  const y = w.groundHeight(o.x, o.z, o.Y + STEP);
  if (o.Y - y < 0.75) spot[1] = y;
  return spot;
}
