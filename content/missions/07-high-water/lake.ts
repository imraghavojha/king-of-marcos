import { berthOf, bridgeSize, relieve, strands, waits } from './marooned.ts';
import { hull } from '../../../src/shared/vehicle.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { roundTrunks } from '../../../src/shared/trunks.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { wound, launch } from '../../../src/sim/combat.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lake as level, LAKE, RISE, RIVER, spread, wet } from './basin.ts';
import { calm, closed } from './dam.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { lines } from './lines.ts';
import { EDGE } from './shallows.ts';
import { aside, carries, drift, end, hullContact, pulled, ready, riders, ropes, shoots, swings } from './drift.ts';
import { busWay, LONG } from './pontoon.ts';
import { believes, tide } from './tide.ts';
import { risen, shoots as archer } from './bolts.ts';
import { CHAIR, crew, DECK, DECK_Y, DOOR, door, DOWN, ebb, FLOATS, goes, HOLDS, MOORED, PERCHES, sail, SHORE, SLIP, spots, STALL, SWIMMERS, turns, UP, type Spot } from './lakeside.ts';

/**
 * The same park, and two metres of water on it. What the army put into its river has stopped at the next bridge, and the
 * river comes back over the lawns. Nobody fights any more. Those who still can climb onto something, and wait.
 *
 * First on a door, with a man who fishes. It goes where it wants, past everything they came through on foot. Then with the
 * boat with the glass floor, from place to place: four people in it and no more. Then the bus goes by, with its driver.
 * It is the bus that breaks the jam, and the water goes as fast as it came.
 *
 * lakeside.ts says who sits where. The stage reads that as well.
 */
type C = MissionContext;
type P = readonly [x: number, z: number];
const cue = (signal: string): Action => ({ signal });
const code = (a: (typeof ANIMS)[number]) => ANIMS.indexOf(a);
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const up = (c: C) => host(c).s.players.filter((p) => p.health > 0);
const levy = UNITS.indexOf('levy');

/** Where they get out. */
const slip: Vec3 = [SLIP[0], LAKE, SLIP[1]];
/** Who fits in at once. She has four seats, and somebody has to stand at the wheel. */
export const ROOM = 4;
/** How near the hull has to be before somebody can take a hand. */
const REACH = 7.5;
/** From the middle of the bus to the middle of the boat, when she lies beside it. */
const ALONGSIDE = 3.4;

export const boat = (c: C) => host(c).s.vehicles.find((v) => v.tag === 'glass');
export const bus = (c: C) => c.vehicle('drift') ?? c.vehicle('gate');
export const drained = (c: C) => since(c, 'lake/over') >= 0;
/** It comes over the lawns while they look back at it, about to the knee, and waits there for the rest of the lake. */
const KNEE = 1.25, early = (c: C) => { const t = since(c, 'lake/early'); return t < 0 ? 0 : KNEE * Math.min(1, t / 6); };
/** The first of the lake, for the last step of the big moment. */
export function wells(c: C) {
  const ground = host(c).world.ground, m = c.counters;
  if (since(c, 'wave/over') < 0 || !ground) return;
  mark(c, 'lake/early');
  // Also after a save that was made in between: the ground does not come with it.
  if (!wet(ground)) spread(ground);
  const now = Math.floor(early(c) * 40) / 40;
  if (now > 0 && now !== m['lake/level']) { m['lake/level'] = now; c.act({ flood: level(now) }); }
}
/** Seconds it has been running out. Slowly while the man on the door is still out there. Once everybody stands on the grass there is nothing left to do but look at it, and it goes quicker. */
const HASTE = 1.5;
const out = (c: C) => { const t = since(c, 'lake/jam'), all = since(c, 'lake/all'); return t < 0 || all < 0 ? t : t + HASTE * all; };
/** Metres the lake stands above the river, now. */
export function height(c: C) {
  const t = since(c, 'lake/at'), gone = out(c);
  if (t < 0) return early(c);
  // What had come up already while they looked back stays up.
  const up = Math.max(gone < 0 ? early(c) : 0, RISE * Math.min(1, t / UP));
  return gone < 0 ? up : up * ebb(gone);
}
/** Waiting, aboard, or on dry ground: undefined, 1, 2. */
const state = (c: C, s: Spot) => c.counters['lake/is/' + s.id];
const aboard = (c: C) => spots.filter((s) => state(c, s) === 1 && alive(c, s));
/** Everybody in the boat, and she who swims behind it. */
const heads = (c: C) => aboard(c).reduce((n, s) => n + seats(c, s), 0);
export const saved = (c: C) => spots.filter((s) => (state(c, s) ?? 0) > 0).length;
/** The bus and the man on the door come after all the others, each in his own time. */
const late = (s: Spot) => s.id === 'bus' || s.id === 'chair';
const spot = (id: string) => spots.find((s) => s.id === id)!;
const left = (c: C) => spots.filter((s) => !late(s) && state(c, s) === undefined && alive(c, s));
/** The number of a man of `crew` in the army, or -1. */
export const slot = (c: C, k: number) => (c.counters['lake/men'] ?? -1) < 0 ? -1 : c.counters['lake/men'] + k;
const first = (s: Spot) => crew.findIndex((m) => m.spot === s.id);
/** The mare swims alongside. A passenger who died on the post or in the boat takes no seat. */
function seats(c: C, s: Spot) {
  if (s.person) {
    const who = c.person(s.person);
    return who && who.health !== 0 ? 1 : 0;
  }
  const a = host(c).s.army, start = first(s);
  let n = 0;
  for (let k = 0; k < s.men; k++) if (a.hp[slot(c, start + k)] > 0) n++;
  return n;
}
const alive = (c: C, s: Spot) => s.id === 'horse' || seats(c, s) > 0;
export const busPassengers = (c: C) => seats(c, spot('bus'));
export const needsTow = (c: C) => state(c, spot('horse')) === undefined;

// ---- What it is given at the start
function begin(c: C) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view;
  mark(c, 'lake/at');
  // Whoever begins here, for a film or a test, has all of that behind him.
  if (mark(c, 'wave/over')) {
    mark(c, 'dam/breaks');
    c.act({ setProp: 'dam', active: false });
    const later = ACTS.indexOf(c.id);
    if (later > 0) { m['lake/at'] = c.tick - 30 * (DOOR.ends + 20); mark(c, 'lake/boat'); for (const k of ['lake/hello', 'lake/ride', 'lake/bolt', 'lake/sorry']) m[k] = m['lake/at']; }
    // The picture goes by this one. It has to know how long the water has been up.
    if (later > 0) { const at = m['lake/at'], told = (g.s.told ??= []); if (!told.some((o) => o.id === 'lake/rises')) told.push({ id: 'lake/rises', at }); }
    if (later > 1) for (const s of later > 2 ? spots.filter((o) => !late(o)) : [spot('table'), spot('rice'), spot('post')]) m['lake/is/' + s.id] = 2;
    g.s.players.forEach((p, k) => { const [x, z] = later > 0 ? [MOORED[0] - 0.5 + 0.5 * (k % 2), MOORED[1] + 0.8 * (k - 1.5)] : [441 - 1.4 * k, 214]; p.position = [x, later > 0 ? LAKE + DECK_Y : g.world.groundHeight(x, z, -39), z]; });
  }
  // The wave took what stood in the bed.
  for (const piece of ['wagon', 'mast', 'ways']) c.act({ piece, do: 'remove' });
  c.act({ piece: 'door', do: 'start' });
  c.act({ vehicle: 'glassBoat', tag: 'glass', at: [MOORED[0], LAKE, MOORED[1]], yaw: 0.6 });
  c.act({ person: 'ranger', to: 'window', pace: 'run' });
  c.act({ vehicle: 'horse', tag: 'mare', at: [...spot('horse').at], yaw: 2.1 });
  // Whoever is ashore already needs no hand: in a later act the sign for the man on the shed hung on its wall, and he was long gone.
  for (const s of spots) if (!late(s) && state(c, s) === undefined) c.act({ setProp: 'save/' + s.id, active: true });
  // Everybody who has nothing to do in it is gone. A lawn full of men who sit under water helps nobody.
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && i !== m['life/float'] && !strands(g, i)) {
    const [x, y, z] = [v.x[i], v.y[i], v.z[i]], near = Math.min(...g.s.players.map((p) => Math.hypot(p.position[0] - x, p.position[2] - z)));
    if (near > 45 && y < LAKE + 0.4) g.runtime.retire(v.id[i]); else if (y < LAKE + 0.4) pose(g, i, 'flee');
  }
  // They have been standing about on the lawns since before the dam broke, marooned.ts.
  if (g.s.army.groups.indexOf('lake') < 0) for (const man of crew) c.act({ spawn: { unit: man.unit, at: [man.at[0], man.at[1], man.at[2]], pose: 'guard', wakes: 'hurt', fixed: true, group: 'lake', contingent: 'pilgrims' } });
}

