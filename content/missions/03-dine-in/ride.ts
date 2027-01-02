import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { along as onCourse, type Course, type CourseDef, type Key } from '../../../src/shared/course.ts';
import { start as onLine } from '../../../src/shared/stunts.ts';
import { Button as B, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { stepTo, turnTo } from '../../../src/sim/lure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { enter, exit } from '../../../src/sim/vehicles.ts';
import { hurt, launch, wound } from '../../../src/sim/combat.ts';
import { TOSS_GRAVITY, tossFrom } from '../../../src/shared/toss.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, bay, delivery, washYaw, way } from './places.ts';
import { fromAfar } from '../../../src/sim/entrance.ts';
import { alive, flat } from './table.ts';
import { lines } from './lines.ts';
import { answers } from './soaped.ts';

// Her van is full of children, and the riders go after anything with a light on it. So somebody drives the other way with the
// brightest thing in town on the roof. West under the interstate, along the shops, and into a car wash nobody has switched
// off. The belt takes the car, the foam takes the sight, and that is the trick: get out, and the light goes on without you.
// All memory is in the saved counters.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const TAG = 'delivery', SERGEANT = UNITS.indexOf('sergeant');
/** Seconds on the belt: the brushes, from when the doors open again, the far end, and where it stops at last. */
export const BELT = { foam: 2.6, idea: 9, out: 29, gone: 38, ends: 52 };
/** Where the belt picks it up, in metres along the bay. */
const FROM = -7.5;
/** Along the bay, across it and up. A piece moves in the metres of the world, whichever way it looks. */
const go = (along: number, across: number, up: number): Vec3 => { const o = bay(0), p = bay(along, across, up); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; };
const keys: Key[] = [
  { t: 0.9, move: go(0.4, 0, 0.02), ease: 'slam' }, { t: 4.2, move: go(3.6, 0, 0.27), ease: 'linear' },
  // Two brushes from the sides, then the one from above that shakes it.
  { t: 11, move: go(6.4, 0.03, 0.27), turn: [0, 0.012, 0.01], ease: 'linear' }, { t: 13, move: go(7.1, -0.03, 0.27), turn: [0.004, -0.012, -0.012], ease: 'linear' }, { t: 16, move: go(8.2, 0.02, 0.27), turn: [-0.004, 0.008, 0.01], ease: 'linear' },
  { t: BELT.out, move: go(13.8, 0, 0.24), ease: 'linear' },
  // Off the belt it does what an automatic does when nobody has a foot on the brake.
  { t: 33, move: go(17.5, 0, 0.12), ease: 'linear' }, { t: 40, move: go(30, 0.4, 0.09), turn: [0, 0.02, 0], ease: 'linear' }, { t: BELT.ends, move: go(52, 0.8, 0.55), turn: [0, 0.02, 0], ease: 'linear' },
];
/** Joined to the course of the mission. */
export const belt = {
  piece: {
    id: 'belt', vehicle: TAG, aboard: 'seats', at: bay(FROM, 0, -0.33), yaw: washYaw, blocks: [], keys,
    cues: [
      { t: 0.7, what: 'hit', at: [0, 0.2, 1], energy: 0.45 }, { t: 3, what: 'creak', at: [0, 1.2, -2], energy: 0.4 }, { t: 7, what: 'hit', at: [-0.9, 0.9, 0], energy: 0.3 }, { t: 11, what: 'hit', at: [0.9, 0.9, 0], energy: 0.3 },
      // These are quiet: what makes a noise from here on is somebody.
      { t: 13, what: 'creak', at: [0, 1.4, 0], energy: 0.34 }, { t: 18, what: 'creak', at: [0, 1.4, 1], energy: 0.34 }, { t: BELT.out, what: 'hit', at: [0, 0.2, 1], energy: 0.34 },
    ],
  } satisfies NonNullable<CourseDef['pieces']>[number],
  /** They keep their seats: driver, beside him, and the two behind. */
  line: { id: 'seats', on: 'belt', kind: 'squeeze' as const, out: [0, 1] as [number, number], points: [[-0.42, 0.3, -0.3], [0.42, 0.3, -0.3], [0.42, 0.3, 0.6], [-0.42, 0.3, 0.6]] as Vec3[], speed: 0.01 },
};

/** The sign is out. */
export const dark = (c: C) => c.counters['light/out'] !== undefined && c.counters['light/on'] === undefined;
/** Somebody sits in it and it goes. Whoever rolls out in a wreck rides no more: he climbs out when it stands (sim/bed.ts). */
export const boarded = (c: C) => { const v = c.vehicle(TAG); return !!v && v.health > 0 && v.occupants.length > 0; };
export const inWash = (c: C) => since(c, 'wash/in');
const seat = (c: C, p: PlayerState) => { const line = (host(c).world.course as Course).def.lines!.findIndex((l) => l.id === 'seats'); return p.stunt?.kind === 'squeeze' && p.stunt.on === line; };
const inside = (c: C) => alive(c).filter((p) => seat(c, p));
/** Metres along the bay and across it. */
export function along([x, , z]: Vec3): [along: number, across: number] {
  const o = bay(0), u = bay(1), n = bay(0, 1);
  return [(x - o[0]) * (u[0] - o[0]) + (z - o[2]) * (u[2] - o[2]), (x - o[0]) * (n[0] - o[0]) + (z - o[2]) * (n[2] - o[2])];
}

/** Somebody stands at it and tries the door. */
export const tries = (c: C, v: { position: readonly number[] }) => alive(c).some((p) => p.vehicle === null && Math.hypot(p.position[0] - v.position[0], p.position[2] - v.position[2]) < 3.4 && ((p.motion?.buttons ?? 0) & B.use) > 0);
/** Until she hands over the key it is a parked car. */
export function locked(c: C) {
  const v = c.vehicle(TAG), g = host(c);
  // Nobody sets fire to it while it is just a parked car.
  if (v && !boarded(c) && c.counters['ride/on'] === undefined) v.health = 350;
  // The family's car has had a flat battery since noon. Nobody sits in there and waits for it.
  const dead = c.vehicle('wagon');
  // Shut: nobody is offered to get in, and nobody is put out again on the other side of it.
  if (dead) c.counters['shut/' + dead.id] = c.tick + 2;
  for (const p of g.s.players) if (dead && p.vehicle === dead.id) exit(g, p);
  if (!v || ['ride', 'wash', 'hide', 'home'].includes(c.id) || c.counters['van/go'] !== undefined) return;
  c.counters['shut/' + v.id] = c.tick + 2;
  for (const p of g.s.players) if (p.vehicle === v.id) exit(g, p);
  if (tries(c, v) && mark(c, 'said/locked')) c.act(cue('delivery/locked'));
}

export const slotsOf = (c: C, group: string) => { const a = host(c).s.army, k = a.groups.indexOf(group), out: number[] = []; if (k >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i); return out; };
/** One man, one step nearer. He looks at `look` when he is there. */
export function walk(c: C, i: number, to: Vec3, pace: number, look: Vec3, does: number = anim.idle) {
  const g = host(c), a = g.s.army, v = a.view, far = flat([v.x[i], 0, v.z[i]], to);
  if (v.pose[i] !== 8) pose(g, i, 'patrol');
  a.passive[i] = a.calm[i] = 1;
  a.stun[i] = a.vx[i] = a.vz[i] = 0;
  const move = far > 0.4 ? (pace > 3 ? anim.run : anim.walk) : does;
  if (v.anim[i] !== move) { v.anim[i] = move; v.phase[i] = 0; }
  // A horse comes round before it goes there: it used to spin a quarter of a circle in five steps.
  const off = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]) - v.yaw[i], astern = v.flags[i] & 8 && far > 1.5 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > 0.6;
  if (far > 0.4 && astern) { turnTo(g, i, v.yaw[i] + off, 0.1); v.phase[i] = (v.phase[i] + 0.03) % 1; }
  else if (far > 0.4) { stepTo(g, i, to, pace / 30, i); v.phase[i] = (v.phase[i] + (0.6 + pace * 0.2) / 30) % 1; } else turnTo(g, i, Math.atan2(v.x[i] - look[0], v.z[i] - look[2]), 0.12);
  return far;
}
/** Two outposts, one on either side of the road, a good way ahead of the light: beyond the interstate's near side, and by the last shops. */
const POSTS: readonly (readonly Vec3[])[] = [[[2634, -32, -403], [2630, -32, -422], [2640, -32, -399]], [[2442, -30, -398], [2438, -30, -420], [2447, -30, -395]],
  // Whoever has got rid of all of them on foot, beside the car: one more, just before the narrow place.
  [[2420, -30, -396]]];
