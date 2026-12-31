import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, UnitId, Vec3 } from '../../../src/shared/types.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { doing, engage, hurt, rise, towards } from '../10-epiphany/cast.ts';
import { slots } from '../10-epiphany/trial.ts';
import { hidden } from '../../../src/sim/director.ts';
import { bowl, local } from './places.ts';

// The way home in three steps, two and a half minutes in all.
//   behind   torches and two dogs come out of the door after them. They stay far behind whoever walks, and catch whoever dawdles.
//   above    at the foot of the bank hooves are heard. Down there nobody on the road can see them; whoever climbs or runs is seen.
//   burden   up on the road the one who has been carrying cannot any more. Whoever takes the sleeper on his shoulders cannot shoot,
//            and the dogs that have run past turn round.
// road.ts walks the people and says where they are. Counters begin with 'rd/h/'.
type C = MissionContext;
type P = readonly [x: number, z: number];

/**
 * Whether they are hunted at all. Off since 24 December, 17:35: in whole games the lab's person still went down five and nine times in
 * two of three (reports/handoff/mission-4.md). On again once whole games stay below two.
 */
export const HUNT = false;
export const BEHIND = 'road/hunt', ABOVE = 'road/above', DOGS = 'road/dogs';
const FLOOR: P = [79, 10], EAST: P = [262, -103], WEST: P = [106, -103];
/** Metres they stay behind, metres at which they have them, metres in a second along the road above. */
const FAR = 42, CAUGHT = 13, GALLOP = 9.5;
const say = (speaker: string, line: string): Action => ({ speaker, line });
export const HUNT_LINES = {
  dogs: say('student', 'They’ve got dogs.'),
  close: say('guard', 'There! By the fires!'),
  down: say('aadin', 'Horses. Get down. Down!'),
  gone: say('mohit', 'They didn’t look.'),
  arms: say('prisoner', 'I can’t. I can’t feel my arms.'),
  take: say('dhruv', 'Somebody take her.'),
  turned: say('student', 'The dogs. They’re coming back!'),
} as const;

