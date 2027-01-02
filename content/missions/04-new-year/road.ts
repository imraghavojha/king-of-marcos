import type { Act, Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { PlayerState, UnitId, Vec3 } from '../../../src/shared/types.ts';
import type { Contingent } from '../../../src/shared/look.ts';
import type { Car } from '../../../src/sim/state.ts';
import { anim } from '../../../src/sim/state.ts';
import { pose } from '../../../src/sim/roles.ts';
import { hidden } from '../../../src/sim/director.ts';
import { polygon } from '../../../src/sim/region.ts';
import { gesture, gestures, type Gesture } from '../../../src/sim/gesture.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { doing, engage, hurt, one, rise, tell, towards } from '../10-epiphany/cast.ts';
import { slots } from '../10-epiphany/trial.ts';
import { OTHERS, PRISONERS } from './evening.ts';
import { whereabouts } from './champion.ts';
import { ABOVE, BEHIND, DOGS, HUNT, hunt, HUNT_LINES, hunted, HUNTED, hunting, laid, passing } from './hunt.ts';
import { bowl, local, outside, south } from './places.ts';

// The road. After the evening: ten people behind you, a car park full of men who have nobody left to obey, and a bridge on the other side
// of it. Nobody has to be beaten here. NOTES.md, "The road", says why it is like this and where it comes from.
//
// Everything is remembered in counters that begin with 'rd/', and in where people stand. The people walk on the trail of whoever leads
// them: one number (`rd/at`) says how far along it they are, and each has his place behind that.
type C = MissionContext;
type P = readonly [x: number, z: number];

// ---- The place, in the metres of the stadium (places.ts)
/** The east door, the foot of the timber ramp up to the road, the edge of the road at its head, and where one sees the town. */
export const DOOR: P = [86, 14], FOOT: P = [206, -77.2], KERB: P = [206, -99], TOWN: P = [150, -103];
/** Where the bank itself begins, under the ramp. How far they have come is measured from here. */
const BANK: P = [206, -85.2];
/** The first metres of the ramp. */
const SLOPE: P = [206, -80.8];
/** Three ways to the same bank. Straight on between the fires, round the cart they load there, or round the outside where it is dark. */
export const WAYS = {
  fires: [DOOR, [127.5, -20.5], [130.5, -25], [138, -28], [146, -34], [174, -65], [190, -76], FOOT, KERB, TOWN],
  south: [DOOR, [112, 30], [150, 6], [185, -22], [214, -58], FOOT, KERB, TOWN],
  north: [DOOR, [92, -40], [118, -70], [160, -82], FOOT, KERB, TOWN],
} as const satisfies Record<string, readonly P[]>;
/** Out from under the bridge, where the riders come from and where they go. */
const UNDER: P = [146, -119], MOUTH: P = [143, -90];

interface Fire { at: P; who: Contingent; men: readonly (readonly [UnitId, dx: number, dz: number, does: Gesture])[]; /** A lantern instead of a fire. */ lantern?: true }
/** Who sits where, clear of the parked cars. All of it goes on whether anybody comes past or not. */
export const FIRES: readonly Fire[] = [
  { at: [107.5, 8], who: 'pilgrims', men: [['levy', -2.2, 0.8, 'sleep'], ['levy', 0.4, 2.5, 'nap'], ['spearman', 0.6, -2.1, 'cook'], ['levy', -1.2, -2, 'stare']] },
  { at: [110, -17], who: 'household', men: [['manAtArms', -1.8, 0.4, 'dice'], ['spearman', 0.3, -1.9, 'dice'], ['manAtArms', 1.9, 1.1, 'drink']] },
  // They load a cart. It is too heavy for three.
  { at: [136.5, -19.5], who: 'redBoar', men: [['manAtArms', -2.4, -2.2, 'load'], ['levy', -3.6, 0.2, 'haul'], ['spearman', 1.8, 1.6, 'drink'], ['levy', 0.2, 2.4, 'nap']] },
  // Somebody is buried here, between two parking bays.
  { at: [141, -45.5], who: 'lantern', lantern: true, men: [['spearman', -1.9, 0.2, 'kneel'], ['levy', 1.9, 0.5, 'pray'], ['levy', 0.3, -2.4, 'pray'], ['sergeant', -0.4, 2.6, 'stare']] },
  { at: [164.5, -40], who: 'orsola', men: [['levy', -1.9, 0.6, 'mend'], ['spearman', 0.6, 1.9, 'write'], ['levy', 1.9, -0.8, 'chat'], ['spearman', 0.9, -2, 'chat']] },
  { at: [168, -67], who: 'household', men: [['levy', -1.6, 1.4, 'hurt'], ['levy', -0.5, 2, 'tend'], ['manAtArms', -0.6, -2.1, 'stare']] },
  { at: [195.5, -65.5], who: 'guild', men: [['engineer', -1.8, -0.8, 'cook'], ['levy', 0.6, 2.1, 'sleep'], ['engineer', 1.8, 0.4, 'mend'], ['levy', -0.7, -2.2, 'drink']] },
];
/** They look for each other: from fire to fire, and into every face on the way. Round the parked cars, not through their corners. */
export const SEEKERS: readonly (readonly P[])[] = [
  [[122, 2], [126, -28], [150, -30], [146, -8]], [[178, -48], [182, -76], [171.8, -65.9], [156, -56], [152, -36]], [[196, -80], [192.2, -67.9], [180, -52], [204, -48]],
];
const fire = (k: number) => 'road/fire' + k, seeker = (k: number) => 'road/seeker' + k, RIDERS = 'road/riders';
/** Metres of light round a fire, and how far one looks up from it when somebody runs. */
const LIT = 14, LOOKS = 24;

export const roadAreas = {
  roadPark: polygon(([[81, 95], [81, -94], [262, -94], [262, 40], [205, 80]] as P[]).map(ground), -36.2, 14),
  roadRamp: polygon(([[104, -92], [104, -113], [290, -113], [290, -92]] as P[]).map(ground), -32, 12),
};
function ground([x, z]: P): readonly [number, number] { const p = bowl(x, z); return [p[0], p[2]]; }
export const roadProps: Prop[] = [
  // The other end of what they are lifting.
  // On the side of the cart where the way comes past, at its edge. In the middle of it the cart itself was between the hand and the mark.
  { id: 'road/lift', says: 'Help them lift', at: bowl(130.95, -20.6, -0.2), via: 'use', radius: 2.4, work: 0.8, actions: [] },
  // The fire on the roadside. A runner can finish now or wait for the rest of the group.
  { id: 'road/home', at: bowl(...TOWN, 8), via: 'use', radius: 6, work: 0.6, says: 'Leave without them', actions: [] },
  // Not a thing: who is lame, who sleeps, and who has him on his back. -1 is nobody.
  { id: 'road/who', at: [-1, -1, -1], via: 'shot', radius: 0.01, actions: [] },
  // Not a thing either: the numbers of the three with torches who come after them.
  { id: 'road/torches', at: [-1, -1, -1], via: 'shot', radius: 0.01, actions: [] },
  // How uneasy each fire is, 0 to 100, in x: read by the picture.
  ...FIRES.map((_, k): Prop => ({ id: 'road/heat' + k, at: [0, 0, 0], via: 'shot', radius: 0.01, actions: [] })),
];
export const roadSetup: Action[] = [{ setProp: 'road/lift', active: false }, { setProp: 'road/home', active: false }];

const say = (speaker: string, line: string): Action => ({ speaker, line });
export const LINES = {
  begin: say('student', 'Nobody’s even looking at us.'),
  answer: say('aadin', 'Good. Keep walking toward the bank.'),
  limp: say('prisoner', 'Go on ahead. I’ll catch up.'),
  no: say('mohit', 'No you won’t.'),
  hey: say('guard', 'Hey. Where’s the fire?'),
  enough: say('guard', 'Leave it. Leave it! What for?'),
  lift: say('guard', 'You. Get the other end of this.'),
  thanks: say('guard', 'That’s it. That’s the lot.'),
  seek: say('guard', 'Have you seen Thomas? Tall. He’s got my gloves.'),
  wait: say('student', 'Wait! We can’t go that fast!'),
  late: say('student', 'You could’ve waited.'),
  ask: say('rider', 'Ten people, on foot. Which way?'),
  away: say('guard', 'The river. Running. You’ll want to hurry.'),
  silent: say('guard', 'I’ve been asleep.'),
  tells: say('guard', 'Them. There.'),
  found: say('rider', 'That one’s on the list.'),
  let: say('rider', 'Whose list is it now?'),
  cart: say('rider', 'What’s under there?'),
  blankets: say('dhruv', 'Blankets.'),
  alone: say('rider', 'I said ten.'),
  sir: say('rider', 'Sir.'),
  home: say('champion', 'Go home, boys.'),
  town: say('student', 'Somebody’s left their porch light on.'),
  ...HUNT_LINES,
} as const;

// ---- Small things
const at = ([x, z]: P, y = 0): Vec3 => bowl(x, z, y);
const on = (c: C, p: P, y = -34): Vec3 => { const q = at(p); return [q[0], host(c).world.groundHeight(q[0], q[2], y), q[2]]; };
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const living = (c: C) => c.players.filter((p) => p.health > 0 && p.stance !== 'downed');
const cue = (c: C, signal: string) => c.act({ signal });
const view = (c: C) => host(c).s.army.view;
const where = (c: C, i: number): Vec3 => { const v = view(c); return [v.x[i], v.y[i], v.z[i]]; };
const alive = (c: C, group: string) => { const a = host(c).s.army; return slots(c, group).filter((i) => a.hp[i] > 0); };
const quietly = (c: C, i: number) => view(c).pose[i] > 0;
const car = (c: C, p: PlayerState): Car | undefined => (p.vehicle === null ? undefined : host(c).s.vehicles[p.vehicle]);
const pace = (v: { velocity: Vec3 }) => Math.hypot(v.velocity[0], v.velocity[2]);
/** As they are out here: a cart as fast as somebody walks is not looked at, and neither is anybody who walks. */
const DRIVES = 3.3;
/** With dogs behind them nobody strolls, and a trot is what everybody does. */
const runs = (c: C) => (host(c).s.stroll ? 2.6 : 4);
const lit = (p: Vec3) => FIRES.some((f) => flat(at(f.at), p) < LIT);

// ---- The camp. It is there before anybody comes out of the building, and it does not wait for them.
const crew = (k: number): Action[] => FIRES[k].men.map(([unit, dx, dz]) => ({ spawn: { unit, at: at([FIRES[k].at[0] + dx, FIRES[k].at[1] + dz]), pose: 'guard', group: fire(k), fixed: true, contingent: FIRES[k].who } }));
/** Also from the act before, so that it does not appear out of nothing. */
export function camped(c: C) {
  if (mark(c, 'rd/camp')) {
    for (const k of FIRES.keys()) { for (const a of crew(k)) c.act(a); engage(c, fire(k)); }
    SEEKERS.forEach((way, k) => { c.act(one(seeker(k), 'levy', at(way[0]))); engage(c, seeker(k)); });
  }
  gestures(c);
  FIRES.forEach((f, k) => {
    const heat = c.counters['rd/heat' + k] ?? 0, watched = heat > 0.3 ? nearestTo(c, at(f.at)) : undefined;
    alive(c, fire(k)).forEach((i) => {
      if (!quietly(c, i)) return;
      const n = slots(c, fire(k)).indexOf(i), [, dx, dz, does] = f.men[n], home = at([f.at[0] + dx, f.at[1] + dz]), g = host(c);
      const asleep = does === 'sleep' || does === 'nap', stays = does === 'hurt';
      // Somebody at every fire looks up first. When it is worse they stand, and those who sleep wake.
      if (c.counters['rd/busy'] === view(c).id[i]) return;
      if (watched && !stays && heat > (asleep || n % 2 ? 0.65 : 0.3)) { if (gesture(g, i, null)) doing(c, i, 'stand', watched.position); return; }
      if (flat(where(c, i), home) > 0.3) { if (gesture(g, i, null)) towards(c, i, home, 1.2); return; }
      const [x, , z] = where(c, i), to = at(f.at);
      gesture(g, i, does, { yaw: Math.atan2(x - to[0], z - to[2]) });
    });
  });
  seekers(c);
}
function nearestTo(c: C, to: Vec3) { return living(c).sort((a, b) => flat(a.position, to) - flat(b.position, to))[0] as PlayerState | undefined; }
/** Each goes his round, and stops in front of whoever comes across him. It is never the one. */
function seekers(c: C) {
  const n = c.counters;
  SEEKERS.forEach((way, k) => {
    const [i] = alive(c, seeker(k));
    if (i === undefined || !quietly(c, i)) return;
    const key = 'rd/seek' + k, leg = n[key] ?? 1, here = where(c, i), stop = since(c, key + '/stop');
    const p = c.id === ROAD ? living(c).find((q) => q.vehicle === null && flat(q.position, here) < 3.2) : undefined;
    if (p && (stop < 0 || stop > 25)) { n[key + '/stop'] = c.tick; cue(c, 'road/asks'); if (mark(c, 'rd/say/seek')) c.act(LINES.seek); }
    const t = since(c, key + '/stop');
    if (t >= 0 && t < 4) { const who = nearestTo(c, here); return doing(c, i, t < 2.5 ? 'talk' : 'stand', who?.position); }
    if (towards(c, i, at(way[leg]), 1.1)) n[key] = (leg + 1) % way.length;
  });
}

// ---- How it feels to them. One number for each fire: who runs, strikes or drives fast raises it, and it goes on to the next fire.
function uneasy(c: C) {
  const n = c.counters, g = host(c), him = championAt(c);
  for (const p of living(c)) if (c.posture(p.id) === 'melee' || c.posture(p.id) === 'fire') { n['rd/struck'] = c.tick; n['rd/struck/x'] = p.position[0]; n['rd/struck/z'] = p.position[2]; }
  FIRES.forEach((_, k) => { if (n['rd/hurt' + k] === undefined && hurt(c, fire(k))) { mark(c, 'rd/hurt' + k); n['rd/heat' + k] = 1.3; } });
  if (c.tick % 5) return;
  const was = FIRES.map((_, k) => n['rd/heat' + k] ?? 0), dt = 5 / 30;
  FIRES.forEach((f, k) => {
    const men = alive(c, fire(k)).filter((i) => quietly(c, i)), here = at(f.at, 1.3);
    if (!men.length) { n['rd/heat' + k] = 0; return; }
    let up = 0;
    for (const p of living(c)) {
      const d = flat(p.position, here), v = car(c, p), near = 1 - d / 34;
      if (d > LOOKS || g.world.covered(here[0], here[1], here[2], p.position[0], p.position[1] + 1.2, p.position[2])) continue;
      if (v ? pace(v) > DRIVES && v.occupants[0] === p.id : pace(p) > runs(c)) up += 0.5 * near;
      // In the dark nobody sees what somebody has in his hand.
      if (!g.s.weaponsLowered && d < LIT + 3) up += 0.55 * near;
    }
    if (since(c, 'rd/struck') >= 0 && since(c, 'rd/struck') < 0.2 && Math.hypot(n['rd/struck/x'] - here[0], n['rd/struck/z'] - here[2]) < LOOKS) up += 2.6;
    // Never quite as bad as where it began. So it runs out at some distance, and it does not go round in circles.
    const others = Math.max(0, ...FIRES.map((q, j) => (j !== k && flat(at(q.at), here) < 36 ? was[j] * 0.78 : 0)));
    let now = was[k] + up * dt;
    if (now < others) now = Math.min(others, now + 0.28 * dt);
    else if (!up) now -= (him && flat(him, here) < 14 ? 0.4 : 0.1) * (n['rd/helped'] !== undefined ? 1.6 : 1) * dt;
    now = n['rd/heat' + k] = Math.max(0, Math.min(1.3, now));
    const step = now >= 1 ? 3 : now >= 0.65 ? 2 : now > 0.3 ? 1 : 0, before = n['rd/step' + k] ?? 0;
    // Once in a while. Nobody stands up twice in a second.
    if (step > before && (since(c, 'rd/cue' + k + '/' + step) < 0 || since(c, 'rd/cue' + k + '/' + step) > 9)) {
      n['rd/cue' + k + '/' + step] = c.tick;
      cue(c, step > 1 ? 'road/up' + k : 'road/turn' + k);
      if (mark(c, 'rd/say/hey')) c.act(LINES.hey);
    }
    n['rd/step' + k] = step < before && now > [0, 0.2, 0.5, 0.8][before] ? before : step;
    if (Math.abs((g.runtime.prop('road/heat' + k)?.position[0] ?? 0) - Math.round(now * 100)) >= 5) c.act({ moveProp: 'road/heat' + k, at: [Math.round(now * 100), 0, 0] });
    // Those who have had enough get up. Never more than six in the whole camp: it is a scuffle, and it is not a wave.
    // Only for a blow or a blade: whoever merely runs past them for long made them jump up and sit down again (`calmer`) every two seconds.
    if (step === 3 && up > 0 && (!g.s.weaponsLowered || (since(c, 'rd/struck') >= 0 && since(c, 'rd/struck') < 9))) for (const i of men) if (f.men[slots(c, fire(k)).indexOf(i)][3] !== 'hurt' && awake(c).length < 6) { rise(c, fire(k), i); mark(c, 'rd/fight'); }
  });
}
const awake = (c: C) => [...FIRES.keys()].flatMap((k) => alive(c, fire(k))).concat(alive(c, RIDERS)).filter((i) => !quietly(c, i));
/** Whoever puts his hands down is asked nothing more. The other side has had no reason either. */
function calmer(c: C) {
  const g = host(c), a = g.s.army, up = awake(c), t = since(c, 'rd/struck');
  const drawn = c.players.some((p) => c.posture(p.id) !== 'lowered');
  if (drawn) c.counters['rd/drawn'] = c.tick;
  if (!g.s.weaponsLowered && since(c, 'rd/drawn') > 3 && !hunted(c).length) c.act({ weaponsLowered: true, allowRaise: true });
  if (hunted(c).length) return;
  if (!up.length || (t >= 0 && t < 9) || !g.s.weaponsLowered) return;
  if (since(c, 'rd/enough') < 0 || since(c, 'rd/enough') > 15) { c.act(LINES.enough); cue(c, 'road/enough'); }
  c.counters['rd/enough'] = c.tick;
  for (const i of up) { pose(g, i, 'patrol'); a.steady[i] = 4e9; a.calm[i] = 1; }
  for (const k of FIRES.keys()) { c.counters['rd/heat' + k] = Math.min(0.5, c.counters['rd/heat' + k] ?? 0); c.counters['rd/hurt' + k] = c.tick; }
}
/** Everybody else who was still after somebody. There is nobody left who would thank them for it. */
function givesUp(c: C) {
  const g = host(c), a = g.s.army, v = a.view, mine = new Set([...FIRES.keys()].map(fire).concat(SEEKERS.map((_, k) => seeker(k)), RIDERS, BEHIND, ABOVE, DOGS, c.counters.spared === undefined ? [] : 'champion').map((id) => a.groups.indexOf(id)));
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && !mine.has(a.group[i]) && c.players.some((p) => flat(p.position, where(c, i)) < 150)) pose(g, i, 'flee');
  // And once nobody can see them they are gone.
  // So is whoever still waits outside the ring for a round that never came (waits.ts), the Champion on his horse among them.
  const flees = 7, waits = (i: number) => /^(wait\/|champion$)/.test(a.groups[a.group[i]] ?? '');
  if (c.tick % 30 === 0) for (let i = v.count - 1; i >= 0; i--) if (a.hp[i] > 0 && (v.pose[i] === flees || waits(i)) && !mine.has(a.group[i]) && unseen(c, where(c, i))) g.runtime.retire(v.id[i]);
}
/** Nobody of them would notice if he were not there any more: too far, or a wall in between, or behind their backs. */
const unseen = (c: C, at: Vec3, near = 45) => { const d = Math.min(...c.players.map((p) => flat(p.position, at))); return d > 62 || (d > near && hidden(host(c), ...at)); };