/** Under the interstate the road stands under water. A horse does not gallop into that. */
const FORD = [2518, 2552], /** Here the road goes in between the wall and the pumps. */ NARROW = 2380;
/** What a lance does through an open window, and metres from the car within which it gets there. */
const LANCE = 9, REACHES = 4.4, /** From the middle of the car to the middle of the horse: half a car, half a horse with his knees, and a metre between them. */ BESIDE = 2.7, /** Seconds between two blows, whoever strikes: alone, and with friends. */ TURN = [2.2, 1.2], /** Ticks he holds the lance drawn back before it comes: time enough to steer away. */ DRAWN = 32, /** Whoever has no more than this left has the door hit instead. */ SPARED = 30;
/** Riders and pikes on the way, by the point of the way that has just been passed. */
function pursuit(c: C, leg: number) {
  const on = (k: number, key: string, ...what: Action[]) => { if (leg >= k && mark(c, 'chase/' + key)) for (const a of what) c.act(a); };
  // Under the interstate they have closed one half of the road. The other one is wet.
  on(2, 'pikes', { spawn: { unit: 'spearman', at: [2536, -31.4, -426], count: 4, group: 'gate', pose: 'guard', fixed: true, yaw: -Math.PI / 2, contingent: 'redBoar' } }, cue('ride/gate'));
}
// By the time the delivery car starts, a friend beside it already sees the
// first bend. Put the riders there when the lane opens. Direct starts in
// the car use the same post once, further down the street if it is watched.
export const firstPost = (c: C) => posts(c, 0);
function posts(c: C, k: number) {
  if (!mark(c, 'posts/' + k)) return;
  for (const post of POSTS[k].slice(0, c.players.length > 2 ? 3 : 2)) {
    const at = fromAfar(host(c), post, [post[0] + 10, post[1], post[2]]);
    c.act({ spawn: { unit: 'cavalry', at, group: 'hounds', contingent: 'orsola', pose: 'guard', fixed: true, yaw: Math.PI / 2 } });
  }
}
/** Metres a second at which they ride on while the light comes up behind them: slowly as long as it is far, and nearly as fast as the car once it is there. */
const comes = (car: number, ahead: number) => Math.max(3, Math.min(9.5, car - Math.max(3.5, ahead / 4)));
/**
 * They ride beside the light, not after it: they set off ahead of it, let it come up, and have it between them. From there it is
 * their own ride, only that the horses keep up. One hooks the mirror, then the lances come in at the window. What helps: steer
 * away from him or into him, a bottle, the ford. In the dark they have nobody any more.
 */