// ---- The men, the woman with her plants, and where they are now
/** What carries him is not in the world: a door, a pontoon. His place is told in every tick, and army.ts and authority.ts do not let whoever has this mark fall through it. */
export const floats = (c: C, i: number) => { const { counters, army } = host(c).s; counters['props/' + army.view.id[i]] = 1; };
/** Nobody but this file moves them. */
export function keep(c: C, i: number) {
  const g = host(c), a = g.s.army;
  if (a.view.pose[i] !== 8) pose(g, i, 'patrol');
  const q = g.s.acts.squads.find((o) => o.first === i);
  if (q) { q.awake = false; q.calm = true; q.life = a.hp[i]; }
  a.max[i] = Math.max(1, a.hp[i]);
  a.passive[i] = a.calm[i] = 1;
  a.steady[i] = 4e9;
  floats(c, i);
  for (let n = g.s.lures.length - 1; n >= 0; n--) if (g.s.lures[n].slot === i) g.s.lures.splice(n, 1);
}
/** Was he moved in the last tick? One may be missing: where one act ends and the next begins, nobody asks for them, and he leapt to where the army had put him. */
const lately = (c: C, key: string) => c.tick - c.counters[key + '/t'] <= 2;
/** Further than this in one tick nobody goes who can be seen. */
const HOP = 0.6;
/**
 * From where somebody is towards `to`, which may be moving: whoever gets onto a door, off a roof or ashore climbs over in about a second, and
 * is not there all at once. Far from every player, or at the start of an act, he simply is.
 */
export function over(c: C, key: string, now: ArrayLike<number>, to: Vec3): Vec3 {
  const m = c.counters, id = 'hop/' + key;
  // From where he was seen last. In between the army and the errands put him on the ground below, or on the lawn under the boat.
  const was = lately(c, id) ? [m[id + '/x'], m[id + '/y'], m[id + '/z']] : now, d = Math.hypot(to[0] - was[0], to[1] - was[1], to[2] - was[2]);
  let at = to;
  // Over, or what he was climbing into is somewhere else by now.
  if (m[id] !== undefined && (m[id] <= c.tick || d >= 14)) delete m[id];
  if (m[id] === undefined && d > HOP && d < 14 && !host(c).s.players.every((p) => flat(p.position, was) > 60 && flat(p.position, to) > 60)) {
    m[id] = c.tick + Math.round(30 * Math.max(0.5, Math.min(2.4, d / 3.6)));
  }
  if (m[id] !== undefined) {
    // Up first and across after that: it is a rail, a roof or a wet hull.
    const k = 1 / (m[id] - c.tick + 1), rise = to[1] > was[1] ? Math.min(1, k * 1.8) : k;
    at = [was[0] + (to[0] - was[0]) * k, was[1] + (to[1] - was[1]) * rise, was[2] + (to[2] - was[2]) * k];
    // Onto the door or a roof as well: first he pulls himself up beside the edge, and does not come through it.
    if (to[1] - was[1] > 0.15) { m[id]++; at = [was[0], Math.min(was[1] + 0.13, to[1]), was[2]]; }
  }
  m[id + '/t'] = c.tick; m[id + '/x'] = at[0]; m[id + '/y'] = at[1]; m[id + '/z'] = at[2];
  return at;
}
export function put(c: C, i: number, to: Vec3, yaw: number, anim: (typeof ANIMS)[number]) {
  const v = host(c).s.army.view, [x, y, z] = over(c, 'm' + i, [v.x[i], v.y[i], v.z[i]], to);
  if (c.counters['hop/m' + i] !== undefined) anim = 'climb';
  stand(c, i, [x, y, z], yaw, anim);
}
/** There he is, and that is what he does. */
function stand(c: C, i: number, [x, y, z]: Vec3, yaw: number, anim: (typeof ANIMS)[number]) {
  const v = host(c).s.army.view;
  v.x[i] = x; v.y[i] = y; v.z[i] = z; v.yaw[i] = yaw;
  const now = code(anim);
  if (v.anim[i] !== now) { v.anim[i] = now; v.phase[i] = 0; } else v.phase[i] = (v.phase[i] + (anim === 'walk' ? 0.033 : 0.012)) % 1;
}
// ---- Into her and out of her
/**
 * Her sides are open under the roof, but the way in is at the stern: in front is the windscreen, in the middle the well with the glass floor between its rails, and beside
 * that the benches (tools/models/vehicles/others.py, `boat`). They used to come in on a straight line, through the windscreen and the rails, and knelt in the air over the glass;
 * and whoever got out went down through her planks. So: along her side with a hand on the roof, over the rail behind the last post, and onto the boards there. Out the same way.
 * All of it is told from her, across, up from the water and along towards the stern: whoever holds on to her goes where she goes.
 */