// ---- The people. They walk on the trail of whoever leads them, two by two, as fast as the slowest.
const ALL = [...PRISONERS, ...OTHERS].map(([id]) => id);
/** In the order in which prop `road/who` counts them. */
export const PEOPLE: readonly string[] = ALL;
const KEPT = 96, STEP = 0.8;
/** Those who are with you now. */
export const members = (c: C) => ALL.filter((id) => c.counters['rd/in/' + id] === 1 && c.person(id));
export const limps = (c: C) => ALL[c.counters['rd/limp'] ?? -1] as string | undefined;
export const sleeps = (c: C) => ALL[c.counters['rd/sleep'] ?? -1] as string | undefined;
export const bears = (c: C) => ALL[c.counters['rd/bear'] ?? -1] as string | undefined;
/** The number of the vehicle somebody lies in. */
export const rides = (c: C, id: string) => c.counters['rd/car/' + id];
const crumb = (c: C, k: number): Vec3 => { const n = c.counters, i = ((k % KEPT) + KEPT) % KEPT; return [n['rd/x' + i], n['rd/y' + i], n['rd/z' + i]]; };
function drop(c: C, p: ArrayLike<number>) {
  const n = c.counters, k = (n['rd/n'] = (n['rd/n'] ?? -1) + 1), i = k % KEPT;
  [n['rd/x' + i], n['rd/y' + i], n['rd/z' + i]] = [p[0], p[1], p[2]].map((v) => Math.round(v * 100) / 100);
}
/** A point so many steps behind the front of the group. */
function along(c: C, k: number): Vec3 {
  const n = c.counters['rd/n'], q = Math.max(0, n - KEPT + 1, Math.min(n, k)), i = Math.floor(q), a = crumb(c, i), b = i < n ? crumb(c, i + 1) : a, t = q - i;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
/** The way there by the map, one crumb after another. */
function route(c: C, from: Vec3, to: Vec3): number[][] {
  const { land } = host(c), a = land.near(from, 6), b = a < 0 ? -1 : land.near(to, 6, land.part[a]), corners: number[][] = [];
  if (b >= 0 && a !== b) { land.spread(a, 1500, b); const way = land.route(b); if (way) for (let i = 3; i < way.length - 3; i += 3) corners.push([way[i], way[i + 1], way[i + 2]]); }
  corners.push([...to]);
  const out: number[][] = [];
  let p: number[] = [...from];
  for (const q of corners) { out.push(...line(p, q)); p = q; }
  return out;
}
function line(p: ArrayLike<number>, q: ArrayLike<number>): number[][] { const m = Math.max(1, Math.floor(flat(p, q) / STEP)); return Array.from({ length: m }, (_, k) => [0, 1, 2].map((i) => p[i] + ((q[i] - p[i]) * (k + 1)) / m)); }
/** Up on the road. */
const above = (p: Vec3) => local(p)[2] < -94 && p[1] > -34.6;
export const leader = (c: C) => c.players.find((p) => p.id === c.counters['rd/leader'] && p.health > 0);
export const front = (c: C): Vec3 | undefined => (c.counters['rd/n'] === undefined ? undefined : along(c, c.counters['rd/at']));
/** Metres from the leader at which they stop and call, and at which they go on. */
const FAR = 24, NEAR = 12, PATIENCE = 25;

/** Who is with you: everybody who has come out, or was right behind you. The rest have found another way. */
/** A saved game that no longer fits begins the act afresh, and then nobody has led them out: they sat in their cells behind a shut door, and he with them. */
function comeOut(c: C) {
  if (c.counters.away !== undefined || !mark(c, 'rd/fresh')) return;
  [...PRISONERS, ...OTHERS].forEach(([id, x, z], k) => {
    const h = c.person(id);
    if (h && flat(h.position, at([x, z])) < 2) { const [X, Y, Z] = on(c, [DOOR[0] - 1.5 - 1.2 * (k % 2), DOOR[1] - 1 - 1.3 * Math.floor(k / 2)]); h.position = [X, Y, Z]; }
  });
}
function joins(c: C) {
  const n = c.counters, up = living(c).filter((p) => outside(p.position)), first = c.elapsed < 1;
  if (!first && c.tick % 15) return;
  for (const id of ALL) {
    const h = c.person(id);
    if (!h || n['rd/in/' + id] !== undefined) continue;
    // Keep their route to the yard until they emerge. A friend on the other side
    // of the cell wall can already be within the first group's joining distance.
    if (n.away !== undefined && !outside(h.position) && h.mode !== 'follow') continue;
    if (first && outside(h.position) ? !up.some((p) => flat(p.position, h.position) < 90) : !up.some((p) => flat(p.position, h.position) < (first ? 34 : 8))) continue;
    n['rd/in/' + id] = 1;
    c.act({ person: id, mode: 'wait' });
  }
  const us = members(c), index = (id: string) => ALL.indexOf(id);
  // One of them has hurt his foot on the way out, and one has not been awake for two days.
  if (n['rd/limp'] === undefined && us.length > 1) n['rd/limp'] = index(us[1]);
  if (n['rd/sleep'] === undefined && us.length > 3) {
    // Whoever stands nearest takes him on his back, and lifts him: from two metres away he was on it in one step.
    const s = us[us.length - 1], is = c.person(s)!.position, b = us.filter((id) => id !== s && index(id) !== n['rd/limp']).sort((p, q) => flat(c.person(p)!.position, is) - flat(c.person(q)!.position, is))[0];
    n['rd/sleep'] = index(s); n['rd/bear'] = index(b);
    if (flat(c.person(b)!.position, is) > 0.3) delete n['rd/heave/n'], n['rd/heave'] = Math.max(OVER, Math.ceil(flat(c.person(b)!.position, is) / 0.08));
  }
  tellWho(c);
}
function tellWho(c: C) {
  const n = c.counters, is = [n['rd/limp'] ?? -1, n['rd/sleep'] ?? -1, n['rd/bear'] ?? -1] as Vec3, was = c.prop('road/who')?.position;
  if (was?.some((v, i) => v !== is[i])) c.act({ moveProp: 'road/who', at: is });
}
/** Why the group stands. '' while it walks. */
function halted(c: C): '' | 'down' | 'fear' | 'far' | 'laid' {
  const n = c.counters, p = leader(c), f = front(c);
  if (!p || !f) return 'far';
  if (!row(c).length) return '';
  if (awake(c).concat(hunted(c)).some((i) => flat(where(c, i), f) < 14)) return 'fear';
  // Hooves above them. Nobody has to be told twice.
  if (passing(c)) return 'down';
  // Nobody walks on without the one who lies there.
  if (laid(c) && !c.players.some((q) => q.carrying === sleeps(c))) return 'laid';
  if (p.stance === 'crouch' && flat(p.position, f) < 9) return 'down';
  const d = flat(p.position, f);
  // They wait for twenty-five seconds in all. After that they know who they are walking with, and go where they saw you go.
  // With dogs behind them nobody stands about: they run where they saw him run.
  if (n['rd/h/behind'] === undefined && (n['rd/waited'] ?? 0) < PATIENCE && (n['rd/far'] !== undefined ? d > NEAR : d > FAR)) {
    if (mark(c, 'rd/far')) { cue(c, 'road/wait'); if (mark(c, 'rd/say/wait')) c.act(LINES.wait); }
    return 'far';
  }
  delete n['rd/far'];
  return '';
}
/** Metres in a second: as fast as the slowest of those on their feet, and faster with dogs behind them. */
export const groupPace = (c: C) => (hunting(c) ? HUNTED : c.counters['rd/h/laid'] === undefined ? slowest(c) : Math.max(2.1, slowest(c)));
function slowest(c: C) {
  const us = members(c).filter((id) => rides(c, id) === undefined), lame = limps(c), p = leader(c);
  // Nobody to wait for them: two take him under the arms, and they hurry.
  if (c.counters['rd/alone'] !== undefined) return 2.7;
  if (lame && us.includes(lame)) {
    // Somebody walks beside him with an arm round him.
    const h = c.person(lame)!, held = living(c).some((q) => q.vehicle === null && flat(q.position, h.position) < 2.3);
    return held ? 1.65 : 1.45;
  }
  const s = sleeps(c);
  if (s && us.includes(s)) return 1.6;
  return p?.vehicle === null || !us.length ? 1.8 : 1.9;
}
/** Those with a place in the row, front to back. The lame one first, so that nobody loses him. */
const row = (c: C) => { const us = members(c).filter((id) => rides(c, id) === undefined), s = sleeps(c), l = limps(c); return us.filter((id) => id !== s || (!us.includes(bears(c)!) && !laid(c))).sort((a, b) => Number(b === l) - Number(a === l)); };
// The map can join a landing and the ramp below in one straight line. The
// errand looks for a floor at most 60 cm above that line. Keep the level
// part in the route so a walker cannot fall through to the room underneath.
function keepLanding(c: C, id: string) {
  const g = host(c), way = g.s.errands[id]?.way;
  if (!way) return;
  for (let i = way.length - 3; i >= 3; i -= 3) {
    const x = way[i - 3], y = way[i - 2], z = way[i - 1], dy = way[i + 1] - y;
    if (dy >= -0.6) continue;
    const dx = way[i] - x, dz = way[i + 2] - z, steps = Math.ceil(Math.hypot(dx, dz) / STEP);
    let floor = y;
    const points: number[] = [];
    for (let k = 1; k < steps; k++) {
      const t = k / steps, X = x + t * dx, Z = z + t * dz, Y = g.world.groundHeight(X, Z, floor + 0.4);
      if (Math.abs(Y - floor) > 0.6) break;
      floor = Y;
      if (Y > y + t * dy + 0.3) points.push(X, Y, Z);
    }
    if (points.length) way.splice(i, 0, ...points);
  }
}
/** The row keeps 1.3 m behind its leader. Closer than this to somebody's place he has come back to them, and they stand so far aside, in metres from the middle. */
const OPENS = 1.15, ASIDE = 0.95;
/** So much faster than the row goes whoever has to catch up with it, metres a second. */
const HURRIES = 0.5;
function people(c: C) {
  const n = c.counters, g = host(c);
  comeOut(c);
  joins(c);
  const us = members(c), out = living(c).filter((p) => outside(p.position));
  // Whoever leads stays the one, until he is gone or somebody else is much nearer to them.
  let p = leader(c);
  const f = front(c) ?? (us.length ? c.person(us[0])!.position : undefined);
  if (out.length && (!p || (f && flat(p.position, f) > FAR && out.some((q) => flat(q.position, f) < NEAR)))) {
    p = f ? [...out].sort((a, b) => flat(a.position, f) - flat(b.position, f))[0] : out[0];
    n['rd/leader'] = p.id;
  }
  // Somebody who only stands there does not hold them up when a friend walks on.
  if (p && f) {
    const was = p, goal = roadGoal(c);
    n['rd/idle'] = pace(was) < 0.3 ? (n['rd/idle'] ?? 0) + 1 : 0;
    const on_ = n['rd/idle'] > 90 && out.find((q) => q !== was && flat(q.position, f) < FAR && (pace(q) > 0.5 || flat(q.position, goal) < flat(was.position, goal) - 3));
    if (on_) { p = on_; n['rd/leader'] = p.id; n['rd/idle'] = 0; }
  }
  if (!p) return;
  if (n['rd/n'] === undefined) { drop(c, p.position); n['rd/at'] = 0; }
  // Too often left behind: they find the way over the bank by themselves, until he is back with them.
  const alone = us.length > 0 && f !== undefined && (n['rd/waited'] ?? 0) >= PATIENCE && (flat(f, p.position) > (n['rd/alone'] === undefined ? FAR : NEAR) || (n['rd/alone'] !== undefined && above(f)));
  if (alone !== (n['rd/alone'] !== undefined)) { n['rd/n'] = Math.min(n['rd/n'], Math.ceil(n['rd/at'])); if (alone) mark(c, 'rd/alone'); else delete n['rd/alone']; }
  if (alone) {
    const end = crumb(c, n['rd/n']), to = bank(end);
    if (n['rd/n'] - n['rd/at'] < 6 && flat(end, at(TOWN)) > 1.5) for (const q of (to === FOOT ? route(c, end, on(c, to)) : line(end, on(c, to, -26))).slice(0, 40)) drop(c, q);
    // Up there they are heard before they are seen.
    if (above(f!) && mark(c, 'rd/say/late')) { cue(c, 'road/late'); c.act(LINES.late); }
  }
  // The trail. Whoever has jumped, fallen or driven far ahead is found by the map.
  const last = crumb(c, n['rd/n']), gap = flat(last, p.position), behind = n['rd/n'] - n['rd/at'], ok = !alone && p.stance !== 'air' && p.stance !== 'mantle';
  if (ok && gap >= STEP && behind < KEPT - 24) {
    // Whoever turns round and comes back to them has not made a longer way. The loop goes.
    let back = Math.ceil(n['rd/at']);
    while (back < n['rd/n'] - 3 && flat(crumb(c, back), p.position) > STEP * 1.2) back++;
    if (back < n['rd/n'] - 3) n['rd/n'] = back;
    else if (gap < 2.5) drop(c, p.position);
    else if (c.tick % 10 === 0) for (const q of route(c, last, p.position).slice(0, KEPT - 24 - Math.ceil(behind))) drop(c, q);
  }
  const why = us.length ? halted(c) : '', here = along(c, n['rd/at']);
  if (why === 'far') n['rd/waited'] = (n['rd/waited'] ?? 0) + 1 / 30;
  // With all of them in the cart there is nobody who could fall behind.
  if (us.length && !row(c).length) { n['rd/at'] = n['rd/n']; delete n['rd/far']; }
  // A step behind him, and right behind him if he stands beside the lame one.
  if (!why && flat(here, p.position) > (p.vehicle === null ? 1.3 : 3.4)) {
    const k = Math.floor(n['rd/at']), len = Math.max(0.3, flat(along(c, k), along(c, k + 1)));
    n['rd/at'] = Math.min(n['rd/n'], n['rd/at'] + groupPace(c) / 30 / len);
  }
  if (!us.length) { n['rd/at'] = n['rd/n']; return; }
  boards(c, us);
  const walkers = row(c);
  walkers.forEach((id, k) => {
    const h = c.person(id)!;
    if (climbsOut(c, id)) return;
    const back = Math.floor(k / 2) * 1.15 + 0.2, base = along(c, n['rd/at'] - back / STEP), next = along(c, n['rd/at'] - back / STEP + 1.5);
    const d = Math.max(0.01, flat(base, next)), hand = k % 2 ? 1 : -1, car = towardsCar(c, id);
    const beside = (off: number): Vec3 => (d < 0.05 ? base : [base[0] + ((next[2] - base[2]) / d) * off, base[1], base[2] - ((next[0] - base[0]) / d) * off]);
    // Whoever turns round and walks into the row walks between them. They stood shoulder to shoulder, and nobody ever got past his own people.
    const opens = us.length > 1 && living(c).some((q) => q.vehicle === null && flat(q.position, base) < OPENS) && !g.world.blocked(...beside(hand * ASIDE), 0.3, 1.5);
    const to: Vec3 = car ?? beside(hand * (opens ? ASIDE : walkers.length > 1 ? 0.45 : 0));
    const far = flat(h.position, to), errand = g.s.errands[id];
    if (why === 'down' || why === 'fear') { h.mode = 'hide'; h.hideAt = [...h.position]; delete g.s.errands[id]; return; }
    if (h.mode !== 'wait') h.mode = 'wait';
    // The trail is still too short for him: all of them would have the same place, its first step. He stands where he is, near it, and in nobody.
    // Not further off than he can make good: whoever is five metres behind walks on an errand, slower than the row.
    if (!car && n['rd/at'] - back / STEP < Math.max(0, n['rd/n'] - KEPT + 1) && flat(h.position, base) < Math.min(3.5, 0.8 + back) && Math.abs(h.position[1] - base[1]) < 1.2) {
      if (errand) delete g.s.errands[id];
      return;
    }
    // Still on the way out of the building, or left behind somewhere.
    if (far > 5 && Math.abs(h.position[1] - to[1]) < 40) {
      if (!errand || (c.tick + k * 7) % 45 === 0) {
        c.act({ person: id, to, pace: far > 12 ? 'run' : 'walk' });
        // A walk is slower than the row: the lame one, five metres behind at the door, was thirteen behind at the fires.
        const sent = g.s.errands[id];
        if (sent && !sent.run) sent.pace = groupPace(c) + HURRIES;
        if (!outside(h.position)) keepLanding(c, id);
      }
      return;
    }
    if (errand) delete g.s.errands[id];
    if (far < 0.01) return;
    const w = g.world, most = Math.min(far, ((far > 1 ? 2.9 : 2.5) + (hunting(c) ? 1 : 0)) / 30) / far, x = h.position[0] + (to[0] - h.position[0]) * most, z = h.position[2] + (to[2] - h.position[2]) * most, y = w.groundHeight(x, z, h.position[1] + 0.7);
    h.position = [x, Math.abs(y - h.position[1]) < 0.55 ? y : h.position[1], z];
  });
  // On his back. He does not wake.
  const s = sleeps(c), b = bears(c), on_ = s && b && rides(c, s) === undefined ? c.person(b) : undefined;
  if (s && on_ && !laid(c)) {
    const h = c.person(s)!, back: Vec3 = [on_.position[0], on_.position[1] + 0.02, on_.position[2]], cart = host(c).s.vehicles[n['rd/lies'] ?? -1];
    h.mode = 'drag';
    if (cart) {
      // He goes on sleeping in the cart until somebody stands beside it and takes him.
      // placed: he lies in the bed of the car and goes along with it.
      h.position = inCar(cart, BEDS[cart.kind]![n['rd/lies/bed'] ?? 0]);
      if (n['rd/off/' + b] === undefined && flat(on_.position, besides(cart, on_.position)) < 0.7) { delete n['rd/lies']; delete n['rd/lies/bed']; n['rd/heave'] = OVER; delete n['rd/heave/n']; }
    } else if (n['rd/heave']) {
      // How far he still is from that back shrinks evenly, and he goes along with it. After a back that walks on he went faster and faster, 7.8 m/s in the end.
      if (n['rd/heave/n'] === undefined) { n['rd/heave/n'] = n['rd/heave']; back.forEach((q, j) => { n['rd/heave/' + j] = h.position[j] - q; }); }
      const u = --n['rd/heave'] / n['rd/heave/n'];
      h.position = [0, 1, 2].map((j) => back[j] + n['rd/heave/' + j] * u) as Vec3;
      if (!n['rd/heave']) for (const k of ['', '/n', '/0', '/1', '/2']) delete n['rd/heave' + k];
    } else h.position = back;
  }
  if (c.elapsed > 9 && limps(c) && !why && mark(c, 'rd/say/limp')) c.act(LINES.limp);
  if (since(c, 'rd/say/limp') > 2.2 && mark(c, 'rd/say/no')) c.act(LINES.no);
}

// ---- A cart, a truck, whatever has a flat place behind the driver. They lie down in it, and somebody puts a blanket over them.
const ROOM: Partial<Record<string, number>> = { golfCart: 3, pickup: 6 };
/** Where each of them lies, in the metres of the vehicle: right, up, back. */
const BEDS: Partial<Record<string, Vec3[]>> = {
  golfCart: [[-0.34, 0.72, 0.95], [0.34, 0.72, 0.95], [0, 0.86, 1.05]],
  pickup: [[-0.6, 0.72, 1.5], [0, 0.72, 1.5], [0.6, 0.72, 1.5], [-0.6, 0.72, 2.3], [0, 0.72, 2.3], [0.6, 0.72, 2.3]],
};
export const roomFor = (kind: string) => ROOM[kind] ?? 0;
type Wheels = ReturnType<typeof host>['s']['vehicles'][number];
/** A place in the metres of a car: right of its middle, up, back. */
const inCar = (v: Wheels, [x, y, z]: Vec3): Vec3 => [v.position[0] + Math.cos(v.yaw) * x + Math.sin(v.yaw) * z, v.position[1] + y, v.position[2] - Math.sin(v.yaw) * x + Math.cos(v.yaw) * z];
const fromCar = (v: Wheels, p: ArrayLike<number>): [right: number, back: number] => { const dx = p[0] - v.position[0], dz = p[2] - v.position[2]; return [dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw), dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw)]; };
/** Ticks for getting in or out over the side, and how near one stands before one does. */
const OVER = 16, REACH = 1.9;
/** Getting out: so long for one of them, and so much later the next one. */
const DOWN = 24, NEXT = 9;
/** Beside the bed, on the side where he already is. */
function besides(v: Wheels, p: ArrayLike<number>): Vec3 { return inCar(v, [(fromCar(v, p)[0] < 0 ? -1 : 1) * (handling[v.kind].width + 0.42), 0, BEDS[v.kind]![0][2]]); }
/** Whoever has been told to get in goes there first. For the one who sleeps it is the one who carries him that goes. */
function towardsCar(c: C, id: string): Vec3 | undefined {
  const n = c.counters, s = sleeps(c), k = n['rd/to/' + id] ?? (id === bears(c) ? n['rd/lies'] : undefined) ?? (s && id === bears(c) && rides(c, s) === undefined ? n['rd/to/' + s] : undefined), v = k === undefined ? undefined : host(c).s.vehicles[k];
  return v && besides(v, c.person(id)!.position);
}
/** Down over the side: he sits up, waits until the one before him is off, slides to the edge and stands. */
function climbsOut(c: C, id: string) {
  const n = c.counters, left = n['rd/off/' + id];
  if (left === undefined) return false;
  if (left > DOWN) { n['rd/off/' + id] = left - 1; return true; }
  const h = c.person(id)!, x = n['rd/off/x' + id], z = n['rd/off/z' + id];
  h.position = [h.position[0] + (x - h.position[0]) / left, h.position[1], h.position[2] + (z - h.position[2]) / left];
  h.position[1] += (host(c).world.groundHeight(x, z, h.position[1] + 0.4) - h.position[1]) / left;
  if (left > 1) n['rd/off/' + id] = left - 1;
  else for (const q of ['', 'x', 'z']) delete n['rd/off/' + q + id];
  return true;
}
function boards(c: C, us: string[]) {
  const n = c.counters, g = host(c), all = g.s.vehicles, foot = us.filter((id) => rides(c, id) === undefined);
  const lying = (k: number) => us.filter((id) => rides(c, id) === k), calls = (k: number) => us.filter((id) => n['rd/to/' + id] === k);
  const forget = (id: string) => { delete n['rd/to/' + id]; delete n['rd/to/at' + id]; };
  all.forEach((v, k) => {
    const room = roomFor(v.kind), inside = lying(k), coming = calls(k);
    if (!room || (!inside.length && !v.occupants.length)) { coming.forEach(forget); return; }
    const still = pace(v) < 0.6, there = flat(v.position, at(TOWN)) < 10 || (flat(v.position, at(FOOT)) < 14 && v.position[1] < -35);
    if (v.occupants.length) delete n['rd/left/' + k];
    else mark(c, 'rd/left/' + k);
    const waits = still && !there && v.health > 0 && v.occupants.length > 0;
    if (!waits) coming.forEach(forget);
    // They are there, or it goes no further because the bank is too steep, or it burns, or whoever drove it has got out and gone.
    if (inside.length && (v.health <= 0 || (still && there) || (since(c, 'rd/left/' + k) > 1.5 && !living(c).some((q) => flat(q.position, v.position) < 6)))) {
      inside.forEach((id, i) => {
        const h = c.person(id)!, s = i % 2 ? 1 : -1, spot = (side: number) => inCar(v, [side * 1.7, 0, i >> 1]), free = (p: Vec3) => !g.world.blocked(p[0], g.world.groundHeight(p[0], p[2], v.position[1] + 0.8) + 0.05, p[2], 0.24, 1.5), to = free(spot(s)) || !free(spot(-s)) ? spot(s) : spot(-s);
        const bed = n['rd/bed/' + id];
        delete n['rd/car/' + id]; delete n['rd/up/' + id]; delete n['rd/bed/' + id];
        if (id === sleeps(c) && bears(c) && !laid(c)) {
          // Whoever is nearest takes him, and not only the one who had him before.
          const near = us.filter((q) => q !== id && q !== limps(c)).sort((a, b) => flat(c.person(a)!.position, v.position) - flat(c.person(b)!.position, v.position))[0];
          n['rd/lies'] = k; n['rd/lies/bed'] = bed ?? 0;
          if (near && near !== bears(c)) { n['rd/bear'] = ALL.indexOf(near); tellWho(c); }
          return;
        }
        h.mode = 'wait'; n['rd/off/' + id] = DOWN + NEXT * i; n['rd/off/x' + id] = to[0]; n['rd/off/z' + id] = to[2];
      });
      cue(c, 'road/out');
      return;
    }
    if (waits && inside.length + coming.length < room && c.tick % 6 === 0) {
      // First the one who sleeps, then the one who limps, then whoever is nearest.
      const s = sleeps(c), l = limps(c), rank = (id: string) => (id === s ? -9 : id === l ? -8 : 0) + flat(c.person(id)!.position, v.position) / 10;
      const next = foot.filter((id) => flat(c.person(id)!.position, v.position) < 7.5 && n['rd/to/' + id] === undefined && n['rd/off/' + id] === undefined).sort((a, b) => rank(a) - rank(b))[0];
      if (next) { delete g.s.errands[next]; n['rd/to/' + next] = k; n['rd/to/at' + next] = c.tick; coming.push(next); }
    }
    // Each goes up to it, and then in over the side.
    if (waits) for (const id of coming) {
      const h = c.person(id)!, took = c.tick - n['rd/to/at' + id], d = Math.min(flat(h.position, besides(v, h.position)) + REACH - 0.5, flat(h.position, inCar(v, BEDS[v.kind]![0])));
      if (d > REACH && (took < 75 || d > 3.2)) { if (took > 240) forget(id); continue; }
      const taken = lying(k).map((q) => n['rd/bed/' + q]), bed = [...Array(room).keys()].find((q) => !taken.includes(q));
      if (bed === undefined) { forget(id); continue; }
      forget(id); delete g.s.errands[id];
      n['rd/car/' + id] = k; n['rd/bed/' + id] = bed; n['rd/up/' + id] = OVER;
      if (id === sleeps(c)) { delete n['rd/lies']; delete n['rd/lies/bed']; delete n['rd/heave']; delete n['rd/heave/n']; }
      if (!inside.length) cue(c, 'road/ride');
      inside.push(id); cue(c, 'road/in');
    }
    for (const id of lying(k)) {
      const h = c.person(id)!, to = inCar(v, BEDS[v.kind]![n['rd/bed/' + id] ?? 0]), left = n['rd/up/' + id] ?? 1, u = 1 / left, up = Math.min(1, 2 / left);
      h.mode = 'drag';
      h.position = [h.position[0] + (to[0] - h.position[0]) * u, h.position[1] + (to[1] - h.position[1]) * up, h.position[2] + (to[2] - h.position[2]) * u];
      if (left > 1) n['rd/up/' + id] = left - 1; else delete n['rd/up/' + id];
    }
  });
}