function hunt(c: C, v: NonNullable<ReturnType<C['vehicle']>>) {
  const g = host(c), a = g.s.army, b = a.view, { counters: n } = c, sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), now = Math.abs(v.speed);
  // One of them on each side of the car. The others stay behind and wait for a place: two horses in one place get in each other's way.
  const near = slotsOf(c, 'hounds').filter((i) => n['hound/' + b.id[i]] !== undefined && !a.dazed[i]).sort((i, j) => Math.hypot(b.x[i] - v.position[0], b.z[i] - v.position[2]) - Math.hypot(b.x[j] - v.position[0], b.z[j] - v.position[2])), beside = new Set<number>();
  if (now > 4 && n['light/on'] !== undefined && v.position[0] > 2470 && !slotsOf(c, 'hounds').length && n['posts/2'] === undefined) { posts(c, 2); c.act(cue('ride/horn2')); }
  const sideOf = (i: number) => ((b.x[i] - v.position[0]) * cos - (b.z[i] - v.position[2]) * sin < 0 ? -1 : 1), taken = new Set<number>(), rows: Record<number, number> = { [-1]: 0, 1: 0 };
  for (const i of near) if (!taken.has(sideOf(i))) { taken.add(sideOf(i)); beside.add(i); }
  for (const [k, i] of slotsOf(c, 'hounds').entries()) {
    const id = 'hound/' + b.id[i];
    const dx = b.x[i] - v.position[0], dz = b.z[i] - v.position[2], ahead = -dx * sin - dz * cos, side = dx * cos - dz * sin, off = Math.hypot(dx, dz), here = side < 0 ? -1 : 1,
      // Behind the car whoever waits goes over to the side on which nobody rides.
      own = !beside.has(i) && ahead < -6 && taken.has(here) && !taken.has(-here) ? -here : here;
    if (n[id + '/out'] !== undefined) continue;
    // He has seen the light come, turned his horse, and rides along the road until it is level with him.
    if (n[id] === undefined) {
      if (b.pose[i] === 7) continue;
      if (n[id + '/off'] === undefined) { if (ahead > (n['light/on'] === undefined ? 50 : n['posts/2'] !== undefined ? 18 : since(c, 'light/on') > 4 ? 90 : 30) || since(c, 'ride/on') < 2) continue; mark(c, id + '/off'); if (mark(c, 'ride/horn') || (n['light/on'] !== undefined && mark(c, 'ride/horn2/at'))) c.act(cue(n['light/on'] === undefined ? 'ride/horn' : 'ride/horn2')); }
      // A car that stands is not ridden along with. They come to it at a trot, and whoever is still looking for the door hears them.
      if (now < 4 && ahead > 12 && since(c, id + '/off') < 14) { walk(c, i, v.position, 6, v.position, anim.mountedCharge); continue; }
      if (now >= 4 && ahead > 2.5 && since(c, id + '/off') < 14) { walk(c, i, [b.x[i] - 12, b.y[i], b.z[i] + Math.max(-4, Math.min(4, v.position[2] + own * -(3.4 + 2.2 * Math.min(1, rows[own]++ + (taken.has(own) ? 1 : 0))) - b.z[i]))], since(c, id + '/off') < 1.2 || n['light/on'] !== undefined ? 4 : comes(now, ahead), v.position, anim.brace); b.anim[i] = anim.mountedCharge; continue; }
      mark(c, id);
      a.passive[i] = a.calm[i] = 0;
      pose(g, i, 'join');
    }
    if (a.dazed[i]) { a.wind[i] = 0; continue; }
    // The narrow place. One of them does not get his horse round, the other sees that and lets it be.
    if (v.position[0] < NARROW) {
      mark(c, id + '/out');
      a.wind[i] = 0;
      if (off < 12 && mark(c, 'ride/falls')) { wound(g, i, 999, [-sin * 5, 3, -cos * 5], 'vehicle'); c.act(cue('ride/falls')); }
      else pose(g, i, 'flee');
      continue;
    }
    const wet = b.x[i] > FORD[0] && b.x[i] < FORD[1];
    if (wet && mark(c, id + '/wet') && mark(c, 'ride/ford')) c.act(cue('ride/ford'));
    // Level with the window, an arm's length off. After a blow he falls back a little and comes up again.
    const back = since(c, id + '/blow'), rests = back >= 0 && back < 1.6, want = !beside.has(i) ? -9 - k * 3 : rests ? -4 : -0.4, need = want - ahead;
    if (now > 4 && off < 60) {
      const pace = Math.max(0, Math.min(wet ? 4 : now + 5, now + need * 1.2)), held = n[id + '/drawn'] !== undefined && a.wind[i] > 0,
        // With the lance drawn back he rides straight on. Whoever steers away from him now is out of its reach.
        [fx, fz] = held ? [-Math.sin(n[id + '/yaw']), -Math.cos(n[id + '/yaw'])] : [0, 0], x = held ? b.x[i] + fx * 9 : v.position[0] - sin * want + cos * own * BESIDE, z = held ? b.z[i] + fz * 9 : v.position[2] - cos * want - sin * own * BESIDE, far = Math.hypot(x - b.x[i], z - b.z[i]);
      if (far > 0.05) {
        // Where he wants to be. Whether his horse gets there, past posts, walls and the car, the engine says.
        // In the water only from where he was: his own charge has taken him on already, and beside the car he came through as if it were dry.
        const step = Math.min(1, pace / 30 / far), wades = wet && n[id + '/x'] !== undefined, from = wades ? n[id + '/x'] : b.x[i], at = wades ? n[id + '/z'] : b.z[i], X = from + (x - from) * step, Z = at + (z - at) * step;
        [b.x[i], b.y[i], b.z[i]] = [X, g.world.groundHeight(X, Z, b.y[i] + 0.6), Z];
      }
      if (off < 9) b.yaw[i] = v.yaw;
      a.orders[i] = 0;
    }
    if (wet) { a.wind[i] = 0; [n[id + '/x'], n[id + '/z']] = [b.x[i], b.z[i]]; continue; }
    // The engine's lance goes where the car was when he drew it back. This one goes with it.
    if (!a.wind[i] || !boarded(c)) continue;
    if (rests || !beside.has(i)) { a.wind[i] = 0; delete n[id + '/drawn']; continue; }
    if (n[id + '/drawn'] === undefined) { a.wind[i] = a.windup[i] = DRAWN; mark(c, id + '/drawn'); n[id + '/yaw'] = v.yaw; }
    if (a.wind[i] > 2) continue;
    a.wind[i] = 0;
    delete n[id + '/drawn'];
    for (const j of near) if (!a.wind[j]) a.delay[j] = Math.max(a.delay[j], Math.round(TURN[c.players.length > 1 ? 1 : 0] * 30));
    a.delay[i] = Math.max(a.delay[i], 48);
    n[id + '/blow'] = c.tick;
    if (off > REACHES) { c.act(cue('ride/misses')); continue; }
    if (mark(c, 'mirror/' + own)) { v.speed *= 0.72; v.health = Math.max(1, v.health - 15); c.act(cue(own < 0 ? 'mirror/left' : 'mirror/right')); continue; }
    const aboard = c.players.map((q, j) => ({ q, j })).filter(({ q }) => q.health > SPARED && q.vehicle === v.id), who = aboard[(c.tick + k) % Math.max(1, aboard.length)];
    if (who) { hurt(g, g.s.players[who.j], LANCE, [b.x[i], b.y[i] + 1.6, b.z[i]], true); c.act(cue('ride/lance')); }
    else { v.health = Math.max(1, v.health - 15); c.act(cue('ride/door')); }
  }
}
/** Everybody who can still run runs after her two rear lamps, until there is a better light. */
function crowd(c: C) {
  const g = host(c), a = g.s.army, b = a.view, { counters: n } = c, v = c.vehicle(TAG)!, her = c.vehicle('van');
  mark(c, 'crowd');
  // Late ones too: whoever comes out of the house or round a corner sees everybody else run.
  if (c.tick % 10 === 0 && inWash(c) < 0) {
    let k = a.groups.indexOf('crowd');
    if (k < 0) k = a.groups.push('crowd') - 1;
    for (let i = 0; i < b.count; i++) if (a.hp[i] > 0 && !a.boss[i] && !/^(crowd|angry|hounds|gate|curious)/.test(a.groups[a.group[i]] ?? '') && ((!b.pose[i] && !a.passive[i]) || /street|waking|pickets|posted/.test(a.groups[a.group[i]] ?? '')) && flat([b.x[i], 0, b.z[i]], areas.road.center) < 110) { a.group[i] = k; a.band[i] = 0; }
  }
  // Whoever shoots at them has the attention of the nearest after all.
  if (since(c, 'crowd') > 7 && !boarded(c) && c.noise > 60 && mark(c, 'crowd/loose')) {
    let k = a.groups.indexOf('angry');
    if (k < 0) k = a.groups.push('angry') - 1;
    const far = (i: number) => Math.min(...alive(c).map((p) => flat(p.position, [b.x[i], 0, b.z[i]])));
    for (const i of slotsOf(c, 'crowd').sort((x, y) => far(x) - far(y)).slice(0, 1 + c.players.length)) { a.group[i] = k; a.passive[i] = 0; }
    c.act({ group: 'angry', pose: 'join' });
  }
  const lit = n['ride/on'] !== undefined, at = lit || !her ? v.position : her.position;
  if (lit && since(c, 'ride/on') > 3.2 && mark(c, 'crowd/turned')) c.act(lines.light);
  // Ring after ring round it, an arm's length for each of them: there is no room for all of them in the first.
  for (const [k, i] of slotsOf(c, 'crowd').entries()) { const r = 3.4 + Math.sqrt(k) * 1.1; walk(c, i, [at[0] + Math.sin(k * 2.4) * r, at[1], at[2] + Math.cos(k * 2.4) * r], 4.6 + (k % 3) * 0.3, at, anim.brace); }
}

/** Under the back seat is what he takes to the shops on Thursdays. Whoever does not drive has one in his hand again and again, and a
 * horse does not walk over broken glass. */