const BERTHS: P[] = [[0.95, 3.55], [-0.95, 3.55], [1, 4.35], [-1, 4.35]];
/** Her boards, his feet on her rail, his feet in the water beside her, how far out he hangs, and where the way in is. */
const FLOOR = 0.36, RAIL = 0.86, WET = -0.75, HANGS = 1.72, GATE = 4.3;
/** Metres a second beside her, and hand over hand up her side. */
const SHIFTS = 2.2, PULLS = 1.6;
/** What is left of the way in, and of the way out. */
const Leg = { round: 0, corner: 1, side: 2, pull: 3, along: 4, over: 5, down: 6, berth: 7, there: 8, turns: 9, back: 10, lifts: 11, rail: 12, drops: 13 } as const;
const toBoat = (c: C, at: ArrayLike<number>): Vec3 => { const v = boat(c)!, x = at[0] - v.position[0], z = at[2] - v.position[2], s = Math.sin(v.yaw), k = Math.cos(v.yaw); return [x * k - z * s, at[1] - v.position[1], x * s + z * k]; };
const fromBoat = (c: C, [u, h, w]: Vec3): Vec3 => { const v = boat(c)!, s = Math.sin(v.yaw), k = Math.cos(v.yaw); return [v.position[0] + u * k + w * s, v.position[1] + h, v.position[2] - u * s + w * k]; };
interface Way { at: Vec3; yaw: number; anim: (typeof ANIMS)[number] }
/** Is he in her, or still on his way out of her? */
const inside = (c: C, key: string) => lately(c, 'in/' + key);
/** Does anybody else stand so close to this place that both would be pushed apart? */
function crowded(c: C, key: string, at: Vec3) {
  const { s } = host(c), v = s.army.view, close = (x: number, y: number, z: number) => Math.hypot(x - at[0], z - at[2]) < 0.64 && Math.abs(y - at[1]) < 1.5;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && 'm' + i !== key && close(v.x[i], v.y[i], v.z[i])) return true;
  return spots.some((o) => { const who = o.person && o.person !== key ? c.person(o.person) : null; return !!who && close(...who.position); });
}
/** One tick further into her, to place `n`, or out of her on the side where `ashore` is. Null: he is out. */
function climbs(c: C, key: string, now: ArrayLike<number>, n: number, ashore?: P): Way | null {
  const m = c.counters, id = 'in/' + key, v = boat(c)!, [u1, w1] = BERTHS[n % BERTHS.length], fresh = !inside(c, key);
  let [u, h, w] = fresh ? toBoat(c, now) : [m[id + '/u'], m[id + '/h'], m[id + '/w']], leg: number = fresh ? Leg.side : m[id + '/leg'], side = m[id + '/side'];
  if (fresh) {
    // From where he was seen last, as in `over`: in between the army has put him on the ground.
    const seen = 'hop/' + key;
    if (lately(c, seen)) { now = [m[seen + '/x'], m[seen + '/y'], m[seen + '/z']]; [u, h, w] = toBoat(c, now); }
    delete m[seen];
    // The last two places are beside the way in, each on its own side.
    side = n < 2 ? Math.sign(u) || 1 : Math.sign(u1);
    const unseen = host(c).s.players.every((p) => flat(p.position, now) > 60 && flat(p.position, v.position) > 60);
    if (unseen || Math.hypot(u, w) > 14) { [u, h, w] = [u1, FLOOR, w1]; leg = Leg.there; } else if (Math.abs(u) < 1.5 && Math.abs(w) < 4.7 && h > -0.2 && h < 1.6) leg = Leg.berth;
    // Never through her: from her other side round the stern, and from ahead or astern round the corner.
    else if (Math.abs(u) < HANGS) leg = Leg.corner; else if (Math.sign(u) !== side) leg = Leg.round;
  }
  // Out: where the shore is nearer. In again, if the place he had is another one now.
  if (ashore && leg < Leg.turns) { side = Math.sign(toBoat(c, [ashore[0], 0, ashore[1]])[0]) || 1; leg = leg === Leg.there || leg === Leg.berth ? Leg.turns : leg === Leg.down ? Leg.lifts : leg === Leg.over ? Leg.rail : Leg.drops; }
  if (leg === Leg.there && Math.hypot(u - u1, w - w1) > 0.05) leg = Leg.berth;
  // Each beside the one before, whatever place he was taken from: all on one spot, they were pushed a third of a metre apart in one tick.
  if (ashore && m[id + '/lane'] === undefined) { m[id + '/lane'] = (m['lake/lanes'] ?? 0) % 3; m['lake/lanes'] = (m['lake/lanes'] ?? 0) + 1; }
  const lands = (ashore && toBoat(c, [ashore[0], 0, ashore[1]])[2] > GATE ? 5.1 : GATE) + 0.65 * (m[id + '/lane'] ?? 0);
  const beside = side * HANGS, foot = fromBoat(c, [side * 1.9, 0, lands]), ground = Math.max(host(c).world.groundHeight(foot[0], foot[2], foot[1] + 0.3), RIVER + height(c) - 1) - v.position[1];
  const to = (): Vec3 => {
    switch (leg) {
      case Leg.round: return [-beside, h > RAIL ? RAIL : WET, 5.1];
      case Leg.corner: return [beside, h > RAIL ? RAIL : WET, w > 0 ? 5.1 : -5.1];
      case Leg.side: return [beside, h > RAIL ? RAIL : WET, Math.max(-4.4, Math.min(GATE, w))];
      case Leg.pull: return [beside, RAIL, w];
      case Leg.along: return [beside, RAIL, GATE];
      // Out as in: up on her rail first, and across after that.
      case Leg.over: case Leg.lifts: return [side * 1.04, RAIL, GATE];
      case Leg.down: case Leg.back: return [side, FLOOR, GATE];
      case Leg.turns: return [side * 0.95, FLOOR, 3.55];
      case Leg.rail: return [beside, RAIL, GATE];
      // Clear of the corner of her stern, if the shore is behind her.
      case Leg.drops: return [side * 1.9, ground, lands];
      // To the other side only in front of the engine.
      default: return Math.abs(u - u1) < 0.1 ? [u1, FLOOR, w1] : [w > 3.6 ? Math.sign(u) * 0.98 : u1, FLOOR, 3.55];
    }
  };
  if (leg !== Leg.there) {
    const [U, H, W] = to(), d = Math.hypot(U - u, H - h, W - w), step = (leg === Leg.pull ? PULLS : leg === Leg.berth || leg === Leg.turns || leg === Leg.back ? 1.3 : SHIFTS - 0.25 * n) / 30, k = d > step ? step / d : 1;
    u += (U - u) * k; h += (H - h) * k; w += (W - w) * k;
    // Down, and somebody goes by right there: he keeps his hand on her until there is room, a second and a half at most.
    const holds = k === 1 && leg === Leg.drops && (m[id + '/holds'] ?? 0) < 45 && crowded(c, key, fromBoat(c, [u, h, w]));
    if (holds) m[id + '/holds'] = (m[id + '/holds'] ?? 0) + 1;
    else if (k === 1) { if (leg === Leg.drops) {
      // `over` goes on from here.
      const at = fromBoat(c, [u, h, w]), out = 'hop/' + key;
      delete m[id + '/t']; m[out + '/t'] = c.tick; m[out + '/x'] = at[0]; m[out + '/y'] = at[1]; m[out + '/z'] = at[2];
      return { at, yaw: v.yaw - side * (Math.PI / 2), anim: 'walk' };
    } if (leg !== Leg.berth || (u === u1 && w === w1)) leg++; }
  }
  m[id + '/t'] = c.tick; m[id + '/u'] = u; m[id + '/h'] = h; m[id + '/w'] = w; m[id + '/leg'] = leg; m[id + '/side'] = side;
  const inward = v.yaw + side * (Math.PI / 2), on = leg === Leg.berth || leg === Leg.turns || leg === Leg.back;
  return { at: fromBoat(c, [u, h, w]), yaw: leg === Leg.there ? v.yaw + Math.sign(u1) * 1.2 : inward, anim: leg === Leg.there ? 'kneel' : on ? 'walk' : 'climb' };
}
/** Across and along the roof of the bus, whichever way she lies. They stood beside it in the air as soon as it had turned. */
const onRoof = (c: C, [u, w]: P): P => { const yaw = bus(c)?.yaw ?? 0, s = Math.sin(yaw), k = Math.cos(yaw); return [u * k + w * s, w * k - u * s]; };
/** His own dry place. */
const shore = (s: Spot, n: number): P => SHORE[(first(s) < 0 ? (s.id === 'rice' ? 9 : 10) : first(s) + n) % SHORE.length];
/** From the boat over the wet grass, up to where it is dry, one after the other. */
function ashore(c: C, s: Spot, n: number, now: ArrayLike<number>): { at: Vec3; yaw: number; walks: boolean } {
  const g = host(c), to = shore(s, n);
  // Once ashore they choose the same way around a trunk as the walking ranks.
  const dx0 = to[0] - now[0], dz0 = to[1] - now[2], d = Math.hypot(dx0, dz0);
  const { x: dx, z: dz } = g.world.trees ? roundTrunks(g.world.trees, now[0], now[1], now[2], dx0, dz0, 0.44, 0.31, Math.min(2, d), first(s) + n) : { x: dx0, z: dz0 };
  const step = Math.min(d, (1.5 - 0.08 * n) / 30), x = now[0] + (d ? (dx / d) * step : 0), z = now[2] + (d ? (dz / d) * step : 0);
  // Where it is deep they are in it up to the chest, and hold each other by the belt.
  return { at: [x, Math.max(g.world.groundHeight(x, z, Math.max(now[1], -39) + 0.6), RIVER + height(c) - 1), z], yaw: d > 0.05 ? Math.atan2(-dx, -dz) : Math.atan2(to[0] - SLIP[0], to[1] - SLIP[1]), walks: d > 0.05 };
}
function people(c: C) {
  const g = host(c), a = g.s.army, v = a.view, m = c.counters, b = boat(c), me = up(c)[0];
  // What they stand on up there comes with the water and goes with it.
  if (height(c) > 0.3 && since(c, 'lake/over') < 0) { if (mark(c, 'lake/perches')) for (const { id } of PERCHES) c.act({ piece: id, do: 'start' }); }
  else if (m['lake/perches'] !== undefined && mark(c, 'lake/bare')) for (const { id } of PERCHES) c.act({ piece: id, do: 'remove' });
  let seat = 0;
  for (const s of spots) {
    const at = where(c, s), is = state(c, s), n0 = first(s);
    for (let k = 0; k < s.men; k++) {
      const i = slot(c, n0 + k);
      if (i < 0 || a.hp[i] <= 0) continue;
      keep(c, i);
      a.deck[i] = 0;
      const way = b && (is === 1 || (is === 2 && inside(c, 'm' + i))) ? climbs(c, 'm' + i, [v.x[i], v.y[i], v.z[i]], is === 1 ? seat++ : 0, is === 2 ? shore(s, k) : undefined) : null;
      if (way) { stand(c, i, way.at, way.yaw, way.anim); a.deck[i] = b!.id + 1; }
      else if (is === 2) {
        const go = ashore(c, s, k, [v.x[i], v.y[i], v.z[i]]);
        put(c, i, go.at, go.yaw, go.walks ? 'walk' : 'kneel');
        // The one who was held by his boots has lost more than those. He walks as far as the grass, and then he lies down.
        if (!go.walks) gesture(g, i, s.id === 'post' && k === 0 ? 'hurt' : null, { yaw: go.yaw });
      }
      else if ((s.id === 'bus' && since(c, 'lake/jam') >= 0) || (since(c, 'lake/over') < 0 && height(c) > 0.3)) {
        const [u, w] = s.id === 'bus' ? onRoof(c, s.stand![k]) : s.stand?.[k] ?? [0, 0], near = me && flat(me.position, at) < 32, y = s.floats || s.id === 'bus' ? at[1] : s.id === 'roof' ? g.world.groundHeight(at[0] + u, at[2] + w, s.at[1] + 0.4) : s.at[1];
        // Whoever is seen from up there is called at. The others hold on.
        put(c, i, [at[0] + u, y, at[2] + w], near ? Math.atan2(at[0] + u - me.position[0], at[2] + w - me.position[2]) : (s.yaw ?? 0) + k, near && (c.tick + 40 * k) % 150 < 70 ? 'shout' : s.anim ?? 'cower');
      } else if (mark(c, `lake/down/${s.id}/${k}`)) { v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i]); }
    }
    if (s.person) {
      const who = c.person(s.person);
      if (!who) continue;
      delete g.s.errands[s.person];
      const way = b && (is === 1 || (is === 2 && inside(c, s.person))) ? climbs(c, s.person, who.position, is === 1 ? seat++ : 0, is === 2 ? shore(s, 0) : undefined) : null;
      // Marked like everybody who climbs, as the men are by `deck`: on her rail nobody puts him down on the ground below. The mark is gone after a tick.
      if (way) { who.position = way.at; if (who.mode === 'wait') g.s.climbs.set(s.person, { to: [...way.at], ticks: 1 }); }
      else if (is === 2) who.position = over(c, s.person, who.position, ashore(c, s, 0, who.position).at);
      else if (s.id !== 'chair' && height(c) > 0.3 && since(c, 'lake/over') < 0) who.position = [at[0], s.at[1], at[2]];
    }
  }
}
/** Where a place is now. Two of them float. */
export function where(c: C, s: Spot): Vec3 {
  if (s.id === 'bus') { const v = bus(c); return v && since(c, 'lake/bus') >= 0 ? [v.position[0], v.position[1] + 3.2, v.position[2]] : s.at; }
  if (s.id === 'chair') return since(c, 'lake/jam') >= 0 ? goes(since(c, 'lake/jam')) : door(age(c));
  if (!s.floats) return s.at;
  // Round and round, and a little further each time.
  const [x, z] = turns(since(c, 'lake/at'));
  return [x, RIVER + height(c) - 0.25, z];
}