// ---- The cart that is too heavy
function lift(c: C) {
  const n = c.counters, g = host(c), men = alive(c, fire(2)), calm = men.length > 1 && men.every((i) => quietly(c, i)) && (n['rd/heat2'] ?? 0) < 0.6;
  // Somebody who only looks round for a moment has not let go of his end.
  if (calm) n['rd/lift/calm'] = c.tick;
  const ok = n['rd/lift/calm'] !== undefined && c.tick - n['rd/lift/calm'] < 60 && n['rd/helped'] === undefined;
  if (c.prop('road/lift')?.active !== ok) c.act({ setProp: 'road/lift', active: ok });
  if (ok && living(c).some((p) => flat(p.position, g.runtime.prop('road/lift')!.position) < 8) && mark(c, 'rd/say/lift')) { c.act(LINES.lift); cue(c, 'road/lift/asks'); }
  if (c.used('road/lift') && mark(c, 'rd/helped')) { c.act(LINES.thanks); cue(c, 'road/helped');
    c.act({piece:'cart waits',do:'remove'}); c.act({piece:'cart loaded',do:'start'}); }
}

// ---- The Champion, if he is on their side. A few steps behind the last of them, and slower than they are.
const HIS = 1.25;
export function championAt(c: C): Vec3 | null { return c.counters.spared === undefined ? null : whereabouts(c); }
function champion(c: C) {
  const n = c.counters, g = host(c), a = g.s.army, v = a.view, him = championAt(c);
  if (!him) return;
  const group = a.groups.indexOf('champion'), i = [...Array(v.count).keys()].find((k) => a.group[k] === group && a.boss[k] > 0 && a.hp[k] > 0);
  if (i === undefined) return;
  a.passive[i] = 1; a.calm[i] = 1; a.steady[i] = 4e9; a.orders[i] = 0; a.hp[i] = a.max[i];
  if (!v.pose[i]) pose(g, i, 'patrol');
  if (n['rd/n'] === undefined) return;
  // He was somewhere in the building. He comes out by the same door as they did.
  // He walks to the trail from wherever he finished the fight.
  if (n['rd/him'] === undefined) {
    if (flat(him, along(c, 0)) > 14) return void towards(c, i, along(c, 0), 3.4);
    mark(c, 'rd/him');
  }
  if (since(c, 'road/sir') >= 0 && since(c, 'road/sir') < 7) { const [r] = alive(c, RIDERS); return r === undefined ? undefined : void doing(c, i, 'stand', where(c, r)); }
  // His own place on the trail, so that he never cuts a corner through a fire.
  const last = n['rd/at'] - (Math.ceil(row(c).length / 2) * 1.15 + 5) / STEP;
  const start = Math.max(0, n['rd/n'] - KEPT + 1);
  n['rd/his'] = Math.max(n['rd/his'] ?? 0, start);
  const to = along(c, n['rd/his']), there = flat(him, to) < 1;
  // Slower than they are, but never so far behind that he is not there when somebody comes for one of them.
  // At the end they stand and look at the lights, and he comes up the bank as the last one. He stopped twenty metres short of them once.
  const ending = since(c, 'rd/end') >= 0, his = ending ? groupPace(c) + 0.4 : (last - n['rd/his']) * STEP > 12 ? groupPace(c) + 0.1 : HIS;
  if (there && n['rd/his'] < last) n['rd/his'] += his / 30 / STEP;
  if (!there && (!ending || n['rd/his'] < last || flat(him, to) > 1.6)) towards(c, i, to, flat(him, to) > 4 ? Math.max(1.35, his + 0.2) : his + 0.1);
  else if (there && n['rd/his'] < last) { const q = along(c, n['rd/his'] + 1); towards(c, i, [him[0] + (q[0] - him[0]) * 0.6, q[1], him[2] + (q[2] - him[2]) * 0.6], his); }
  else doing(c, i, 'stand', nearestTo(c, him)?.position);
  // They get up for him, and out of his way.
  FIRES.forEach((_, k) => { for (const j of alive(c, fire(k))) if (quietly(c, j) && !(v.flags[j] & 8) && flat(where(c, j), him) < 9.5) { room(c, j, him); tell(c, 'road/room'); } });
  SEEKERS.forEach((_, k) => { for (const j of alive(c, seeker(k))) if (quietly(c, j) && flat(where(c, j), him) < 6) room(c, j, him); });
}
function room(c: C, j: number, him: Vec3) {
  if (!gesture(host(c), j, null)) return;
  doing(c, j, 'salute', him);
}