export const BOTTLES = 9;
const SHIES = 5;
function crate(c: C, v: NonNullable<ReturnType<C['vehicle']>>) {
  const g = host(c), a = g.s.army, { counters: n } = c;
  c.players.forEach((q, i) => {
    const p = g.s.players[i], key = 'crate/' + i;
    // The game lets nobody throw out of a car. Here somebody can: hold the key, let it go.
    const throws = !!(g.s.kit[i].frame.buttons & B.throwItem), was = n[key + '/arm'];
    n[key + '/arm'] = throws ? 1 : 0;
    if (p.holding === 'bottle' && was && !throws && q.vehicle === v.id && v.occupants[0] !== p.id && q.health > 0) {
      const { origin, velocity } = tossFrom(p), dx = Math.sin(v.yaw), dz = Math.cos(v.yaw);
      launch(g, 'bottle', [origin[0], origin[1] + 0.5, origin[2]], [velocity[0] - dx * v.speed, velocity[1], velocity[2] - dz * v.speed], false, 8, TOSS_GRAVITY, undefined, 0, 210, p.id);
      delete p.holding;
      c.act(cue('crate/out/' + i));
    }
    if (p.holding) { n[key] = c.tick; return; }
    if (q.health <= 0 || q.vehicle !== v.id || v.occupants[0] === p.id || (n.bottles ?? 0) >= BOTTLES || since(c, 'ride/on') < 2 || (since(c, key) >= 0 && since(c, key) < 1.5)) return;
    p.holding = 'bottle';
    n.bottles = (n.bottles ?? 0) + 1;
    c.act(cue(key));
    if (mark(c, 'said/crate')) c.act(lines.crate);
  });
  // Where it comes down, just before it does.
  for (const m of g.s.missiles) {
    if (m.kind !== 'bottle' || m.velocity[1] > 0 || m.position[1] > g.world.groundHeight(m.position[0], m.position[2], m.position[1]) + 1.6) continue;
    for (const i of slotsOf(c, 'hounds')) if (!a.dazed[i] && flat([a.view.x[i], 0, a.view.z[i]], m.position) < SHIES) { a.dazed[i] = a.dazedFor[i] = 90; if (mark(c, 'horse/shies/' + a.view.id[i])) c.act(cue('horse/shies')); }
  }
}

/** Along the shops the sign goes out, and the engine with it. In the dark nobody wants anything from them: they turn back to her. */
function blackout(c: C, v: NonNullable<ReturnType<C['vehicle']>>) {
  const g = host(c), a = g.s.army, { counters: n } = c, plug = g.s.props.find((p) => p.id === 'plug')!;
  if ((n['ride/leg'] ?? 0) >= 6 && boarded(c) && mark(c, 'light/out')) { c.act({ throttle: TAG, enabled: false }); c.act(cue('light/out')); c.act(lines.dead); }
  const t = since(c, 'light/out');
  if (t < 0 || n['light/on'] !== undefined) return;
  v.speed *= 0.965;
  if (Math.abs(v.speed) < 0.6) v.speed = 0;
  const cos = Math.cos(v.yaw), sin = Math.sin(v.yaw);
  // The cable comes out of the boot.
  plug.position = [v.position[0] + sin * 2.7, g.world.groundHeight(v.position[0] + sin * 2.7, v.position[2] + cos * 2.7, v.position[1] + 1), v.position[2] + cos * 2.7];
  plug.active = v.speed === 0;
  if (v.speed === 0) posts(c, 1);
  if (t > 3 && mark(c, 'light/turn')) { c.act(cue('light/turn')); c.act(lines.turned); }
  if (t > 2.5) for (const [k, i] of slotsOf(c, 'hounds').filter((i) => a.view.x[i] > v.position[0] - 30).entries()) {
    // They stop, look about them, and go back the way they came, past the car.
    const back = t > 8 + k * 1.5;
    walk(c, i, back ? [v.position[0] + 60 + k * 5, 0, v.position[2] - 9 - (k % 3) * 2] : [v.position[0] + 13 + k * 3, 0, v.position[2] - 8 + (k % 2) * 3], back ? 4.4 : 2.5, back ? [v.position[0] + 99, 0, v.position[2]] : v.position, anim.brace);
  }
  if (t > 7 && mark(c, 'light/curious')) c.act({ spawn: { unit: 'levy', at: fromAfar(host(c), [v.position[0] - 16, v.position[1], v.position[2] + 13], v.position), group: 'curious', count: 2, pose: 'talk', contingent: 'pilgrims' } });
  for (const [k, i] of slotsOf(c, 'curious').entries()) if (walk(c, i, [v.position[0] - 3 - k, 0, v.position[2] + 3.2 + k * 0.4], 1.5, v.position, anim.idle) < 1 && mark(c, 'light/asked')) c.act(lines.curious);
  if (t > 34 && mark(c, 'her/followed')) { c.act(cue('her/followed')); c.act(lines.onHer); }
}
/** Somebody has pushed the plug back in. */
export function lit(c: C) {
  const g = host(c), a = g.s.army;
  if (!c.vehicle(TAG)?.health || !mark(c, 'light/on')) return;
  c.counters['ride/off'] = c.tick;
  g.s.props.find((p) => p.id === 'plug')!.active = false;
  c.act({ throttle: TAG, enabled: true });
  c.act(cue('light/on'));
  c.act(lines.again);
  // Those who had turned back turn round once more. The two by the shops see it come.
  for (const i of slotsOf(c, 'hounds')) if (a.view.pose[i] === 8) { a.passive[i] = a.calm[i] = 0; pose(g, i, 'join'); }
  c.act({ group: 'curious', pose: 'flee' });
}
export const plugProp = { id: 'plug', at: 'streetWest', via: 'use' as const, radius: 2.2, work: 1.5, says: 'Plug it in', phase: 'nobody', actions: [cue('light/plug')] };

/** Nobody is left standing in the car park while the others are away. */
function gather(c: C) {
  const g = host(c), v = c.vehicle(TAG);
  if (!v || v.held !== undefined || !v.occupants.length) return;
  c.players.forEach((q, i) => {
    const p = g.s.players[i];
    if (q.health <= 0 || q.vehicle !== null || flat(q.position, v.position) < 45 || Math.abs(v.speed) < 0.1) return;
    // placed: into the car, with the black picture that goes with 'brought'.
    p.position = [v.position[0], v.position[1] + 0.2, v.position[2]];
    delete p.stunt;
    p.netTicks = 0;
    if (enter(g, p)) g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
  });
}

/** What somebody presses who wants to get out, and for how long. */
function wantsOut(c: C, i: number) {
  const f = host(c).s.kit[i].frame, key = 'push/' + i, now = Math.hypot(f.moveX, f.moveY) > 0.5 || !!(f.buttons & (B.use | B.jump));
  return (c.counters[key] = now ? (c.counters[key] ?? 0) + 1 : 0) > 8;
}
/** Out of the door on his side, or on the other. */
function out(c: C, i: number) {
  const g = host(c), p = g.s.players[i], v = c.vehicle(TAG)!, side = (p.stunt?.u ?? 0) > 0.6 && (p.stunt?.u ?? 0) < 2 ? 1 : -1, cos = Math.cos(v.yaw), sin = Math.sin(v.yaw);
  const spots = [[side * 1.45, 0.5], [-side * 1.45, 0.5], [side * 1.45, 1.6], [-side * 1.45, 1.6], [0, 3 + i * 0.7]].map(([x, z]): Vec3 => [v.position[0] + x * cos + z * sin, v.position[1], v.position[2] - x * sin + z * cos]);
  const at = spots.find((q) => { const y = g.world.groundHeight(q[0], q[2], q[1] + 0.5); return !g.world.blocked(q[0], y, q[2], 0.32, 1.7) && !alive(c).some((o) => o !== c.players[i] && flat(o.position, q) < 0.6); }) ?? spots[4];
  delete p.stunt;
  p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]];
  p.velocity = [0, 0, 0];
  p.stance = 'stand';
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
  c.act(cue('wash/door/' + i));
}