/** Seconds the door has been on its way. */
const age = (c: C) => { const { course } = host(c).world; return course ? course.age(course.piece('door'), host(c).s.time) : 0; };

// ---- The hands
function hands(c: C) {
  const g = host(c), m = c.counters, b = boat(c);
  for (const s of spots) {
    const id = 'save/' + s.id, prop = g.s.props.find((p) => p.id === id), at = where(c, s);
    if (!prop) continue;
    if (s.floats || s.id === 'bus') prop.position = [at[0], Math.min(at[1] + (s.floats ? 0.9 : 0), LAKE + 1.2), at[2]];
    // On the side of the bus somebody lies at. In its middle it was five metres off, and the wheel of the boat right under his feet was what the key took.
    const hers = s.id === 'bus' && bus(c), who = hers && up(c).sort((q, r) => flat(q.position, at) - flat(r.position, at))[0];
    if (hers && who) { const [x, , z] = hull(hers, who.position); prop.position = [x, prop.position[1], z]; }
    // A hand held out: on the side somebody comes from, never inside the horse and never behind the boards of the shed.
    const arm = ARMS[s.id];
    if (arm) {
      const p = up(c).sort((q, r) => flat(q.position, at) - flat(r.position, at))[0]?.position ?? at, d = flat(p, at) || 1, high = s.id === 'roof';
      // Up on the ridge his hand is up there as well, for somebody he can see who stands high enough: on the boat. It used to hang at the height of the boat, on the blank
      // wall below him. Kept with himself it is out of reach, and behind his roof (propInReach).
      const sees = !high || (at[1] - p[1] < HIGH && !g.world.covered(p[0], p[1] + 1.55, p[2], at[0], at[1] + 1.2, at[2])), k = (s.id === 'horse' ? Math.max(arm, Math.min(HALTER, d - 0.1)) : sees ? Math.max(0, Math.min(arm, d - 0.3)) : 0) / d;
      prop.position = [at[0] + (p[0] - at[0]) * k, high ? at[1] + (sees ? 0.3 : 3) : prop.position[1], at[2] + (p[2] - at[2]) * k];
    }
    const work = m['work/' + id] ?? 0;
    if (state(c, s) !== undefined) continue;
    if (!alive(c, s)) {
      if (prop.active) c.act({ setProp: id, active: false });
      delete m['work/' + id];
      continue;
    }
    if (work > 0) {
      const near = b && b.health > 0 && Math.hypot(b.position[0] - at[0], b.position[2] - at[2]) < REACH, full = heads(c) + seats(c, s) > ROOM;
      if (!near || full) { m['work/' + id] = 0; if (since(c, 'lake/no') < 0 || (since(c, 'lake/no') > 12 && (m['lake/nos'] = (m['lake/nos'] ?? 0) + 1) < 3)) { m['lake/no'] = c.tick; c.act(full ? lines.full : lines.noBoat); } }
      else if (s.first && work > 12 && mark(c, 'lake/told/' + s.id)) c.act(s.first);
    }
    if (c.used(id) && !c.prop(id)?.active) {
      m['lake/is/' + s.id] = 1;
      m['lake/last'] = c.tick;
      c.act(cue('lake/aboard/' + s.id));
      if (s.after && (s.id !== 'post' || seats(c, s) === 2)) c.act(s.after);
      // He has left it on the table, piece by piece. Without it he is somebody from Lockhart.
      if (s.id === 'table') { const i = slot(c, first(s)); if (i >= 0) g.s.army.view.unit[i] = levy; }
    }
  }
  // At the grass below the river centre. They do not need to be told.
  if (b && aboard(c).length && (Math.hypot(b.position[0] - SLIP[0], b.position[2] - SLIP[1]) < 9 || since(c, 'lake/jam') > DOWN * 0.7) && Math.abs(b.speed) < 3.5) {
    if (since(c, 'lake/step') < 0 || since(c, 'lake/step') > 0.8) { const s = aboard(c)[0]; m['lake/step'] = c.tick; m['lake/is/' + s.id] = 2; c.act(cue('lake/ashore/' + s.id)); }
  }
}