// ---- The riders who have not heard. Three of them, once.
export type Answer = 'away' | 'silent' | 'tells';
/** What the man at the fire decides. Mostly it is how the evening was, and a little how you have just walked past him. */
export function verdict(c: C, k: number): Answer {
  const love = c.prop('love')?.position[0] ?? 0, n = c.counters, f = at(FIRES[k].at);
  const seen = members(c).filter((id) => rides(c, id) === undefined && flat(c.person(id)!.position, f) < 26).length;
  const sum = love + (n['rd/helped'] !== undefined ? 15 : 0) + (championAt(c) ? 10 : 0) - 45 * (n['rd/heat' + k] ?? 0) + (seen ? 0 : 6);
  return sum >= 20 ? 'away' : sum >= -6 ? 'silent' : 'tells';
}
const GALLOP = 6.4, TROT = 3.2;
/** Ticks after which a rider asks the map again, and how near to a corner of his way he takes the next one. */
const ASKS = 90, CORNER = 1.6, /** Squares he looks ahead. All the way at once took 65 ms. */ AHEAD = 32;
/** Where the k-th rider heads on his way there: the next corner of the way a horse has room on. In a straight line they stood before a row of parked cars for forty seconds and pushed each other. */
function heads(c: C, k: number, i: number, to: Vec3): Vec3 {
  const n = c.counters, { land } = host(c), key = 'rd/r/way' + k, from = where(c, i), next = (): Vec3 => [n[key + '/x'], 0, n[key + '/z']];
  if (n[key] === undefined || c.tick - n[key] >= ASKS || flat([n[key + '/tx'], 0, n[key + '/tz']], to) > 2 || (flat(next(), from) < CORNER && flat(next(), to) > 0.1)) {
    const a = land?.near(from, 3) ?? -1, b = a < 0 ? -1 : land.near(to, 3, land.part[a]);
    let at = to;
    if (b >= 0 && a !== b) {
      const m = land.spread(a, AHEAD, b, true);
      let end = b;
      // Further off than he looks: to where he is nearest to it.
      if (land.cost(b) < 0) for (let q = 0, best = Infinity; q < m; q++) { const j = land.reached[q], far = Math.hypot(land.x[j] - to[0], land.z[j] - to[2]); if (far < best) [best, end] = [far, j]; }
      const way = land.route(end) ?? [];
      if (end !== b && way.length) at = [way[way.length - 3], 0, way[way.length - 1]];
      for (let q = 3; q < way.length - 3; q += 3) if (flat([way[q], 0, way[q + 2]], from) >= CORNER) { at = [way[q], 0, way[q + 2]]; break; }
    }
    [n[key], n[key + '/x'], n[key + '/z'], n[key + '/tx'], n[key + '/tz']] = [c.tick, at[0], at[2], to[0], to[2]];
  }
  return next();
}
/** On a horse, round the fires and whatever is parked there. True when he is there. */
function gallop(c: C, i: number, goal: Vec3, speed: number, near = 0.5, k = 0) {
  const v = view(c), g = host(c);
  if (flat(where(c, i), goal) < near) { v.pose[i] = 8; v.anim[i] = anim.mounted; return true; }
  const to = heads(c, k, i, goal), d = Math.max(0.01, flat(where(c, i), to));
  let dx = (to[0] - v.x[i]) / d, dz = (to[2] - v.z[i]) / d;
  for (const f of FIRES) { const q = at(f.at), ox = v.x[i] - q[0], oz = v.z[i] - q[2], o = Math.hypot(ox, oz); if (o < 5 && o < d && flat(q, to) > 3.6) { const s = dx * oz - dz * ox > 0 ? 1 : -1, w = (5 - o) / 2; dx += ((ox / o) * 0.6 - (oz / o) * 0.8 * s * -1) * w; dz += ((oz / o) * 0.6 + (ox / o) * 0.8 * s * -1) * w; } }
  // The rider asks for a heading. The horse body takes the step against parked cars.
  const m = Math.hypot(dx, dz) || 1, go = Math.min(d, speed / 30), x = v.x[i] + (dx / m) * go, z = v.z[i] + (dz / m) * go;
  [v.x[i], v.z[i]] = [x, z];
  v.y[i] += Math.max(-0.2, Math.min(0.2, g.world.groundHeight(x, z, v.y[i] + 0.8) - v.y[i]));
  const turn = Math.atan2(-dx, -dz) - v.yaw[i];
  v.yaw[i] += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.18;
  v.pose[i] = 8;
  v.anim[i] = speed > 4.5 ? anim.mountedCharge : anim.mounted;
  v.phase[i] = (v.phase[i] + (0.35 + speed * 0.12) / 30) % 1;
  return false;
}
const faces = (c: C, i: number, to: Vec3) => { const v = view(c), t = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]) - v.yaw[i]; v.yaw[i] += Math.atan2(Math.sin(t), Math.cos(t)) * 0.12; };
/** Where the k-th of them stands when the first one stands there. */
const beside = (p: Vec3, from: Vec3, k: number): Vec3 => { const d = Math.max(0.1, flat(p, from)), x = (from[0] - p[0]) / d, z = (from[2] - p[2]) / d, s = [0, 2.3, -2.3][k]; return [p[0] + z * s + x * (k ? 1.6 : 0), p[1], p[2] - x * s + z * (k ? 1.6 : 0)]; };
/** Somebody a rider could see from his horse: on his feet, not under a blanket, not flat on the ground in the dark. */
function visible(c: C, from: Vec3, r: number) {
  const down = halted(c) === 'down';
  return row(c).filter((id) => { const h = c.person(id)!.position; return flat(h, from) < (down ? (lit(h) ? r * 0.55 : 0) : lit(h) ? r : r * 0.8); });
}
const follows = (c: C, to: Vec3, from: Vec3) => halted(c) !== 'down' && flat(to, from) < (lit(to) ? 46 : 15);
const go = (c: C, next: string) => { mark(c, 'rd/r/' + next); cue(c, 'road/' + next); };
function riders(c: C) {
  const n = c.counters, g = host(c), t = (key: string) => since(c, 'rd/r/' + key), p = leader(c);
  if (!p || n['rd/r/over'] !== undefined) return;
  const f = front(c) ?? p.position, park = local(f)[2] > -84;
  if (t('come') < 0) {
    // Not in the same minute as the dogs. What they think of the evening shows up on the road (hunt.ts, above).
    if (n['rd/h/behind'] !== undefined) return;
    // Half way across, wherever they cross it.
    const half = flat(f, at(BANK)) < 96 || c.elapsed > 100;
    if (!half || !park || c.elapsed < 20 || flat(f, at(BANK)) < 14) return;
    go(c, 'come');
    for (const k of [0, 1, 2]) c.act({ spawn: { unit: 'cavalry', at: at([UNDER[0] + 2.4 * (k - 1), UNDER[1] - 2 * k]), pose: 'guard', group: RIDERS, fixed: true, contingent: 'orsola', yaw: south } });
    engage(c, RIDERS);
    return;
  }
  const men = alive(c, RIDERS), fighting = men.some((i) => !quietly(c, i));
  if (!men.length) { mark(c, 'rd/r/over'); return; }
  if (!fighting && hurt(c, RIDERS) && t('strikes') < 0) { go(c, 'strikes'); rise(c, RIDERS); mark(c, 'rd/fight'); [n['rd/struck'], n['rd/struck/x'], n['rd/struck/z']] = [c.tick, p.position[0], p.position[2]]; return; }
  if (fighting) return;
  const all = (to: Vec3, speed: number) => { const from = where(c, men[0]), was = [n['rd/r/x'], 0, n['rd/r/z']]; if (n['rd/r/x'] === undefined || flat(was, to) > 0.5) [n['rd/r/x'], n['rd/r/z'], n['rd/r/fx'], n['rd/r/fz']] = [to[0], to[2], from[0], from[2]]; const back: Vec3 = [n['rd/r/fx'], 0, n['rd/r/fz']]; return men.map((i, k) => gallop(c, i, beside(to, back, k), speed * (1 - 0.04 * k), 0.5, k)).every(Boolean); };
  const leave = (key: string) => { if (t(key) >= 0 && t('leave') < 0) go(c, 'leave'); };
  if (t('leave') >= 0) {
    // Back under the bridge, and on to the next car park. Nobody has told them that there is none.
    if (n['rd/r/out'] === undefined && all(at(MOUTH), n['rd/lost/now'] === undefined ? 5 : 2)) mark(c, 'rd/r/out');
    const gone = n['rd/r/out'] !== undefined && all(at([UNDER[0], UNDER[1] - 14]), n['rd/lost/now'] === undefined ? 5 : 2);
    taken(c, men[0]);
    if (((gone || t('leave') > 60) && men.every((i) => unseen(c, where(c, i), 20))) || t('leave') > 110) { for (const i of [...men].sort((a, b) => b - a)) g.runtime.retire(view(c).id[i]); const id = ALL[n['rd/lost/now'] ?? -1]; const h = id ? c.person(id) : undefined; if (h) g.s.people.splice(g.s.people.indexOf(h), 1); mark(c, 'rd/r/over'); }
    return;
  }
  // Which fire: close enough to be heard from, and not the one you are standing in.
  if (t('ask') < 0 && t('answer') < 0) {
    if (n['rd/r/fire'] === undefined || (c.tick % 30 === 0 && t('come') < 5)) {
      const good = FIRES.map((q, k) => [k, flat(at(q.at), f)] as const).filter(([k]) => FIRES[k].lantern === undefined && alive(c, fire(k)).some((i) => quietly(c, i) && FIRES[k].men[slots(c, fire(k)).indexOf(i)][3] !== 'hurt')).sort((a, b) => Math.abs(a[1] - 18) - Math.abs(b[1] - 18));
      if (!good.length) { leave('come'); return; }
      n['rd/r/fire'] = good[0][0];
    }
    const q = FIRES[n['rd/r/fire']].at, stop = at([q[0] - 1.2, q[1] - 5.2]);
    if (all(stop, GALLOP) || t('come') > 26) { go(c, 'ask'); c.act(LINES.ask); }
    return;
  }
  const k = n['rd/r/fire'], here = at(FIRES[k].at), man = witness(c, k);
  if (t('answer') < 0) {
    for (const i of men) { faces(c, i, here); view(c).anim[i] = anim.mounted; }
    if (man === undefined) { leave('ask'); return; }
    n['rd/busy'] = view(c).id[man];
    // He gets up. He looks at them, and then he looks at you, for as long as it takes.
    if (gesture(g, man, null)) doing(c, man, 'stand', t('ask') < 2.6 ? where(c, men[0]) : p.position);
    if (t('ask') > 2.6) tell(c, 'road/looks');
    if (t('ask') < 6.2) return;
    const what = verdict(c, k);
    n['rd/r/verdict'] = { away: 1, silent: 2, tells: 3 }[what];
    mark(c, 'rd/r/answer');
    go(c, what);
    c.act(LINES[what]);
    [n['rd/r/to/x'], n['rd/r/to/z']] = [f[0], f[2]];
    return;
  }
  const what = (['', 'away', 'silent', 'tells'] as const)[n['rd/r/verdict']];
  if (man !== undefined && n['rd/busy'] === view(c).id[man]) {
    if (t('answer') > 4) delete n['rd/busy'];
    else doing(c, man, what === 'silent' ? 'stand' : 'point', what === 'away' ? at([110, -96]) : what === 'tells' ? f : where(c, men[0]));
  }
  if (t('answer') < 1.6) return;
  if (what === 'away') { leave('answer'); return; }
  if (t('found') < 0) {
    // As long as they have you in sight they follow. In the dark that is not far.
    if (what === 'tells' && n['rd/r/looks'] === undefined && follows(c, f, where(c, men[0]))) [n['rd/r/to/x'], n['rd/r/to/z']] = [f[0], f[2]];
    // Told, they come straight to you. Told nothing, they ride past at a walk, look, and find only what gives itself away.
    const to: Vec3 = [n['rd/r/to/x'], 0, n['rd/r/to/z']], d = Math.max(0.1, flat(to, here)), wide = what === 'tells' ? 3.4 : 8, stop: Vec3 = [to[0] + ((here[0] - to[0]) / d) * wide, 0, to[2] + ((here[2] - to[2]) / d) * wide];
    const there = all(stop, what === 'tells' ? TROT : 2.2), him = where(c, men[0]), sees = visible(c, him, what === 'tells' ? 15 : 9);
    const loud = what === 'tells' || (pace(p) > runs(c) && flat(p.position, him) < 22) || !g.s.weaponsLowered || c.tick - (n['rd/struck'] ?? -999) < 60;
    const wagon = g.s.vehicles.find((v, q) => flat(v.position, him) < 12 && members(c).some((id) => rides(c, id) === q));
    if (there || t('answer') > 22) mark(c, 'rd/r/looks');
    if (n['rd/r/looks'] !== undefined) men.forEach((i, q) => faces(c, i, q === 1 ? [him[0] + 9, 0, him[2]] : p.position));
    const looked = t('looks');
    if (loud && sees.length && looked > 0.8) { n['rd/r/one'] = ALL.indexOf(sees[sees.length - 1]); go(c, 'found'); return; }
    if (looked < 1) return;
    if (wagon && !sees.length) {
      if (mark(c, 'rd/say/cart')) { c.act(LINES.cart); cue(c, 'road/under'); }
      if (looked > 3 && mark(c, 'rd/say/blankets')) c.act(LINES.blankets);
      // Whoever drives off now has answered him.
      if (pace(wagon) > 1.8 && looked > 1.5 && looked < 6) { n['rd/r/one'] = ALL.indexOf(members(c).find((id) => rides(c, id) !== undefined)!); go(c, 'found'); return; }
      if (looked > 6) leave('looks');
      return;
    }
    if (looked > 1.5 && !members(c).length && flat(p.position, him) < 16 && mark(c, 'rd/say/alone')) c.act(LINES.alone);
    if (looked > (what === 'tells' ? 5 : 3.5)) leave('looks');
    return;
  }
  // He wants one of them. Whoever puts himself in between, with nothing in his hands, is a question he cannot answer.
  const id = ALL[n['rd/r/one']], h = c.person(id), him = championAt(c);
  if (!h) { leave('found'); return; }
  if (him && flat(him, h.position) < 32) {
    if (mark(c, 'road/sir')) { cue(c, 'road/sir'); c.act(LINES.sir); }
    if (since(c, 'road/sir') > 1.8 && mark(c, 'rd/say/home')) c.act(LINES.home);
    for (const i of men) { faces(c, i, him); view(c).anim[i] = anim.mounted; }
    if (since(c, 'road/sir') > 4.5) leave('found');
    return;
  }
  if (t('found') > 0.6 && mark(c, 'rd/say/found')) c.act(LINES.found);
  gallop(c, men[0], h.position, 1.6, 2.6);
  men.forEach((i) => faces(c, i, h.position));
  // In between, and not only near the horse: whoever stood behind it, without a move of his own, had answered for him.
  const rider = where(c, men[0]), between = living(c).some((q) => flat(q.position, h.position) < 3.2 || (flat(q.position, rider) < 3.2 && flat(q.position, h.position) < Math.min(5, flat(rider, h.position))));
  if (between && t('found') > 1.2 && g.s.weaponsLowered) n['rd/r/held'] = (n['rd/r/held'] ?? 0) + 1;
  if ((n['rd/r/held'] ?? 0) > 3.2 * 30) { go(c, 'let'); c.act(LINES.let); leave('found'); return; }
  if (t('found') > 9 && !between) { go(c, 'taken'); n['rd/lost/now'] = n['rd/r/one']; n['rd/in/' + id] = 0; delete n['rd/car/' + id]; delete g.s.errands[id]; h.mode = 'wait'; loses(c, id); leave('found'); }
}
/** Whoever is still awake enough at that fire to be asked. */
function witness(c: C, k: number) {
  const men = alive(c, fire(k)).filter((i) => quietly(c, i)), does = (i: number) => FIRES[k].men[slots(c, fire(k)).indexOf(i)][3];
  return men.find((i) => view(c).id[i] === c.counters['rd/busy']) ?? men.find((i) => !['sleep', 'nap', 'hurt'].includes(does(i))) ?? men.find((i) => does(i) !== 'hurt');
}
/** They take him with them, on foot, beside the horse. */
function taken(c: C, i: number) {
  const id = ALL[c.counters['rd/lost/now'] ?? -1], h = id ? c.person(id) : undefined;
  if (!h) return;
  const v = view(c), x = v.x[i] + Math.cos(v.yaw[i]) * 1.4 + Math.sin(v.yaw[i]) * 0.6, z = v.z[i] - Math.sin(v.yaw[i]) * 1.4 + Math.cos(v.yaw[i]) * 0.6, d = Math.max(0.01, flat(h.position, [x, 0, z])), k = Math.min(1, 2.3 / 30 / d);
  h.mode = 'wait';
  h.position = [h.position[0] + (x - h.position[0]) * k, h.position[1], h.position[2] + (z - h.position[2]) * k];
  h.position[1] = host(c).world.groundHeight(h.position[0], h.position[2], h.position[1] + 0.8);
}
/** The one who slept on his back, or who carried him, is not left lying. */
function loses(c: C, id: string) {
  const n = c.counters;
  n['rd/lost'] = (n['rd/lost'] ?? 0) + 1;
  if (id === limps(c)) n['rd/limp'] = -1;
  if (id === sleeps(c)) n['rd/sleep'] = n['rd/bear'] = -1;
  if (id === bears(c)) { const s = sleeps(c), other = members(c).find((q) => q !== s && q !== limps(c)); n['rd/bear'] = other ? ALL.indexOf(other) : -1; if (!other && s) { c.person(s)!.mode = 'wait'; n['rd/sleep'] = -1; } }
}