/** Everybody is out, so the seats are gone. Otherwise whoever walks past the car is sitting in it again. */
function shut(c: C, now: boolean) {
  if (!now || !mark(c, 'seats/shut')) return;
  c.players.forEach((p, i) => { if (seat(c, p)) out(c, i); });
  c.act({ course: 'seats', open: false });
}
// The belt has taken the occupants out of the vehicle. Until its doors open,
// put new arrivals on the same moving line, leaving the original walkers alone.
function lateSeats(c: C, t: number) {
  if (t > BELT.idea + 1) return;
  const g = host(c), course = g.world.course!, line = course.def.lines!.findIndex(l => l.id === 'seats');
  for (const p of g.s.players) {
    const key = 'wash/guest/' + p.id, version = g.slotVersion(p.id);
    if (c.counters[key] === version) continue;
    c.counters[key] = version;
    if (!t || p.vehicle !== null || p.stunt || p.health <= 0 || !inside(c).length) continue;
    const seats = course.line(line), occupied = inside(c).map(q => q.stunt!.u);
    const u = seats.along.find(distance => occupied.every(at => Math.abs(at - distance) > 0.5));
    if (u === undefined) continue;
    const at = Math.min(seats.length - 0.05, u + 0.05);
    p.position = onCourse(seats.points, seats.along, at).at;
    p.velocity = [0, 0, 0];
    p.stance = 'mantle';
    onLine(p, course, 'squeeze', line, at, seats.out);
  }
}

/** The belt, the foam and the men who feel their way through it. */
function wash(c: C) {
  const g = host(c), { counters: n } = c, t = inWash(c), v = c.vehicle(TAG)!, a = g.s.army, b = a.view;
  const at = (key: string, when: number, ...what: Action[]) => { if (t >= when && mark(c, key)) for (const x of what) c.act(x); };
  lateSeats(c, t);
  at('wash/belt', 1.4, lines.steering);
  if (t >= BELT.foam && mark(c, 'wash/foam')) {
    c.act(cue('wash/foam'));
    // Nobody sees through it, on either side.
    for (let k = 0; k < 5; k++) g.s.smoke.push({ soldier: 60200 + k, position: bay(-4.5 + k * 2.4, k % 2 ? 0.8 : -0.8, 1.2), radius: 2.6, ticks: 48 * 30 });
  }
  // `fixed`: each of them has his own place below. Doubled for four players, the others were sent into the houses beside the wash.
  at('wash/mouth', 0.2, ...[-3, 0, 3].slice(0, Math.min(3, 1 + c.players.length)).map((x): Action => ({ spawn: { unit: 'cavalry', at: bay(-34, x), group: 'mouth', fixed: true, contingent: 'orsola', pose: 'guard' } })));
  at('wash/exit', 2, ...[-3.4, 0, 3.4].map((x): Action => ({ spawn: { unit: 'cavalry', at: fromAfar(host(c), bay(30, x), bay(0, x)), group: 'after', fixed: true, contingent: 'orsola', pose: 'guard' } })));
  at('wash/eats', 5.6, lines.eats, cue('wash/horses'));
  at('wash/gropers', 6.5, { spawn: { unit: 'levy', at: fromAfar(host(c), bay(17, 1.9), bay(0, 1.9)), group: 'gropers', count: 2, fixed: true, pose: 'guard', contingent: 'pilgrims' } });
  at('wash/idea', BELT.idea, lines.idea);
  at('wash/soap', 14.5, lines.soap);
  for (const [k, i] of slotsOf(c, 'mouth').entries()) walk(c, i, bay(-12 - (k % 2) * 1.5, (k - 1) * 2.8), 4.5, v.position, anim.brace);
  // The light comes out, and what follows it is all of them.
  for (const [k, i] of slotsOf(c, 'after').entries()) {
    const [u, x] = along(v.position), free = t > BELT.out + 1.5;
    walk(c, i, free ? bay(Math.max(12, u - 3.5 + k), x + [-2.6, 4.4, 2.6][k % 3]) : bay(17 + (k % 2) * 2, (k - 1) * 3.2), free ? 3.1 : 4, v.position, anim.brace);
  }
  // Only a blow, shot or blast in this bay breaks cover. Hearing one
  // is enough for pursuit, but the searcher needs to reach a sleeve to claim it.
  const nearby = (at: Vec3) => flat(at, bay(0)) < 14 && Math.abs(at[1] - bay(0)[1]) < 4;
  const outside = alive(c).filter(p => !seat(c, p) && nearby(p.position));
  if (t > 4 && (outside.some(p => c.melee(p.id) || c.posture(p.id) === 'fire') ||
      g.events.some(e => e.type === 'explosion' && nearby(e.position)))) mark(c, 'wash/found');
  const caught = n['wash/found'] !== undefined;
  for (const [k, i] of slotsOf(c, 'gropers').entries()) {
    const touches = outside.find(p => flat(p.position, [b.x[i], 0, b.z[i]]) < 1.25 &&
      Math.abs(p.position[1] - b.y[i]) < 1.4 && !g.world.covered(b.x[i], b.y[i] + 1, b.z[i], p.position[0], p.position[1] + 1, p.position[2]));
    if (touches && (caught || Math.hypot(touches.velocity[0], touches.velocity[2]) > 3.1)) {
      mark(c, 'wash/found');
      if (mark(c, 'wash/sleeve')) c.act(lines.found);
    }
    if (caught) continue;
    // Along the car, one on each side, with their hands on the glass. When it is out they are still looking for the way.
    const side = k % 2 ? 1 : -1, sweep = 2.6 * Math.sin((t - 6.5) * 0.42 + k * 1.9), [u] = along(v.position), [out, x] = along([b.x[i], b.y[i], b.z[i]]),
      // From beside the gate he comes to the middle of it first, and then in.
      to = out > 13 && Math.abs(x) > 2.4 ? bay(15.5, side * 1.4) : bay(Math.max(-3.5, Math.min(7.5, (t < BELT.out ? u : 5) + sweep)), side * 1.55);
    // He comes in from outside at a run, and only by the car do his hands go up.
    const comes = out > 9.5 || u > 10;
    walk(c, i, to, comes ? 3.4 : 1, v.position, comes ? anim.brace : anim.operate);
  }
  if (caught && n['wash/gropers'] === c.tick) c.act({ group: 'gropers', pose: 'join' });
  if (n['wash/found'] !== undefined && mark(c, 'wash/shout')) { c.act(cue('wash/found')); for (const group of ['gropers', 'mouth', 'after']) { for (const i of slotsOf(c, group)) a.passive[i] = 0; c.act({ group, pose: 'join' }); } }
  // The doors open again between the second pair of brushes and the last.
  c.players.forEach((p, i) => { if (seat(c, p) && t > BELT.idea + 1 && (wantsOut(c, i) || p.health <= 0)) out(c, i); });
  if (t > BELT.out + 1 && inside(c).length && mark(c, 'wash/kept')) c.act(cue('wash/kept'));
  if (t > BELT.out + 3) c.players.forEach((p, i) => { if (seat(c, p)) { out(c, i); mark(c, 'wash/taken'); } });
  shut(c, t > BELT.idea + 2 && !inside(c).length);
  // As soon as nobody is near the car any more, the foam has done what it is there for. Slowly and low is quicker than waiting.
  if (t > 17 && !caught && !inside(c).length && alive(c).every((p) => flat(p.position, v.position) > 5.5) && mark(c, 'wash/clear') && mark(c, 'wash/alone')) c.act(lines.good);
  // Found, and the men by the car are beaten: nobody is left who knows where they are.
  if (t > 15 && caught && !slotsOf(c, 'gropers').length && !inside(c).length) mark(c, 'wash/clear');
  if (t > BELT.gone - 3 && n['wash/taken'] === undefined && !caught && mark(c, 'wash/alone')) c.act(lines.good);
}