/** She stands, she swims on a rope, she stands again. Then whoever likes may ride her. */
const mare = (c: C) => host(c).s.vehicles.find((v) => v.tag === 'mare');
const towed = (c: C) => state(c, spot('horse')) === 1;
function reins(c: C) {
  const g = host(c), h = mare(c), b = boat(c), m = c.counters, is = state(c, spot('horse'));
  if (!h || !b || m['lake/horse/free'] !== undefined) return;
  // Use is for the rescue. Mounting first would put him in the saddle before the tow takes him off again.
  m['shut/' + h.id] = c.tick + 1;
  for (const p of g.s.players) if (p.vehicle === h.id) { p.vehicle = null; p.stance = 'stand'; }
  h.occupants.length = 0;
  h.throttleLocked = true;
  h.health = Math.max(h.health, 100);
  h.speed = 0;
  // As deep as she swims, or on the ground. She goes under and comes up like something that weighs half a ton, and a jetty over her head is no ground.
  const deep = (x: number, z: number): Vec3 => {
    const was = h.position[1], high = Math.max(g.world.groundHeight(x, z, Math.min(LAKE + 0.5, was + 0.8)), RIVER + height(c) - 1.15 + 0.05 * Math.sin(c.tick * 0.17));
    return [x, Math.max(was - 0.09, Math.min(was + 0.09, high)), z];
  };
  if (is === undefined) {
    if (out(c) > DOWN) { m['lake/horse/free'] = c.tick; h.throttleLocked = false; }
    // Until somebody comes she treads water where she is. She stood on the bottom of the lake, and came up a metre at once.
    else { h.position = deep(h.position[0], h.position[2]); h.velocity = [0, 0, 0]; }
    return;
  }
  const to: Vec3 = is === 1 ? b.position : [STALL[0], 0, STALL[1]], dx = to[0] - h.position[0], dz = to[2] - h.position[2], d = Math.hypot(dx, dz), least = is === 1 ? 5.2 : 0.2;
  // As fast as she can and no faster. Whoever wants more gets the rope round his own hands.
  if (is === 1 && b.speed > SWIMS) { if (b.speed > SWIMS + 0.6 && mark(c, 'lake/slow')) c.act(lines.slow); b.speed = SWIMS; }
  const step = Math.min(Math.max(0, d - least), (is === 1 ? SWIMS + 0.6 : 2.2) / 30), x = h.position[0] + (d ? (dx / d) * step : 0), z = h.position[2] + (d ? (dz / d) * step : 0);
  h.position = deep(x, z);
  if (step > 0.004) { const want = Math.atan2(-dx, -dz), turn = Math.atan2(Math.sin(want - h.yaw), Math.cos(want - h.yaw)); h.yaw += turn * 0.08; }
  h.rotation = [0, Math.sin(h.yaw / 2), 0, Math.cos(h.yaw / 2)];
  h.velocity = [(dx / (d || 1)) * step * 30, 0, (dz / (d || 1)) * step * 30];
  if (is === 2 && d < 0.4) { m['lake/horse/free'] = c.tick; h.throttleLocked = false; h.velocity = [0, 0, 0]; }
}
/** Metres a second. */
const SWIMS = 4.4;
/** How far from their middle one can take hold of those who have something around them. */
const ARMS: Record<string, number> = { horse: 1.7, roof: 3 };
/** Metres from his soles down to theirs, at most. From her deck it is 3.5, from the ground beside the shed more than five. */
const HIGH = 4.4;
/** Her rope hangs this far out to whoever stands at the railing of the bank: a hand on the far side of its bars was no hand for him. */
const HALTER = 2.2;

// ---- What floats
/** The door, and the man on it. It waits for somebody, and not for ever. */
function raft(c: C) {
  const g = host(c), { course } = g.world, m = c.counters;
  if (!course) return;
  const i = course.piece('door'), t = age(c), at = where(c, spot('chair'));
  const him = c.person('angler');
  const on = up(c).filter((p) => p.vehicle === null && flat(p.position, at) < 3 && p.position[1] > at[1] - 0.4);
  if (up(c).some((p) => flat(p.position, at) < 7) && mark(c, 'lake/hello')) c.act(lines.aboard);
  if (on.length && t > UP - 4) mark(c, 'lake/ride');
  tide(c, t, on);
  if (t >= UP + 1 && m['lake/ride'] === undefined && t < UP + 2 && since(c, 'lake/at') < UP + 26) course.state.starts[i]++;
  // Somebody is in the water beside it. It turns on the spot for a while, so that one gets back.
  if (m['lake/ride'] !== undefined && t > UP + 1 && t < DOOR.ends - 4 && c.tick % 3 && (m['raft/turns'] ?? 0) < 450 && up(c).some((p) => !on.includes(p) && flat(p.position, at) < 14)) { m['raft/turns'] = (m['raft/turns'] ?? 0) + 1; course.state.starts[i]++; }
  if (since(c, 'lake/jam') > 0 && mark(c, 'lake/slips')) { c.act({ piece: 'door', do: 'then' }); c.act({ setProp: 'save/chair', active: true }); }
  if (since(c, 'lake/jam') > 9 && state(c, spot('chair')) === undefined && mark(c, 'lake/help')) c.act(lines.help);
  if (state(c, spot('chair')) !== undefined) return;
  if (him) { delete g.s.errands.angler; him.position = toWorld(course.pose(i), CHAIR); }
  // One on the roof of the shed has a bolt left. He is as surprised as they are.
  if (!alive(c, spot('roof'))) return;
  if (since(c, 'lake/ride') > 17 && on.length && state(c, spot('roof')) === undefined && mark(c, 'lake/bolt')) {
    const a = spot('roof').at, to: Vec3 = [at[0] + 0.9, at[1] + 0.05, at[2] + 1.1], d = Math.hypot(to[0] - a[0], to[1] - a[1] - 1.4, to[2] - a[2]), k = 46 / d;
    launch(g, 'bolt', [a[0], a[1] + 1.4, a[2]], [(to[0] - a[0]) * k, (to[1] - a[1] - 1.4) * k + 0.8, (to[2] - a[2]) * k], true, 0, 0);
    c.act(cue('lake/bolt'));
  }
  if (since(c, 'lake/bolt') > 1.6 && mark(c, 'lake/sorry')) c.act(lines.sorry);
}
/** She never sinks. A tree costs her paint. */
function keel(c: C) {
  const b = boat(c);
  if (!b) return;
  b.health = Math.max(b.health, 160);
  if (since(c, 'lake/boat') < 0 && up(c).some((p) => p.vehicle === b.id || p.deck === b.id)) { mark(c, 'lake/boat'); }
  fouls(c, b);
  // Whoever has got out pushes her round and off the grass, so that she lies with her nose to the open water.
  if (since(c, 'lake/step') > 0.8 && since(c, 'lake/step') < 9 && !aboard(c).length && !b.occupants.length && flat(b.position, slip) < 14 && height(c) > 2) {
    const turn = Math.atan2(Math.sin(0.35 - b.yaw), Math.cos(0.35 - b.yaw)), dx = slip[0] - b.position[0], dz = slip[2] - b.position[2], d = Math.hypot(dx, dz), step = d ? Math.min(1, 0.03 / d) : 0;
    b.yaw += Math.sign(turn) * Math.min(Math.abs(turn), 0.018);
    b.position[0] += dx * step; b.position[2] += dz * step;
    for (const p of host(c).s.players) if (p.deck === b.id) { p.position[0] += dx * step; p.position[2] += dz * step; }
  }
}
/** The platform is underwater, but its canvas, lamps and four uprights
 * still catch the upper rails. The ground only knows the platform (river-center/park.py). */