/** What road.ts tells about the group in this tick. */
export interface Group {
  /** Where the first of them is, and how many there are. */
  front: Vec3; count: number;
  leader: PlayerState;
  /** A point so many metres behind the first one, on their own trail. */
  trail(metres: number): Vec3;
  /** The foot of the bank, and where it ends. */
  foot: Vec3; town: Vec3;
  above(p: Vec3): boolean;
  /** What the riders have made of the evening: they look, and ride on. */
  liked(): boolean;
  /** Who sleeps, and who has him on his back. */
  asleep?: string; bearer?: string;
}
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const ground = (c: C, [x, z]: P, y: number): Vec3 => { const p = bowl(x, z, 0); return [p[0], host(c).world.groundHeight(p[0], p[2], y), p[2]]; };
const alive = (c: C, group: string) => { const a = host(c).s.army; return slots(c, group).filter((i) => a.hp[i] > 0); };
const quiet = (c: C, group: string) => { const v = host(c).s.army.view; return alive(c, group).filter((i) => v.pose[i] > 0); };
const at = (c: C, i: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
const cue = (c: C, signal: string) => c.act({ signal });
function put(c: C, group: string, men: readonly UnitId[], from: Vec3, contingent: 'lantern' | 'orsola') {
  men.forEach((unit, k) => c.act({ spawn: { unit, at: [from[0] + (k % 3) * 0.9, from[1], from[2] + (k >> 1) * 1.1], pose: 'guard', group, fixed: true, contingent } }));
  engage(c, group);
}
const fights = (c: C, group: string) => { const v = host(c).s.army.view; return alive(c, group).some((i) => !v.pose[i]); };
/** Anybody of the three groups who is up and after them. */
export const hunted = (c: C) => [BEHIND, ABOVE, DOGS].flatMap((g) => { const v = host(c).s.army.view; return alive(c, g).filter((i) => !v.pose[i]); });

/** They ride past above. As long as that lasts nobody goes up there. */
export const passing = (c: C) => since(c, 'rd/h/above') >= 0 && c.counters['rd/h/passed'] === undefined;
/** The sleeper lies on the ground, or on a player's shoulders, and nobody of the group has him. */
export const laid = (c: C) => c.counters['rd/h/laid'] !== undefined && c.counters['rd/h/again'] === undefined;
/** From the first bark until they are up on the road they run, the lame one between two others. */
export const hunting = (c: C) => c.counters['rd/h/behind'] !== undefined && c.counters['rd/h/laid'] === undefined;
/** Metres in a second. A player who jogs is as fast. */
export const HUNTED = 3.4;

export function hunt(c: C, group: Group | undefined) {
  // 'rd/h/off' is for tests that ask about something else.
  if (!group || group.count < 2 || c.counters['rd/h/off']) return;
  behind(c, group);
  above(c, group);
  burden(c, group);
}

// ---- Behind
function behind(c: C, g: Group) {
  const n = c.counters;
  if (n['rd/h/behind'] === undefined) {
    // Once the last of them is well away from the door.
    if (c.elapsed < 5 || flat(g.front, ground(c, FLOOR, -35.5)) < 17) return;
    mark(c, 'rd/h/behind');
    n['rd/h/gap'] = 60;
    // Nobody strolls any more. Whoever sprints is still looked at from the fires.
    c.act({ pace: 'run' });
    put(c, BEHIND, c.players.length > 1 ? ['levy', 'spearman', 'levy', 'manAtArms', 'dog', 'dog'] : ['levy', 'spearman', 'levy', 'dog', 'dog'], ground(c, FLOOR, -35.5), 'lantern');
    cue(c, 'road/hunt');
    // Who carries a torch: read by the picture, which knows no groups.
    const v = host(c).s.army.view;
    c.act({ moveProp: 'road/torches', at: slots(c, BEHIND).slice(0, 3).map((i) => v.id[i]) as unknown as Vec3 });
    return;
  }
  if (since(c, 'rd/h/behind') > 2.5 && mark(c, 'rd/say/dogs')) c.act(HUNT_LINES.dogs);
  // Half way, and nobody on their heels: from here on again, and not from the door.
  if (flat(g.front, g.foot) < 85 && !hunted(c).length && n['rd/h/gap'] > 30 && mark(c, 'rd/h/half')) c.act({ checkpoint: true });
  const men = quiet(c, BEHIND);
  if (!men.length) return;
  if (hurt(c, BEHIND)) { rise(c, BEHIND); return; }
  // Heard long before they are near.
  if (since(c, 'rd/h/bark') < 0 || since(c, 'rd/h/bark') > 6.5) { n['rd/h/bark'] = c.tick; cue(c, 'road/bark'); }
  if (n['rd/h/laid'] !== undefined || (n['rd/h/passed'] !== undefined && (g.above(g.front) || flat(g.front, g.foot) < 14))) {
    // The bank is steep and it is New Year. The men stop at the last fire, and call the dogs off.
    men.forEach((i, k) => doing(c, i, k % 2 ? 'stand' : 'point', g.front));
    return;
  }
  // As fast as the group, and a little faster while it stands. They follow the scent, so they take the same way.
  const nearest = Math.min(...men.map((i) => flat(at(c, i), g.trail(4)))), halt = passing(c) ? 34 : CAUGHT;
  // Not as they come out of the door: only once somebody has let them come so close.
  if (nearest < CAUGHT + 1 && n['rd/h/gap'] < CAUGHT + 2 && !passing(c)) {
    if (mark(c, 'rd/h/caught')) { cue(c, 'road/caught'); c.act(HUNT_LINES.close); rise(c, BEHIND); }
    return;
  }
  const gap = (n['rd/h/gap'] = Math.max(halt, n['rd/h/gap'] - (n['rd/h/gap'] > FAR ? 1.6 : flat([n['rd/h/x'] ?? 0, 0, n['rd/h/z'] ?? 0], g.front) < 0.012 ? 1.1 : 0) / 30));
  [n['rd/h/x'], n['rd/h/z']] = [g.front[0], g.front[2]];
  men.forEach((i, k) => {
    const dog = host(c).s.army.view.unit[i] === host(c).s.army.view.unit[slots(c, BEHIND)[4]], to = g.trail(gap + (dog ? -3 : 1 + k * 1.3)), side = (k % 2 ? 0.8 : -0.8);
    const d = flat(at(c, i), to);
    if (d > 0.5) towards(c, i, [to[0] + side, to[1], to[2] + side], d > 4 ? 3.4 : 2.1);
  });
}

// ---- Above
/** The road is seen from everywhere but from right below it. */
const shown = (c: C, g: Group, p: PlayerState) => p.health > 0 && (g.above(p.position) || local(p.position)[2] < -90 || flat(p.position, g.foot) > 26 && p.stance !== 'crouch' || c.posture(p.id) !== 'lowered');
function above(c: C, g: Group) {
  const n = c.counters;
  if (n['rd/h/passed'] !== undefined && n['rd/h/away'] !== undefined) return;
  if (n['rd/h/above'] === undefined) {
    if (flat(g.front, g.foot) > 17 && !g.above(g.leader.position)) return;
    mark(c, 'rd/h/above');
    put(c, ABOVE, ['cavalry', 'cavalry', 'cavalry', 'cavalry'], ground(c, EAST, -26), 'orsola');
    put(c, DOGS, c.players.length > 1 ? ['dog', 'dog', 'dog', 'dog'] : ['dog', 'dog'], ground(c, [EAST[0] - 5, EAST[1]], -26), 'orsola');
    cue(c, 'road/hooves');
    c.act(HUNT_LINES.down);
    return;
  }
  const riders = quiet(c, ABOVE), dogs = quiet(c, DOGS), t = since(c, 'rd/h/above');
  // Two and a half seconds to get down before they are near.
  const seen = t > 3.2 && riders.some((i) => c.players.some((p) => flat(p.position, at(c, i)) < 34 && shown(c, g, p)));
  const struck = hurt(c, ABOVE) || hurt(c, DOGS);
  if (seen && !struck && g.liked()) { if (mark(c, 'rd/h/liked')) cue(c, 'road/looks'); }
  else if (n['rd/h/passed'] === undefined && (seen || struck) && mark(c, 'rd/h/seen')) {
    cue(c, 'road/seen');
    // One of them turns, with the dogs. The others have an order.
    if (riders.length) rise(c, ABOVE, riders[riders.length - 1]);
    rise(c, DOGS);
    mark(c, 'rd/h/turned');
  }
  let left = 0, near = 0;
  const end = ground(c, WEST, -26);
  [...riders, ...dogs].forEach((i, k) => {
    const x = local(at(c, i))[0], v = host(c).s.army.view;
    // Whoever has just turned on them rides no further.
    if (!v.pose[i]) return;
    if (x < WEST[0] + 3) return;
    left++;
    if (x > local(g.foot)[0] - 38) near++;
    const to = ground(c, [x - 6, WEST[1] + (k % 3) * 1.7], at(c, i)[1] + 1);
    towards(c, i, x < WEST[0] + 8 ? end : to, GALLOP - (k % 4) * 0.35);
    if (k < riders.length) v.anim[i] = anim.mountedCharge;
  });
  // Past them, and out of earshot: they may go up while the last torches are still to be seen.
  if ((!near || t > 20) && mark(c, 'rd/h/passed')) {
    cue(c, 'road/passed');
    if (n['rd/h/seen'] === undefined) c.act(HUNT_LINES.gone);
    c.act({ checkpoint: true });
  }
  if (left && t < 30) return;
  const a = host(c).s.army;
  // Gone, as soon as nobody can see them go.
  for (const i of quiet(c, ABOVE).sort((x, y) => y - x)) { const q = at(c, i), d = Math.min(...c.players.map((p) => flat(p.position, q))); if (d > 62 || (d > 45 && hidden(host(c), ...q))) host(c).runtime.retire(a.view.id[i]); }
  if (!quiet(c, ABOVE).length || t > 90) mark(c, 'rd/h/away');
}

// ---- The burden
function burden(c: C, g: Group) {
  const n = c.counters;
  if (n['rd/h/passed'] === undefined) return;
  if (n['rd/h/laid'] === undefined) {
    if (!g.asleep || !g.bearer || !g.above(g.front)) { if (g.above(g.front) && !g.asleep) turn(c, 3); return; }
    mark(c, 'rd/h/laid');
    const h = c.person(g.asleep)!, b = c.person(g.bearer)!;
    h.mode = 'wait'; h.kind = 'wounded'; h.health = 100;
    h.position = [b.position[0], host(c).world.groundHeight(b.position[0], b.position[2], b.position[1] + 0.8), b.position[2]];
    n['rd/h/who'] = 0;
    cue(c, 'road/laid');
    c.act(HUNT_LINES.arms);
    return;
  }
  if (since(c, 'rd/h/laid') > 2.4 && !c.players.some((p) => p.carrying) && mark(c, 'rd/say/take')) c.act(HUNT_LINES.take);
  const carried = g.asleep !== undefined && c.players.some((p) => p.carrying === g.asleep);
  if (carried && mark(c, 'rd/h/lifted')) cue(c, 'road/lifted');
  // A few steps with him on the shoulders, or a while of standing about.
  turn(c, carried ? since(c, 'rd/h/lifted') : since(c, 'rd/h/laid') - 9);
  // Nobody has taken him. Two of them do, and nobody says anything about it.
  n['rd/h/lies'] = carried ? 0 : (n['rd/h/lies'] ?? 0) + 1 / 30;
  if (n['rd/h/lies'] > 14 && n['rd/h/again'] === undefined && !hunted(c).length) { mark(c, 'rd/h/again'); cue(c, 'road/again'); }
}
/** The dogs come back along the road, once. */
function turn(c: C, seconds: number) {
  if (seconds < 3 || !mark(c, 'rd/h/turned')) return;
  cue(c, 'road/turned');
  c.act(HUNT_LINES.turned);
  rise(c, DOGS);
}