export function ride(c: C) {
  // Somebody has got to the car. The marker goes on ahead, and does not come back for two steps to the side.
  { const v = c.vehicle(TAG), near = v ? Math.min(...alive(c).map((p) => flat(p.position, v.position))) : 99; if (c.id === 'ride' && c.counters['ride/at'] === undefined) c.counters['ride/by'] = 0; else if (near < 4) c.counters['ride/by'] = 1; else if (near > 12) c.counters['ride/by'] = 0; }
  if (c.id !== 'ride' && c.id !== 'wash') return;
  const g = host(c), { counters: n } = c, v = c.vehicle(TAG);
  locked(c);
  // An act of its own: whoever falls in there does not drive the whole way again.
  if (c.id === 'wash') {
    if (n['wash/near'] === undefined || !v) return;
    if (c.elapsed > 0.1 && mark(c, 'wash/in')) { c.act({ piece: 'belt', do: 'start' }); c.act(cue('wash/in')); }
    if (inWash(c) >= 0) wash(c);
    return;
  }
  if (mark(c, 'ride/at')) { c.act({ throttle: TAG, enabled: true }); posts(c, 0); }
  if (!v || n['wash/near'] !== undefined) return;
  if (v.health <= 0) {
    c.act({ setProp: 'plug', active: false });
    if (mark(c, 'ride/lost')) c.act(lines.dead);
    return;
  }
  // Nine bags of soup in the boot and a sign on the roof: a little faster than a horse, and not much.
  v.speed = Math.max(-5, Math.min(11, v.speed));
  // A brick belongs on a pedal, and this one is needed.
  if (!boarded(c)) c.players.forEach((q, i) => { if (flat(q.position, v.position) < 5) delete g.s.players[i].holding; });
  crowd(c);
  crate(c, v);
  blackout(c, v);
  if (!dark(c)) hunt(c, v);
  if (boarded(c)) {
    if (mark(c, 'ride/on')) { c.act(cue('ride/on')); c.act(lines.taco); }
    n['ride/off'] = c.tick;
    let leg = n['ride/leg'] ?? 0;
    // A detour can rejoin at any later bend, including the mouth of the wash.
    for (let j = way.length - 1; j > leg; j--) if (flat(v.position, way[j]) < 13) { n['ride/leg'] = leg = j; break; }
    while (leg < way.length - 1 && (flat(v.position, way[leg]) < 13 || flat(v.position, way[leg + 1]) < flat(way[leg], way[leg + 1]) - 4)) n['ride/leg'] = ++leg;
    pursuit(c, leg);
    gather(c);
    const [u, x] = along(v.position);
    if (u > FROM - 5 && u < 3 && Math.abs(x) < 3.2) mark(c, 'wash/near');
  }
  // Who has fallen behind far enough has lost the light.
  if (c.tick % 20 === 0) for (const i of [...slotsOf(c, 'hounds').filter((i) => g.s.army.view.pose[i] !== 3), ...slotsOf(c, 'crowd')]) if (!alive(c).some((p) => flat(p.position, [g.s.army.view.x[i], 0, g.s.army.view.z[i]]) < 75)) c.retire(g.s.army.view.id[i]);
  // Whoever has got out and is still about may get in again. In the dark it does not go on for ever, in the seats or out of them.
  const idle = n['ride/on'] === undefined ? since(c, 'ride/at') - 85 : dark(c) ? since(c, 'light/out') - 70 : since(c, 'ride/off') - (alive(c).some((p) => flat(p.position, v.position) < 40) ? 45 : 16);
  if (idle > 0) mark(c, 'ride/lost');
}
export const rideOver = (c: C) => c.counters['wash/near'] !== undefined || since(c, 'ride/lost') > 0.5;
export const washOver = (c: C) => c.counters['wash/near'] === undefined || since(c, 'wash/alone') > 4 || since(c, 'wash/clear') > 1.5 || since(c, 'wash/taken') > 4 || (since(c, 'wash/found') > 5 && inWash(c) > BELT.gone - 3) || inWash(c) > 60;
/** The car, then the way with it, then out of it. */
export function heading(c: C): Vec3 {
  const v = c.vehicle(TAG);
  if (inWash(c) >= 0) return inside(c).length ? bay(1.5, 2.2) : bay(4.5);
  if (!v) return delivery;
  if (v.health <= 0) return base(c);
  if (c.counters['light/out'] !== undefined && c.counters['light/on'] === undefined) return host(c).s.props.find((p) => p.id === 'plug')!.position;
  // Beside the car it is the road that counts, and that is too far to walk.
  if (!boarded(c)) return c.counters['ride/by'] ? way[Math.min(way.length - 1, (c.counters['ride/leg'] ?? 0) + 3)] : v.position;
  return way[c.counters['ride/leg'] ?? 0];
}

// ---- Nobody has said how long she will be
/** Two riders come back along the row with a lantern each. Whoever stands in the open is seen; in the bay, low and still, nobody is.
 * One goes through behind the wash and comes back. The other one stays with the car that came out by itself. What they were
 * after is the light, and they take it with them, and the whole camp follows that. So it gets quiet. */