function canopy(c: C) {
  const b = boat(c);
  if (!b) return;
  const x = b.position[0] - 455.54, z = b.position[2] - 169;
  if (Math.abs(x) > 10 || Math.abs(z) > 8) return;
  const { depth, nx, nz } = hullContact(b, x, z, 0, 4.72, 3.05);
  if (depth <= 0) return;
  const step = Math.min(depth, 0.6), dx = step * nx, dz = step * nz;
  b.position[0] += dx; b.position[2] += dz; // placed: the hull slides along the covered stage, and whoever is aboard goes with it.
  for (const p of host(c).s.players) if (p.vehicle === b.id || p.deck === b.id) { p.position[0] += dx; p.position[2] += dz; } // placed: the hull slides along the covered stage, and whoever is aboard goes with it.
  const inward = Math.sin(b.yaw) * nx + Math.cos(b.yaw) * nz;
  if (b.speed * inward > 0 && Math.abs(b.speed) > 1.5) b.speed *= 1 - 0.45 * inward * inward;
}
/** Nothing goes the way it should twice. On the second round she picks up one of their tents. */
function fouls(c: C, b: NonNullable<ReturnType<typeof boat>>) {
  const m = c.counters, stern: Vec3 = [b.position[0] + 2.7 * Math.sin(b.yaw), LAKE, b.position[2] + 2.7 * Math.cos(b.yaw)];
  if (c.id === 'horse' && !towed(c) && b.occupants.length && Math.hypot(b.position[0] - SLIP[0], b.position[2] - SLIP[1]) > 30 && mark(c, 'lake/weed')) {
    b.throttleLocked = true;
    for (const a of [cue('lake/fouls'), lines.fouls, { setProp: 'lake/tent', active: true }] as Action[]) c.act(a);
  }
  if (since(c, 'lake/weed') < 0) return;
  const prop = host(c).s.props.find((p) => p.id === 'lake/tent');
  if (prop) prop.position = stern;
  if (b.throttleLocked && (c.used('lake/tent') || since(c, 'lake/weed') > 60 || since(c, 'lake/jam') >= 0)) {
    b.throttleLocked = false;
    m['lake/freed'] = c.tick;
    c.act({ setProp: 'lake/tent', active: false });
    c.act(cue('lake/free'));
    if (c.used('lake/tent')) c.act(lines.freed);
  }
}
/** Metres a second it drifts while somebody sits on its roof, and after that. */
const DRIFTS = 1.7, RUNS = 9;
export const along = busWay;
/** The river has it, and its place is told in every tick: it has no speed of its own. What tyres and springs remember has to go too (CAR.md). It fell and slid on in there
 *  without moving, until it counted as 24 m/s and ran over the men on the pontoon. */
function rests(v: NonNullable<ReturnType<typeof bus>>) { v.velocity = [0, 0, 0]; v.speed = v.driveSpeed = v.slip = 0; delete v.chassis; }
/** Seconds without anybody new in the boat after which the story goes on without the others. */
const LOST = 100;
function adrift(c: C) {
  const g = host(c), m = c.counters, b = boat(c), s = spot('bus');
  let v = bus(c);
  const boated = since(c, 'lake/boat');
  // Everybody is off the trees, or it has been long enough, or nobody finds the next one. Somebody hears a horn.
  if (since(c, 'lake/bus') < 0) {
    if (boated < 0 || !((left(c).length === 0 && !aboard(c).length) || boated > 300 || (!aboard(c).length && Math.min(boated, ...[since(c, 'lake/last')].filter((t) => t >= 0)) > LOST))) return;
    // The river brings another bus if the one on the chain is a wreck. Leave the wreck where it fell.
    if (!v || v.health <= 0) {
      const { x, z, yaw } = along(0, 0);
      c.act({ vehicle: 'bus', at: [x, RIVER + height(c) - FLOATS, z], yaw, tag: 'drift' });
      v = c.vehicle('drift');
      if (!v) return;
    }
    mark(c, 'lake/bus');
    for (const p of g.s.players) if (p.vehicle === v.id) { p.vehicle = null; p.stance = 'stand'; }
    v.occupants.length = 0;
    v.throttleLocked = true;
    v.health = Math.max(v.health, 400);
  }
  if (!v) return;
  // The seats are underwater. Keep the doors shut even at the weir. The crew
  // can still reach the roof by jumping from the boat and taking a hand.
  m['shut/' + v.id] = c.tick + 1;
  if (since(c, 'lake/jam') >= 0) {
    // It lies where the river has put it down.
    rests(v);
    drift(c, v, b, LONG);
    carries(v, riders(c, v));
    return;
  }
  // Whoever has fallen off her just now is waited for: they hold her line, and the bus drags over the lawn. Half a minute, then nobody can hold it any longer.
  const swims = b !== undefined && since(c, 'lake/stood') >= 0 && since(c, 'lake/stood') < 30 && g.s.players.some((p) => p.health > 0 && p.vehicle === null && p.deck === undefined && p.position[1] < RIVER + height(c) + 0.3 && flat(p.position, b.position) < 16);
  const off = state(c, s) !== undefined, last = m['lake/way'] ?? 0, held = !off && (m['work/save/bus'] ?? 0) > 0;
  const now = (m['lake/way'] = Math.min(LONG, last + (off || last > LONG - 95 ? Math.min(RUNS, DRIFTS + 0.02 * (m['lake/fast'] = (m['lake/fast'] ?? 0) + 1)) : held || swims ? 0.8 : DRIFTS + 0.45 * ropes(c)) / 30)), to = along(now, swings(c));
  const y = RIVER + height(c) - FLOATS + 0.07 * Math.sin(c.tick * 0.05), yaw = to.yaw;
  // Somebody up there has her rope in his hands as soon as she is near enough.
  const roof = riders(c, v), on = roof.length > 0 || g.s.players.some((p) => p.deck === b?.id);
  if (on) m['lake/stood'] = c.tick;
  // They catch it as well when somebody comes near slowly and is still at the wheel. Whoever wants to get away only has to give throttle.
  if (on || swims || (b?.occupants.length && Math.abs(b.speed) < 3.2)) m['lake/line'] = c.tick;
  else if (b?.occupants.length) m['lake/line'] = -1000;
  const tied = !off && b && Math.hypot(b.position[0] - v.position[0], b.position[2] - v.position[2]) < REACH + (ropes(c) ? 3 : 0) && since(c, 'lake/line') >= 0 && since(c, 'lake/line') < 2;
  if (tied) {
    // She goes where it goes, and round when it goes round. Otherwise its tail sweeps her away just when one has cut the last rope.
    const by = yaw - v.yaw, s = Math.sin(by), k = Math.cos(by), goes = (at: number[]) => { const dx = at[0] - v.position[0], dz = at[2] - v.position[2]; at[0] = to.x + dx * k + dz * s; at[2] = to.z - dx * s + dz * k; };
    // And whoever holds her line up there pulls her in, half a metre a second, until she lies alongside, and to the nearest rope as long as there is one.
    const x = b.position[0] - v.position[0], z = b.position[2] - v.position[2], e = Math.cos(v.yaw), f = Math.sin(v.yaw), u = x * e - z * f, w = x * f + z * e, most = 0.5 / 30, knot = pulled(c, w), along = knot ?? Math.max(-4.6, Math.min(4.6, w));
    const du = Math.max(-most, Math.min(most, Math.sign(u) * Math.min(Math.abs(u), ALONGSIDE) - u)), dw = Math.max(-most, Math.min(most, along - w)), pull = [du * e + dw * f, dw * e - du * f];
    for (const at of [b.position, ...g.s.players.flatMap((p) => (p.deck === b.id ? [p.position] : []))]) { at[0] += pull[0]; at[2] += pull[1]; }
    // Round until she lies along it, bow or stern first, whichever is less. The deck turns, and those on it with it.
    const askew = 0.5 * Math.atan2(Math.sin(2 * (v.yaw - b.yaw)), Math.cos(2 * (v.yaw - b.yaw))), swing = Math.max(-0.35 / 30, Math.min(0.35 / 30, askew)), i = Math.cos(swing), j = Math.sin(swing);
    // placed: the deck he stands on turns, and he with it.
    for (const p of g.s.players) if (p.deck === b.id) { const dx = p.position[0] - b.position[0], dz = p.position[2] - b.position[2]; p.position[0] = b.position[0] + dx * i + dz * j; p.position[2] = b.position[2] - dx * j + dz * i; }
    goes(b.position);
    b.yaw += by + swing;
    b.rotation = [0, Math.sin(b.yaw / 2), 0, Math.cos(b.yaw / 2)];
    for (const p of g.s.players) if (p.deck === b.id) goes(p.position);
  }
  v.position = [to.x, y, to.z];
  rests(v);
  v.yaw = yaw;
  const roll = 0.05 * Math.sin(c.tick * 0.037), h = yaw / 2;
  v.rotation = [Math.sin(roll) * Math.cos(h), Math.sin(h), -Math.sin(roll) * Math.sin(h), Math.cos(h)];
  drift(c, v, b, now);
  carries(v, roof);
  aside(c, v, roof);
  if (now >= LONG - 0.05 && mark(c, 'lake/jam')) {
    c.act(cue('lake/jam'));
    c.act(lines.jam);
    // The chase ends even if nobody took their hands. They stay on the roof.
    if (!off) c.act({ setProp: 'save/bus', active: false });
  }
}
/** A few who swim, each to the nearest thing he can stand on. Nobody chases them. */
function swim(c: C) {
  const g = host(c), a = g.s.army, v = a.view, n0 = crew.length - EDGE - SWIMMERS.length, t = since(c, 'lake/at');
  SWIMMERS.forEach(({ from, to, starts }, k) => {
    const i = slot(c, n0 + k);
    if (i < 0 || a.hp[i] <= 0) return;
    keep(c, i);
    if (height(c) < 1.2 && since(c, 'lake/jam') < 0) { v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4); return; }
    const dx = to[0] - v.x[i], dz = to[1] - v.z[i], d = Math.hypot(dx, dz), wade = v.water[i] === 0;
    if (d < 0.3 || t < starts) { gesture(g, i, null); v.anim[i] = code(d < 0.3 ? 'kneel' : 'cower'); return; }
    // Three strokes and a rest.
    const pace = wade ? 1.1 : 0.55 + 0.35 * Math.max(0, Math.sin(c.tick * 0.07 + k)), x = v.x[i] + (dx / d) * (pace / 30), z = v.z[i] + (dz / d) * (pace / 30);
    v.x[i] = x; v.z[i] = z;
    if (wade) v.y[i] = g.world.groundHeight(x, z, v.y[i] + 0.5);
    if (c.tick % 6 === 0) v.yaw[i] = Math.atan2(-dx, -dz);
    v.anim[i] = code('walk');
    v.phase[i] = (v.phase[i] + 0.02) % 1;
    // With his arms, until there is ground under him.
    gesture(g, i, wade ? null : 'swim', { yaw: v.yaw[i] });
    void from;
  });
}