// ---- The road, and the lights.
/** Everybody who is up there with them. */
function atTown(position: Vec3, top: Vec3, radius: number) {
  return flat(position, top) < radius && Math.abs(position[1] - top[1]) < 4;
}
export const brought = (c: C, top = on(c, TOWN, -26)) => members(c).filter(id => atTown(c.person(id)!.position, top, 12));
function arrives(c: C) {
  const n = c.counters, top = on(c, TOWN, -26), here = living(c).filter(p => atTown(p.position, top, 9));
  if (living(c).some((p) => above(p.position))) tell(c, 'road/up');
  if (here.length && mark(c, 'rd/first')) cue(c, 'road/town');
  if (n['rd/end'] !== undefined) return;
  // Somebody who has seen the town and turns round for the others meets them on the road, or they walk past him and wait up there. All of
  // them are up and he is not far off: that is the end too. Without this they stood there, and the marker sent him back to the bank.
  const us = members(c), met = here.length || n['rd/first'] === undefined ? undefined : living(c).find((p) => flat(p.position, top) < 45),
    up = met ? us.filter((id) => { const q = c.person(id)!.position; return above(q) && (flat(q, met.position) < 25 || flat(q, top) < 12); }) : brought(c, top);
  if (!here.length && !met) return;
  // A runner need not wait, but do not cut away while friends are still walking up the bank.
  // Count progress along their path, even where it bends away from the destination.
  const walking = n['rd/at'] ?? 0;
  if (n['rd/lastStep'] === undefined || walking > n['rd/lastStep'] + 2) {
    n['rd/lastStep'] = walking;
    n['rd/lastWalk'] = c.tick;
  }
  if (up.length < us.length && !c.used('road/home') && since(c, 'rd/lastWalk') < 24 && since(c, 'rd/first') < 180) {
    if (mark(c, 'rd/choice')) { c.act({ moveProp: 'road/home', at: [top[0], top[1] + 0.85, top[2]] }); c.act({ setProp: 'road/home', active: true }); }
    return;
  }
  if (since(c, 'rd/first') < 24 && !c.used('road/home') && awake(c).concat(hunted(c)).some((i) => flat(where(c, i), met?.position ?? top) < 30)) return;
  c.act({ setProp: 'road/home', active: false });
  mark(c, 'rd/end');
  n['rd/brought'] = up.length;
  cue(c, 'road/end');
}