// ---- The one who gets down
/** Where he leaves his horse, and his way on foot: along one side of the place where the car stood, round the end, and back along the other. */
const HITCH = 9.4, HORSE = bay(HITCH, -0.6), PASS = bay(HITCH, 3.8), AISLE = 2.3, ENDS = 6.6, AFOOT: readonly Vec3[] = [bay(7.6, -AISLE), bay(-ENDS, -AISLE), bay(-ENDS, AISLE), bay(ENDS, AISLE)];
/** Metres round his lantern, metres from which he hears a step, how long the horse blows, and how long it is quiet in between. */
const LAMP = 3.3, HEARS = 7, BLOWS = 3.2, QUIET = 5.4;
/** The horse has smelt somebody and makes so much noise that nobody hears a step. */
export const blowing = (c: C) => { const t = since(c, 'horse/blows'); return t >= 0 && t < BLOWS; };
/** Out of his way: the other side from the one he walks along. */
const aside = (c: C) => bay(1, (c.counters['hide/leg'] ?? 0) >= 2 ? -2.4 : 2.4);
/** Seconds out of the saddle and into it again, metres the seat is up, and metres beside her that he stands. */
const SWINGS = 1, SEAT = 0.68, FLANK = 0.78;
/** His place beside her, on the side of the aisle (-1) or the other one. */
const flank = (horse: { position: Vec3 }, side: number): Vec3 => [horse.position[0] + 0.956 * side * FLANK, horse.position[1], horse.position[2] + 0.293 * side * FLANK];
/** A leg over her back and down along her flank, with his face to the saddle. `k`: 0 in the saddle, 1 on the ground. Backwards he gets up. */
function swing(c: C, i: number, horse: { position: Vec3 }, side: number, k: number) {
  const g = host(c), a = g.s.army, v = a.view, soft = (n: number) => { const x = Math.max(0, Math.min(1, n)); return x * x * (3 - 2 * x); };
  const to = flank(horse, side), out = soft(k / 0.55), [x, , z] = horse.position;
  a.passive[i] = a.calm[i] = 1;
  a.stun[i] = a.vx[i] = a.vz[i] = 0;
  v.x[i] = x + (to[0] - x) * out;
  v.z[i] = z + (to[2] - z) * out;
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], horse.position[1] + 0.5) + SEAT * (1 - soft((k - 0.3) / 0.7)) + 0.1 * Math.sin(Math.PI * Math.min(1, k / 0.6));
  if (v.anim[i] !== anim.climb) { v.anim[i] = anim.climb; v.phase[i] = 0; }
  v.phase[i] = (v.phase[i] + 0.02) % 1;
  turnTo(g, i, Math.atan2(to[0] - x, to[2] - z), 0.14);
}
/** True as soon as he has found somebody. */
function afoot(c: C, i: number): boolean {
  const g = host(c), a = g.s.army, v = a.view, { counters: n } = c, t = since(c, 'hide/down'), at: Vec3 = [v.x[i], v.y[i], v.z[i]], leg = n['hide/leg'] ?? 0, horse = c.vehicle('mare');
  if (!horse?.health) { mark(c, 'hide/back'); return false; }
  if (t < SWINGS) { swing(c, i, horse, -1, t / SWINGS); return false; }
  const up = since(c, 'hide/mounts');
  // She smells who is under there. At first as soon as he has let go of the reins, then again and again, and always when he turns round.
  if (t > 1.4 && !blowing(c) && (since(c, 'horse/blows') < 0 || since(c, 'horse/blows') > BLOWS + QUIET)) { n['horse/blows'] = c.tick; c.act(cue('horse/blows')); }
  if (up >= 0) {
    // To her side, up into the saddle, and she is his horse again where she stands.
    if (up < 4 && n['hide/foot'] === undefined) { if (walk(c, i, flank(horse, 1), 2.2, horse.position, anim.brace) < 0.42) n['hide/foot'] = c.tick; return false; }
    const k = since(c, 'hide/foot') / (SWINGS * 0.85);
    if (k >= 0 && k < 1) { swing(c, i, horse, 1, 1 - k); return false; }
    [v.x[i], v.y[i], v.z[i]] = horse.position;
    v.yaw[i] = horse.yaw;
    horse.held = -1;
    horse.position = [HORSE[0], -900, HORSE[2]];
    v.flags[i] |= 8;
    mark(c, 'hide/up'); mark(c, 'hide/back');
    return false;
  }
  const hears = since(c, 'hide/hears'), spared = since(c, 'hide/spared');
  if (spared >= 0 && spared < 3.6) { walk(c, i, at, 1, HORSE, anim.brace); return false; }
  // Then he goes on from where he was, and only looks properly again once he has left them behind him, also if he turns round right beside them.
  if (spared > 14 || (spared > 0 && alive(c).every((p) => flat(p.position, at) > LAMP + 0.8))) mark(c, 'hide/passed');
  const goesOn = spared >= 0 && n['hide/passed'] === undefined;
  // The first step he only listens to. After the next one he goes there and holds the light over the place.
  const there: Vec3 = [n['hide/x'] ?? 0, at[1], n['hide/z'] ?? 0], goes = (n['hide/steps'] ?? 0) > 1;
  if (hears >= 0 && hears < (goes ? 3 : 2)) walk(c, i, goes && hears > 0.6 && flat(at, there) > 1.6 ? there : at, 1.75, there, anim.brace);
  else if (t > 1 && walk(c, i, AFOOT[leg], 1.75, AFOOT[Math.min(leg + 1, AFOOT.length - 1)], anim.brace) < 0.7) {
    if (leg < AFOOT.length - 1) { n['hide/leg'] = leg + 1; if (leg === 1) { n['horse/blows'] = c.tick; c.act(cue('horse/blows')); c.act(cue('hide/round')); } }
    // Up again, and to the lamp.
    else mark(c, 'hide/mounts');
  }
  let found = false;
  if (!goesOn) for (const p of alive(c)) {
    const d = flat(p.position, at), pace = Math.hypot(p.velocity[0], p.velocity[2]), low = p.stance === 'crouch', behind = g.world.covered(at[0], at[1] + 1.35, at[2], p.position[0], p.position[1] + (low ? 0.6 : 1.2), p.position[2]);
    // In his light only somebody who is low and does not stir is part of the dark. Right in front of his boots nobody is.
    if (!behind && (d < 1 || (d < LAMP && (!low || (pace > 0.5 && !blowing(c)))))) found = true;
    // A step, while the horse is quiet. He stops and holds the light that way. The fourth time he does not need any light.
    else if (!blowing(c) && d < HEARS && pace > (low ? 2.6 : 1.2) && !(hears >= 0 && hears < 4)) {
      n['hide/steps'] = (n['hide/steps'] ?? 0) + 1;
      if (n['hide/steps'] > 3) { found = true; continue; }
      n['hide/hears'] = c.tick; n['hide/x'] = p.position[0]; n['hide/z'] = p.position[2];
      c.act(cue('hide/hears'));
      break;
    }
  }
  return found;
}
/** They come up the street at a canter, and rein in on the last twenty metres. */
const canter = (u: number) => Math.max(0, Math.min(5, (u - 20) * 0.16));
/** And nobody rides off on his horse, not in the next act either. */
export function mare(c: C) {
  const h = c.vehicle('mare');
  if (h) c.counters['shut/' + h.id] = c.tick + 2;
  if (h) for (const p of host(c).s.players) if (p.vehicle === h.id) exit(host(c), p);
}
export function hide(c: C) {
  shut(c, true);
  // After the camp has gone: these two have only just turned round.
  if (!atWash(c) || c.elapsed < 0.4 || c.counters['hide/over'] !== undefined) return;
  const g = host(c), v = g.s.army.view;
  if (mark(c, 'hide/at')) {
    // Two, also for four players: doubled, both sergeants got down at the same place and stood in each other.
    for (const x of [-7.5, 7.8]) c.act({ spawn: { unit: x < 0 ? 'cavalry' : 'sergeant', at: fromAfar(host(c), bay(46, x), bay(0, x)), group: 'search', fixed: true, pose: 'guard', contingent: 'orsola' } });
    // The second one is in the saddle as well, but he will get out of it.
    for (const i of slotsOf(c, 'search')) if (v.unit[i] === SERGEANT) v.flags[i] |= 8;
    c.act(lines.down);
    c.act(cue('home/search'));
  }
  const t = since(c, 'hide/at');
  let seen = t > 3 && (c.melee() || g.events.some((e) => e.type === 'shot' || e.type === 'explosion'));
  const car = c.vehicle(TAG)!, [cu, cx] = along(car.position), stands = inWash(c) > BELT.ends, { counters: n } = c, taken = since(c, 'light/taken');
  let gone = t > 4;
  const men = slotsOf(c, 'search');
  for (const i of men) {
    if (!g.s.army.passive[i] && n['hide/seen'] !== undefined) continue;
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], [u, x] = along(at), first = v.unit[i] !== SERGEANT, side = first ? -7.5 : 7.8, by = first ? -2.4 : 3;
    if (taken > 2.5) walk(c, i, bay(u + 6, cx + by), 4.6, bay(90), anim.idle);
    // Under the roof somebody has said something. He gets down and has a look who the lads are.
    else if (!first && n['hide/back'] === undefined) {
      if (n['hide/down'] === undefined) {
        // The empty car is still rolling out of the wash. Pass it on the right before
        // crossing its lane to dismount, or its bonnet carries the horse back up the street.
        const passing = cu < Math.max(u, HITCH) + 5;
        const far = walk(c, i, passing ? PASS : HORSE, 5.6 + canter(u), bay(0), anim.idle);
        if (!passing && far < 1.2) mark(c, 'hide/turns');
        if (since(c, 'hide/turns') > 1.8 && (far < 1.2 || since(c, 'hide/turns') > 9)) {
          mark(c, 'hide/down');
          n['mare/rider'] = v.id[i];
          v.flags[i] &= ~8;
          c.act({ vehicle: 'horse', at, yaw: v.yaw[i], tag: 'mare' });
          swing(c, i, { position: at }, -1, 0);
          c.act(cue('hide/down'));
        }
      } else if (afoot(c, i)) {
        // The first time she shies at the very same moment, and he looks round at her instead.
        if (mark(c, 'hide/spared')) { n['horse/blows'] = c.tick; c.act(cue('horse/blows')); c.act(cue('hide/spared')); } else seen = true;
      }
    }
    else if (!first && u < cu - 8) walk(c, i, bay(u + 6, side), 5.2, car.position, anim.idle);
    else walk(c, i, bay(cu + (first ? -0.5 : 0.5), cx + by), (first && !stands ? 2.6 : 3.4) + canter(u), car.position, anim.idle);
    if (first && stands && flat(at, car.position) < 3.6 && mark(c, 'hide/empty')) c.act(lines.empty);
    // As soon as the other one is in the saddle again, or does not come back, they lift it off.
    if (first && (n['hide/back'] !== undefined || !men.some((j) => v.unit[j] === SERGEANT)) && !slotsOf(c, 'found').length && flat(at, car.position) < 6 && since(c, 'hide/empty') > 2.5 && mark(c, 'light/taken')) { c.act(lines.takeIt); c.act(cue('light/taken')); }
    // From wherever they come, first they have to have been near.
    if (u < 50) mark(c, 'hide/near');
    if (taken >= 0 ? u < 30 || taken < 5.5 : u < 62 || n['hide/near'] === undefined) gone = false;
    // On foot he looks for himself.
    if (!first && n['hide/down'] !== undefined && n['hide/up'] === undefined) continue;
    for (const p of alive(c)) {
      const [pu, px] = along(p.position), under = Math.abs(pu) < 6 && px > -11.5 && px < 3.6, d = flat(p.position, at), low = p.stance === 'crouch', loud = Math.hypot(p.velocity[0], p.velocity[2]) > 5.2;
      if (t > 3 && d < (low ? 3 : under ? (loud ? 9 : 4) : n['shirts/held'] === undefined ? 13 : 9) && !g.world.covered(at[0], at[1] + 2.2, at[2], p.position[0], p.position[1] + 1.1, p.position[2])) seen = true;
    }
  }
  // He on the kerb has heard them stop, and answers. The first time they believe him.
  if (((seen && !c.melee()) || since(c, 'hide/turns') > 0.6) && n['hide/seen'] === undefined && !g.events.some((e) => e.type === 'shot' || e.type === 'explosion') && answers(c)) seen = false;
  // One of them comes for whoever he has seen. The other one has his orders, and they are about a lamp.
  if (seen && mark(c, 'hide/seen')) {
    c.act(cue('home/seen'));
    c.act(lines.seen);
    mark(c, 'hide/turns'); mark(c, 'hide/back'); mark(c, 'hide/empty');
    const first = men.find((i) => v.unit[i] === SERGEANT) ?? men[0];
    if (first !== undefined) { const k = Math.max(0, g.s.army.groups.indexOf('found')) || g.s.army.groups.push('found') - 1; g.s.army.group[first] = k; g.s.army.passive[first] = 0; c.act({ group: 'found', pose: 'join' }); }
  }
  if ((gone && !slotsOf(c, 'found').length) || t > 70) {
    mark(c, 'hide/over');
    // Nobody has taken it, because nobody was left to. Then it goes out by itself, as it has done before.
    if (taken < 0 && mark(c, 'light/dead')) { c.act(cue('light/dead')); c.act(lines.dead); }
    c.act(cue('home/past'));
  }
}
/** Where they wait: under the roof, until it is quiet, and then out where she can see them. */
export const waiting = (c: C) => (c.id === 'hide' ? (c.counters['hide/down'] !== undefined && c.counters['hide/back'] === undefined ? aside(c) : bay(1, 2.4)) : base(c));