/** The door, the boat, the bus. */
const ACTS = ['tide', 'lake', 'horse', 'drift'];
/**
 * Not everybody wants to be helped. A few on the timber bridge want the boat, and they still have their bolts. They cannot
 * leave it: they stay on the planks, wherever they would like to go. When the bus comes by they have a better idea.
 */
function holdouts(c: C) {
  const g = host(c), a = g.s.army, v = a.view, m = c.counters, b = boat(c), h = bus(c);
  // They have stood there since before the water, marooned.ts. Only whoever begins here has them put there.
  const n = bridgeSize(c);
  if (mark(c, 'lake/holds') && g.s.army.groups.indexOf('holdouts') < 0) for (let k = 0; k < n; k++) c.act({ spawn: { unit: HOLDS[k], at: [berthOf(k, n)[0], g.world.groundHeight(berthOf(k, n)[0], DECK.from[1], DECK.y + 0.5), DECK.from[1]], pose: 'guard', wakes: 'hurt', fixed: true, group: 'holdouts', contingent: 'redBoar' } });
  const group = a.groups.indexOf('holdouts'), men: number[] = [];
  if (group >= 0) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.group[i] === group) men.push(i);
  if (!men.length || !b) return;
  if (since(c, 'lake/boat') > 4 && Math.hypot(b.position[0] - 433, b.position[2] - 187) < 46 && mark(c, 'lake/ours')) { relieve(c); c.act({ group: 'holdouts', pose: 'join' }); c.act(cue('lake/ours')); c.act(lines.ours); }
  if (since(c, 'lake/ours') < 0) { waits(c); return; }
  // The bus. It passes so close that nobody has to be told.
  if (since(c, 'lake/bus') >= 0 && h && since(c, 'lake/jump') < 0 && Math.hypot(h.position[0] - 440, h.position[2] - 190) < 13 && mark(c, 'lake/jump')) { c.act(cue('lake/jump')); c.act(lines.jump); }
  const t = since(c, 'lake/jump'), up = g.s.players.filter((p) => p.health > 0);
  // Once the bus is on its way they look out for that. They shoot at whoever comes close, and leave the others to those on the pontoon.
  const watch = t < 0 && since(c, 'lake/bus') >= 0 && !up.some((p) => Math.hypot(p.position[0] - 433, p.position[2] - 187) < 30);
  if (t < 0) risen(c);
  men.forEach((i, n) => {
    if (t < 0) {
      if (watch) keep(c, i);
      else if (archer(c, i)) void 0;
      else if (a.passive[i]) pose(g, i, 'join');
      // Each keeps his own metre of it, or they would all stand at the end that is nearest to somebody.
      const room = (DECK.to[0] - DECK.from[0]) / men.length, own = DECK.from[0] + room * (n + 0.5), x = Math.max(own - room * 0.3, Math.min(own + room * 0.3, v.x[i]));
      // The rails run 58 cm south over the length of the bridge. Keep both
      // shoulders inside the planks even at the ends of the firing line.
      const nextX = v.x[i] + Math.max(-0.25, Math.min(0.25, x - v.x[i]));
      const centre = 186.5 + (nextX - DECK.from[0]) * 0.046;
      const north = Math.max(centre, DECK.from[1]) - 0.45, south = Math.min(centre, DECK.from[1]) + 0.45;
      const z = Math.fround(Math.max(north, Math.min(south, v.z[i])));
      if (v.water[i] || v.x[i] !== x || v.z[i] !== z || v.y[i] < DECK.y - 0.5) {
        v.x[i] = nextX; v.z[i] = z; v.y[i] = g.world.groundHeight(nextX, z, -38.4); v.water[i] = 0;
        // There is no way on. He stands and looks across, he does not run against nothing.
        if (v.anim[i] === code('run') || v.anim[i] === code('walk')) v.anim[i] = code('brace');
      }
      return;
    }
    // It breaks the jam, and whoever sat on it or still stands on the planks goes with the river. Out of sight he is just gone.
    if (!h || since(c, 'lake/jam') >= 0) { if (h && up.some((p) => flat(p.position, h.position) < 60 || Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 160)) wound(g, i, 9999, [2 * Math.sin(n * 2.4), 2, 2 * Math.cos(n * 2.4)], 'fall'); else g.runtime.retire(v.id[i]); return; }
    keep(c, i);
    // One after the other, over the rail and onto the roof.
    const s = Math.sin(h.yaw), k = Math.cos(h.yaw), u = n % 2 ? 0.55 : -0.55, w = -4.4 + 0.55 * n, to: Vec3 = [h.position[0] + u * k + w * s, h.position[1] + 3.1, h.position[2] - u * s + w * k], go = Math.max(0, Math.min(1, (t - Math.min(0.22, 1.8 / men.length) * n) / 0.8));
    if (go <= 0) return;
    // For the last ones it is past already. They stay where they are and look after it: nobody jumps fifteen metres.
    if (m['lake/left/' + v.id[i]] === undefined) m['lake/left/' + v.id[i]] = Math.hypot(to[0] - v.x[i], to[2] - v.z[i]) > 9 ? 1 : 0;
    if (m['lake/left/' + v.id[i]]) { v.yaw[i] = Math.atan2(v.x[i] - h.position[0], v.z[i] - h.position[2]); v.anim[i] = code('kneel'); return; }
    if (go >= 1) { put(c, i, to, h.yaw + n, n % 3 ? 'kneel' : 'cheer'); return; }
    put(c, i, [v.x[i] + (to[0] - v.x[i]) * go * 0.3, v.y[i] + (to[1] + Math.sin(go * Math.PI) - v.y[i]) * go * 0.4, v.z[i] + (to[2] - v.z[i]) * go * 0.3], Math.atan2(v.x[i] - to[0], v.z[i] - to[2]), 'run');
  });
}
/** Nobody on dry ground is an enemy any more. Those on the planks are. */
export function truce(c: C) {
  const no = (name: string) => host(c).s.army.groups.indexOf(name), ours = since(c, 'lake/ours') >= 0 && since(c, 'lake/jump') < 0;
  calm(c, [no('holdouts'), no('pontoon'), ...(believes(c) ? [no('believer')] : [])], ours || believes(c) || shoots(c));
}
export function lake(c: C) {
  const g = host(c), m = c.counters;
  // A screen that comes later, and a save that is older, have the ground without it.
  if (since(c, 'lake/at') >= 0 && c.tick % 30 === 0 && g.world.ground && !wet(g.world.ground)) spread(g.world.ground);
  if (!ACTS.includes(c.id)) { if (since(c, 'lake/at') >= 0 && since(c, 'lake/men') >= 0) people(c); return; }
  if (m['lake/at'] === undefined) { if (g.world.ground) spread(g.world.ground); begin(c); }
  // The group spawns in crew order. A dead first member still owns slot zero of that group.
  if (m['lake/men'] === undefined || m['lake/men'] < 0) {
    const a = g.s.army;
    m['lake/men'] = a.group.indexOf(a.groups.indexOf('lake'));
  }
  // In steps, because every change goes to every screen.
  const now = height(c), was = m['lake/level'] ?? 0;
  if (Math.abs(now - was) > 0.02 || (now !== was && (now === 0 || now === RISE))) { m['lake/level'] = now; c.act({ flood: level(now) }); }
  raft(c);
  keel(c);
  hands(c);
  adrift(c);
  canopy(c);
  people(c);
  swim(c);
  holdouts(c);
  ready(c);
  reins(c);
  // It hurts nobody any more. Cold, that is all.
  if (since(c, 'lake/jam') >= 0 && state(c, spot('chair')) === 2 && !aboard(c).length) mark(c, 'lake/all');
  if (out(c) > DOWN + 1.5 && mark(c, 'lake/over')) {
    c.act({ flood: { ...closed, frontZ: closed.endZ + 4.5, drawdown: 0, crest: 0 } });
    c.act(cue('lake/gone'));
    for (const s of spots) if (c.prop('save/' + s.id)?.active) c.act({ setProp: 'save/' + s.id, active: false });
  }
}