export const ROAD = 'The road';
/** hunt.ts knows nothing of trails and members. This is all it needs. */
function chased(c: C) {
  const p = leader(c), f = front(c), n = c.counters;
  if (!p || !f || n['rd/end'] !== undefined) return hunt(c, undefined);
  hunt(c, { front: f, count: members(c).length, leader: p, trail: (m) => along(c, n['rd/at'] - m / STEP), foot: on(c, BANK), town: on(c, TOWN, -26), above, asleep: sleeps(c), bearer: bears(c), liked: () => verdict(c, 0) === 'away' });
  // Whoever is hunted may defend himself without asking first.
  if (hunted(c).length && host(c).s.weaponsLowered) c.act({ weaponsLowered: false });
  // The one who had him on his back walks beside them now. The other way round if nobody else has taken him.
  if (laid(c) && (n['rd/bear'] ?? -1) >= 0) { n['rd/h/bore'] = n['rd/bear']; n['rd/bear'] = -1; tellWho(c); }
  if (n['rd/h/again'] !== undefined && n['rd/bear'] === -1 && sleeps(c)) { n['rd/bear'] = n['rd/h/bore']; c.person(sleeps(c)!)!.kind = 'prisoner'; tellWho(c); }
}
export function road(c: C) {
  if (mark(c, 'rd/begin')) {
    c.counters['rd/h/off'] ??= HUNT ? 0 : 1;
    c.act({ weaponsLowered: true, allowRaise: true });
    // The old man's cart, if the evening has gone by without it.
    if (!c.vehicle('walter')) c.act({ vehicle: 'golfCart', at: on(c, [79.4, 30]), yaw: south, tag: 'walter' });
    // joins takes over each walk individually. The others keep following or running to the yard.
    cue(c, 'road/begin');
  }
  givesUp(c);
  camped(c);
  uneasy(c);
  calmer(c);
  people(c);
  champion(c);
  lift(c);
  riders(c);
  chased(c);
  arrives(c);
  if (c.elapsed > 4 && members(c).length && mark(c, 'rd/say/begin')) c.act(LINES.begin);
  if (since(c, 'rd/say/begin') > 1.9 && mark(c, 'rd/say/answer')) c.act(LINES.answer);
  if (since(c, 'rd/end') > 4 && c.counters['rd/brought'] && mark(c, 'rd/say/town')) c.act(LINES.town);
}
/** First to the foot of the ramp, from there up to the kerb, and to the town only from the road itself. Halfway up the marker used to jump
 * to the town, and whoever followed it went over the side of the ramp and began again. The same for them when they come by themselves:
 * they cut the corner at its foot, and the outer row walked beside the ramp and had to go back round it. */