// ---- And where it ends, wherever that is
/** Behind the wash, in the camp, or on the road where the car has been left. */
export function base(c: C): Vec3 {
  const { counters: n } = c;
  if (n['base/x'] === undefined) {
    const p = alive(c)[0]?.position ?? areas.homeward.center, at: Vec3 = atWash(c) ? bay(19) : flat(p, areas.homeward.center) < 60 ? areas.homeward.center : p;
    [n['base/x'], n['base/y'], n['base/z']] = at;
  }
  return [n['base/x'], n['base/y'], n['base/z']];
}
/** Whoever begins in one of the last two acts has not ridden at all. He stands in the wash, and from there it goes on as for everybody. */
const begun = (c: C) => {
  const { counters: n } = c;
  if (n['wash/begun'] === undefined && (c.id === 'hide' || c.id === 'home') && n['ride/at'] === undefined && n['ride/on'] === undefined && n['ride/lost'] === undefined && alive(c).some((p) => flat(p.position, bay(0)) < 9)) n['wash/begun'] = c.tick;
  return n['wash/begun'] !== undefined;
};
export const atWash = (c: C) => inWash(c) >= 0 || begun(c);
/** They are where she said, and nobody has followed her: then there is something to hope for. */
export const hopeful = (c: C) => atWash(c) && c.counters['her/followed'] === undefined;
/** Seconds of the last act before the ring. A good while where somebody has promised to come and can see where. */
export const lull = (c: C) => (hopeful(c) ? 13 : 0);
/** Where they come from, round the place where it ends. */
export function from(c: C): { ring: Vec3; nets: Vec3[]; more: Vec3[] } {
  if (atWash(c)) return { ring: bay(41), nets: [bay(36, -9), bay(36, 9), bay(-15)], more: [bay(30, -13), bay(30, 13)] };
  const b = base(c);
  if (flat(b, areas.homeward.center) < 1) return { ring: areas.cook.center, nets: [areas.cook.center, areas.kettle.center, areas.queue.center], more: [areas.homeward.center, areas.flood.center] };
  const g = host(c), at = (x: number, z: number): Vec3 => [b[0] + x, g.world.groundHeight(b[0] + x, b[2] + z, b[1] + 2), b[2] + z];
  return { ring: at(20, 2), nets: [at(18, -5), at(-18, 4), at(-15, -6)], more: [at(24, 3), at(-24, -2)] };
}