/** The first of them are on the grass, and nobody is in the boat. */
export const landed = (c: C) => since(c, 'lake/step') >= 0 && !aboard(c).length;
/** Where the arrow points: at the water line, because whoever swims has his feet two metres below it. */
export function heading(c: C): Vec3 | null {
  const g = host(c), at = point(c), me = lead(c), w = g.world;
  // The beacon is evaluated on entry, before the first beat of the second trip.
  if (g.s.objective?.id === 'horse' && !needsTow(c)) g.s.objective.goal = 'Bring them ashore';
  // Over a lawn it lies on the water and still within reach of legs that stand on the grass. Somebody else may be wading there.
  const afloat = ([x, y, z]: Vec3): Vec3 => { const ground = w.groundHeight(x, z, LAKE + 0.3); return [x, ground > LAKE - 2.4 ? Math.min(y, ground + 1.65) : y, z]; };
  // From the hull, not from the seat: with her side against a wall the one at the wheel leans out over it.
  const hull = me && me.vehicle !== null && boat(c)?.id === me.vehicle ? boat(c)!.position : null;
  if (at && hull) { const [x, z] = sail([hull[0], hull[2]], [at[0], at[2]]); return afloat([x, at[1], z]); }
  if (!at || !me || me.vehicle !== null || me.deck !== undefined) return at && at[1] < LAKE + 1.5 ? afloat(at) : at;
  if (at[1] > LAKE + 1.5) return at;
  return [at[0], Math.min(at[1], w.groundHeight(at[0], at[2], LAKE + 0.3) + 1.5), at[2]];
}
/** Whom the arrow is for: who is at the wheel, or on her deck, or nearest to her. */
function lead(c: C): PlayerState | undefined {
  const b = boat(c), all = up(c);
  if (!b || since(c, 'lake/boat') < 0) return all[0];
  const far = (p: PlayerState) => (p.vehicle === b.id ? (b.occupants[0] === p.id ? -2 : 0) : p.deck === b.id ? -1 : flat(p.position, b.position));
  return all.sort((p, q) => far(p) - far(q))[0];
}
function point(c: C): Vec3 | null {
  const g = host(c), b = boat(c), me: PlayerState | undefined = lead(c), { course } = g.world;
  if (!me || !b || !course || drained(c)) return null;
  const t = age(c), raftAt = door(t), last = spot('bus'), chair = spot('chair'), ebbs = since(c, 'lake/jam') >= 0;
  if (since(c, 'lake/boat') < 0 && flat(me.position, b.position) > 5) {
    // Whoever has fallen in is shown the way back onto it, and not a boat at the far end of the lake.
    const back = c.counters['lake/ride'] === undefined || flat(me.position, raftAt) < 16;
    // Whoever stands on it has nothing to do but stay on it, and the middle is the best place for that.
    const rides = flat(me.position, raftAt) < 3 && me.position[1] > raftAt[1] - 0.4;
    return (rides && t < DOOR.ends) || (t < DOOR.ends - 6 && back) ? raftAt : [...b.position];
  }
  const adrift = since(c, 'lake/bus') >= 0, next = ebbs ? (state(c, chair) === undefined && alive(c, chair) && height(c) > 1.1 ? chair : undefined) : adrift ? (state(c, last) === undefined && busPassengers(c) > 0 ? last : undefined) : left(c)[0];
  if (b.throttleLocked) return flat(me.position, b.position) > 5 || me.vehicle !== null ? [...b.position] : host(c).s.props.find((p) => p.id === 'lake/tent')?.position ?? null;
  const full = towed(c) || heads(c) > 0 && (!next || heads(c) + seats(c, next) > ROOM), tied = adrift && !ebbs && ropes(c) > 0, to = full ? slip : tied ? end(c) : next && where(c, next);
  // On her deck one waits until they have pulled her there. Whoever walks towards the rope walks into the lake.
  if (tied && !full && me.deck === b.id && flat(to!, b.position) < REACH + 3) return flat(to!, me.position) < 4 ? to! : [...b.position];
  // Nobody at the wheel, and nobody within reach who needs a hand: there is the boat. Beside her it is quiet.
  if (to && !b.occupants.length && !(full ? flat(slip, b.position) < 12 : flat(to, b.position) < REACH && me.deck === b.id)) return flat(me.position, b.position) > 2.4 ? [...b.position] : ebbs || flat(to, b.position) > 62 ? to : null;
  if (!to || !next) return to ?? null;
  if (full) return slip;
  // They get out one after the other, and she waits for the last.
  if (heads(c) && since(c, 'lake/step') >= 0 && since(c, 'lake/step') < 2) return slip;
  // At the man on the ridge, and not in the shed under him.
  return adrift ? to : [to[0], Math.max(LAKE + 0.4, to[1]), to[2]];
}