function bank(from: Vec3): P {
  const [x, , z] = local(from);
  if (z < -94 && x > 120 && from[1] > -34.6) return TOWN;
  return z < FOOT[1] + 1.5 && Math.abs(x - FOOT[0]) < 1.8 ? KERB : FOOT;
}
/** Back to them, if they have stopped somewhere. Otherwise over to the bank, and up. */
export function roadGoal(c: C): Vec3 {
  if (passing(c) || (hunting(c) && c.counters['rd/h/passed'] === undefined)) return on(c, FOOT);
  // Somebody lies back there. Nobody is home before he is.
  const lies = laid(c) ? sleeps(c) : undefined;
  if (lies && !c.players.some((q) => q.carrying === lies)) return [...c.person(lies)!.position];
  const p = leader(c), f = front(c);
  if (p && f && c.counters['rd/far'] !== undefined && members(c).length) return f;
  const near = p ?? living(c)[0];
  // From the door the straight line goes through a parked car. On foot nobody notices, with the cart one hangs on it.
  if (near && near.vehicle !== null) { const [x, , z] = local(near.position); if (x < 103 && z > 9 && z < 45) return on(c, [98.5, 6]); }
  const next = near ? bank(near.position) : FOOT;
  // Whoever has parked there has parked on the mark, and nobody gets to it any more. Then it is on the ramp, in front of the bonnet.
  if (next === FOOT && host(c).s.vehicles.some((v) => flat(v.position, at(FOOT)) < 3.5)) {
    // Whoever stands beside the ramp would run against its side: back to where it is no higher than a step, up there past the car, and then on.
    const [x, , z] = near ? local(near.position) : [FOOT[0], 0, 0], side = x - FOOT[0];
    if (Math.abs(side) < 1.8) return on(c, SLOPE, -34.5);
    return z < FOOT[1] - 2.1 ? on(c, [FOOT[0] + Math.sign(side) * 3.2, FOOT[1] + 0.6]) : on(c, [FOOT[0] + Math.sign(side) * 0.6, FOOT[1] - 1.9], -34.5);
  }
  return on(c, next, next === TOWN ? -26 : next === KERB ? -28 : undefined);
}
/** Nine seconds in which nothing happens. */
export const roadOver = (c: C) => since(c, 'rd/end') > 9;

export const roadAct: Act = {
  id: ROAD, resumeAt: bowl(DOOR[0] + 1, DOOR[1], 0.31),
  goal: 'Walk them home',
  region: ['roadPark', 'roadRamp', 'aroundSouth', 'aroundNorth', 'aroundEast', 'aroundWest'],
  // The ground outside belongs to every act. Only the end of "Out" leads here.
  enter: 'done',
  beacon: roadGoal,
  quiet: true,
  pace: 'walk',
  arrive: [{ weaponsLowered: true, allowRaise: true }],
  beats: [{ id: 'always', when: (c) => { road(c); return false; }, actions: [] }],
  done: roadOver,
};
