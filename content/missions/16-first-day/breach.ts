import type { Block, CourseDef, Edge, Key, Piece } from '../../../src/shared/course.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, UnitId, Vec3 } from '../../../src/shared/types.ts';
import type { Action, Big, MissionContext } from '../../../src/sim/mission.ts';
import { contactPlayer } from '../../../src/sim/body.ts';
import { wound } from '../../../src/sim/combat.ts';
import { inside } from '../../../src/sim/region.ts';
import { anim } from '../../../src/sim/state.ts';
import type { Campaign } from '../campaign.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { HEAP, helpers, stands } from './friends.ts';
import { areas, CREST, HANDS, towerWays, WALK } from './places.ts';
import { hour, palisadeGoes, slots, torch } from './night.ts';
import { bangs, gate, goes as wallGoes, KEGS, MAIN, PARTS, shuts, TOLD } from './wall.ts';
import { lines } from './lines.ts';

// The big moment: the breach. Kingdom of Heaven for the gap, the bastards of Game of Thrones for the crush and the hand, Hardhome for the
// silence after it. You stand on the wall and a white light comes running. Then there is no wall. This file moves the light, the crowd in the
// gap and whoever is carried by it; the engine moves the walk, the heap and the tower. All memory is in the saved counters.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const wood = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, look: 'wood', surface: 'wood', ...more });
/** Drawn by client/stage/siege/last.ts. */
const oak = (at: Vec3, half: Vec3, more: Partial<Block> = {}) => wood(at, half, { look: 'none', ...more });

// ---- What moves
/** The way of the light, from their ranks to our gate. */
const RUN: Vec3[] = [[-270, -9.6, 35.5], [-283, -9.2, 39.4], [-299, -8.2, 41.4], [-316.3, -7.3, 42.1]];
const PACE = 5.2, run: Key[] = [];
RUN.slice(1).reduce((t, p, i) => { const next = t + Math.hypot(p[0] - RUN[i][0], p[2] - RUN[i][2]) / PACE; run.push({ t: next, move: [p[0] - RUN[0][0], p[1] - RUN[0][1], p[2] - RUN[0][2]], ease: 'linear' }); return next; }, 0);
const ARRIVES = run.at(-1)!.t;
/** Seconds it only stands there and burns, while everything round it goes out. Whoever was busy has turned to it by then. */
const LIT = 2.3;
/** Local metres of the walk: x north along the wall, y up, z out into the field. It stands behind the palisade, chest high under its points. */
const FLOOR = WALK.high;
const walk: Piece = {
  id: 'walk', at: WALK.at, yaw: WALK.yaw,
  // Feet stand on the plain ones. What one sees is `dress`; the three posts are only there to say that it is wood.
  blocks: [oak([0, FLOOR - 0.1, -1.25], [4, 0.1, 1.05]), oak([-0.75, (FLOOR - 0.2) / 2, -2.24], [3.25, (FLOOR - 0.2) / 2, 0.05]), ...[-3.9, 0, 3.9].map((x) => wood([x, FLOOR / 2, -0.4], [0.07, FLOOR / 2 - 0.25, 0.07]))],
  dress: [{ model: 'boardwalk', at: [0, 0, 0] }],
  // It lifts, hangs for a breath, and goes over backwards into the yard.
  keys: [{ t: 0.22, turn: [0, 0.05, 0], move: [0, 0.12, 0], ease: 'stop' }, { t: 1.05, turn: [0, -0.95, 0], move: [0, -0.4, 0], ease: 'fall' }, { t: 1.35, turn: [0, -1.38, 0], move: [0, -0.9, 0], ease: 'slam' }],
  cues: [{ t: 0.05, what: 'crack', at: [3, FLOOR, -1], energy: 0.9, dust: 0.3 }, { t: 0.6, what: 'crack', at: [-1, FLOOR, -1], energy: 0.7, dust: 0.3 }, { t: 1.35, what: 'hit', at: [0, 1, -2], energy: 0.9, dust: 0.45 }],
};
const STEPS = 8, RISE = 0.27, TREAD = 0.42;
const stair: Piece = {
  id: 'stair', at: WALK.at, yaw: WALK.yaw, keys: [], dress: [{ model: 'boardStair', at: [0, 0, 0] }],
  blocks: Array.from({ length: STEPS }, (_, n) => { const top = FLOOR - RISE * (n + 1); return oak([3.15, top / 2, -2.3 - TREAD * (n + 0.5)], [0.8, top / 2, TREAD / 2]); }),
};
/** What was the second tower and nine metres of wall. Two metres high where we come from, and steps of shields and beams where they do. */
const heap: Piece = {
  id: 'heap', at: [CREST.at[0], CREST.at[1] - 2.3, CREST.at[2]], late: true, dress: [{ model: 'breachHeap', at: [0, 0, 0] }],
  // The powder lifts the ground under the wall. It comes up behind the logs while they fall.
  keys: [{ t: 0.5, move: [0, 2.42, 0], ease: 'stop' }, { t: 0.72, move: [0, 2.3, 0], ease: 'fall' }],
  blocks: [
    oak([0, 0.5, 0], [1.4, 1.5, 5.1]),
    ...[1, 2, 3, 4].map((n) => oak([1.4 + 0.75 * (n - 0.5), 0.5 - 0.2 * n, 0], [0.375, 1.5 - 0.2 * n, 5.1])),
    ...[1, 2, 3, 4].map((n) => oak([0, 0.5 - 0.2 * n, -5.1 - 0.75 * (n - 0.5)], [1.4, 1.5 - 0.2 * n, 0.375])),
  ],
};
/**
 * The first tower burns until it has nothing left to stand on, and goes along the wall, right past the gap. While it leans it twists, a little out into the
 * field: straight along the wall it came down on the edge of the heap, and all one saw of it was the underside of its boards.
 */
const TWIST = 0.34;
const over = (t: number, angle: number, ease: Key['ease']): Key => ({ t, turn: [TWIST * Math.min(1, angle / 0.52), 0, angle], move: [0, 2.3 * Math.sin(angle), 2.3 * (1 - Math.cos(angle))], ease });
export const LANDED = 4.9;
const burning: Piece = {
  id: 'burning', at: towerWays[0].at(-1)!, yaw: Math.PI / 2, late: true,
  blocks: [
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => oak([x * 2.05, 9.4, z * 2.35], [0.17, 9.4, 0.17]))),
    ...[-1, 1].map((x) => oak([x * 2.2, 6.2, 0], [2.3, 5.2, 0.07], { yaw: Math.PI / 2 })), oak([0, 5.4, -2.5], [2.1, 4.9, 0.07]),
    ...[4, 8, 11.8, 15.2, 18.8].map((y) => oak([0, y, 0], [2.4, 0.12, 2.6])),
  ],
  keys: [],
  then: {
    keys: [over(0.35, 0.05, 'fall'), over(1.35, 0.085, 'linear'), over(1.7, 0.2, 'fall'), over(2.4, 0.26, 'linear'), over(3.1, 0.43, 'fall'), over(3.7, 0.52, 'linear'), over(LANDED, 1.5, 'fall')],
    // It burns against the night sky. With all their dust these stood grey in front of it for two seconds, and again when it lay there.
    cues: [{ t: 0.1, what: 'crack', at: [0, 4, 0], energy: 0.7, dust: 0 }, { t: 1.5, what: 'creak', at: [0, 8, 0], energy: 0.9, dust: 0.1 }, { t: 2.9, what: 'crack', at: [0, 9, 0], energy: 0.9, dust: 0.1 }, { t: LANDED, what: 'break', at: [0, 11, 0], energy: 1, dust: 0.45 }],
  },
};
/** Off the wall, over the stair and down on one's back in the yard. It ends a hand above the ground: exactly on it one of two sank through. */
const THROWN: Vec3[] = [[-318.4, -4.3, 48.8], [-320, -3.7, 47.4], [-322.4, -4.3, 45.8], [-325.2, -5.2, 44.4], [-327.6, -5.2, 43.6]];
/** Over what the gate leaves, and along the yard, a hand above the ground. */
const TAKEN: Vec3[] = [[-307, -7.2, 43.5], [-312.5, -4.7, 43.6], [-317.5, -4.3, 43.6], [-321.5, -5.6, 43.4], [-325.2, -5.2, 43.2], [-328.6, -5.2, 43]];
export const course: CourseDef = {
  pieces: [walk, stair, { id: 'light', at: RUN[0], blocks: [], keys: run }, heap, burning, ...gate, bangs],
  edges: [
    ...HANDS.map((z, k): Edge => ({ id: 'hand' + k, a: [CREST.west, CREST.top, z - 0.9], b: [CREST.west, CREST.top, z + 0.9], out: [-1, 0], hand: 'breach/' + k, shut: true })),
    // The same edge once nobody reaches down any more. Whoever is shoved over it hangs there, and is up again at once.
    ...HANDS.map((z, k): Edge => ({ id: 'lip' + k, a: [CREST.west, CREST.top, z - 0.9], b: [CREST.west, CREST.top, z + 0.9], out: [-1, 0], climbs: 0.4, shut: true })),
  ],
  lines: [
    { id: 'thrown', kind: 'sweep', points: THROWN, speed: 6.4, width: 1.6 },
    // Whoever has left the wall is not set back onto it. The same blow has him where he is: before the gate it takes him in with it, behind it off his feet.
    { id: 'taken', kind: 'sweep', points: TAKEN, speed: 6.4, width: 2.4 },
  ],
};

// ---- The steps
/** Seconds the tower waits, groaning, until everybody has turned to it. Then it falls, seen or not: it comes down right in front of them. */
const PATIENT = 3.4;
/** And so long they have all had it in their picture, standing there and burning, before it goes. */
const SEEN = 1.6;
const STANDS = {
  // Beside the gate. Further south the corner of Evans stands in front of the field.
  walk: ([[-318.2, 45.6], [-318.1, 46.7], [-319.1, 46.1], [-318.4, 47.7]] as const).map(([x, z]): Vec3 => [x, WALK.at[1] + FLOOR, z]),
  yard: [43.6, 41.8, 45.4, 40.2].map((z): Vec3 => [-327.6, -5.3, z]),
  // In front of the face of the heap, as deep as a man hangs.
  foot: HANDS.map((z): Vec3 => [CREST.west - 0.5, CREST.top - 2, z]),
  crest: HANDS.map((z): Vec3 => [CREST.at[0] - 0.5, CREST.top, z]),
  // As far from it as the heap goes: from fifteen metres all of it is in the picture, from its wheels to its roof.
  away: [43, 44.1, 42, 43.6].map((z, k): Vec3 => [CREST.at[0] - 0.7 + 0.5 * (k % 2), CREST.top, z]),
};
const GAP: Vec3 = [-316.4, -4.7, 42.6], n = (c: C, key: string) => c.counters['breach/' + key] ?? 0;
export const big: Big = {
  place: 'rampart',
  late: STANDS.walk,
  steps: [
    // Their own people run from our wall. One thing comes towards it: a white light, and every other lamp goes out for it. You can stop the man.
    // You cannot stop the light. The run begins in `light`, once it has stood there for a moment.
    { id: 'light', matters: { on: 'light', at: [0, 2.6, 0], half: [3.2, 2.2, 3.2], pull: 1 }, stand: STANDS.walk, men: 'busy', actions: [cue('light/runs'), { group: 'assault', pose: 'flee' }, ...shuts, lines.light] },
    // From his shoulder, along the inside of the wall: the gate four metres before him, and beside him the logs that come in. Thrown, he has all of it before him.
    { id: 'goes', after: 6, when: (c) => c.piece('light') >= ARRIVES, atMost: 24 + LIT, matters: { at: [-317.7, -4.9, 42.8], half: [1.6, 2.4, 3.4], pull: 1, wider: 10, back: 1.4 }, stand: STANDS.walk, men: 'busy', actions: [cue('wall/goes'), ...wallGoes] },
    // Nothing but his own breath, and the gap with the fire behind it.
    { id: 'silence', after: 4, when: landed, atMost: 6.5, matters: { at: GAP, half: [0.6, 2, 3.2], pull: 1, wider: 0, back: 0.2 }, stand: STANDS.yard, late: STANDS.yard, men: 'busy', actions: [cue('breach/silence')] },
    { id: 'meet', after: 5.4, matters: { at: [-319.5, -5.1, 43], half: [3.4, 2.2, 4.4], pull: 0.8, wider: 4 }, late: STANDS.yard, lost: 40, men: 'busy', actions: [cue('breach/meet')] },
    // The crowd between him and the gap, and its middle is the gap: he is carried through all of it, and the view turned round to the west as soon as the middle was behind him.
    { id: 'crush', after: 4.4, matters: { at: [CREST.west, CREST.top, 43], half: [15.4, 2.6, 5], pull: 0.6, wider: 6, back: -0.6 }, stand: STANDS.yard, late: STANDS.yard, lost: 40, men: 'busy', actions: [cue('crush/comes')] },
    { id: 'hand', after: 5, when: (c) => through(c), atMost: 16, matters: { at: [CREST.west + 0.2, CREST.top + 0.3, 42.9], half: [0.9, 1.6, 5], pull: 1, wider: 2 }, stand: STANDS.foot, late: STANDS.foot, lost: 60, men: 'busy', actions: [cue('breach/hand'), ...HANDS.map((_, k): Action => ({ course: 'hand' + k, open: true }))] },
    { id: 'hold', after: 2, when: up, atMost: 9, matters: { at: [-307.4, -5.4, 41.8], half: [3, 1.8, 4.4], pull: 0.5, wider: 6, back: 0.6 }, stand: STANDS.crest, late: STANDS.crest, lost: 9, actions: [cue('breach/hold'), ...HANDS.map((_, k): Action => ({ course: 'hand' + k, open: false })), ...HANDS.map((_, k): Action => ({ course: 'lip' + k, open: true }))] },
    { id: 'turns', after: 30, when: (c) => n(c, 'fallen') >= 11 + 6 * (c.players.length - 1), atMost: 48, matters: { on: 'burning', at: [0, 9, 0], half: [2.7, 9.4, 2.8], pull: 1, wider: 14, back: 1.6 }, stand: STANDS.away, late: STANDS.away, lost: 9, men: 'busy', actions: [cue('breach/groans')] },
    { id: 'look', after: 4, when: (c) => since(c, 'breach/falls') >= LANDED + 1.6, atMost: PATIENT + LANDED + 2, matters: { at: [-291, -4.7, 37], half: [7.6, 3.4, 5.6], pull: 0.8, wider: 6, back: 1 }, stand: STANDS.away, late: STANDS.away, lost: 14, men: 'flee', actions: [cue('breach/look')], lasts: 9 },
  ],
};
const order = big.steps.map((s) => s.id);
const reached = (c: C) => (c.big === 'over' ? order.length + 1 : order.indexOf(c.big) + 1);
const past = (c: C, id: string) => reached(c) > order.indexOf(id);

// ---- Players
const crew = (c: C) => c.players.filter((p) => p.health > 0);
const flat = (x: number, z: number, x2: number, z2: number) => Math.hypot(x - x2, z - z2);
function landed(c: C) { return crew(c).every((p) => p.stunt?.kind !== 'swept' && p.position[0] < -322); }
/** The first one is at the heap, and nobody is far behind him. */
function through(c: C) { return crew(c).some((p) => p.position[0] > CREST.west - 1.1) && crew(c).every((p) => p.position[0] > CREST.west - 4); }
function up(c: C) { return crew(c).every((p) => !p.stunt && p.position[1] > CREST.top - 0.3); }
/** Among the others again, in the blink of an eye. */
function haul(c: C, p: PlayerState, to: Vec3, look: Vec3, round = false) {
  const g = host(c), far = Math.hypot(...p.position.map((v, i) => v - to[i])) > 2.5;
  p.position = [...to]; p.velocity = [0, 0, 0]; p.stance = 'stand'; p.motion = newMotion();
  delete p.stunt;
  if (!far && !round) return;
  p.yaw = g.s.kit[g.s.players.indexOf(p)].frame.yaw = Math.atan2(to[0] - look[0], to[2] - look[2]);
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
/** Pushed by those round him towards a place, never faster than one runs. Nothing jumps, and no picture goes black. */
function shoved(p: PlayerState, x: number, z: number, most = 5.5) {
  const dx = x - p.position[0], dz = z - p.position[2], d = Math.hypot(dx, dz), v = Math.min(most, d * 5) / (d || 1);
  p.swept = [Math.round(dx * v * 8) / 8, Math.round(dz * v * 8) / 8];
}
/** Brings him under one of the lips in the west face, and as soon as he stands there he hangs from it. True once he does. */
function lifted(c: C, p: PlayerState, lip: 'hand' | 'lip') {
  const j = c.players.indexOf(p) % 4, near = lip === 'hand' ? j : HANDS.reduce((best, z, k) => (Math.abs(z - p.position[2]) < Math.abs(HANDS[best] - p.position[2]) ? k : best), 0), z = Math.max(HANDS[near] - 0.6, Math.min(HANDS[near] + 0.6, p.position[2]));
  if (Math.abs(p.position[0] - STANDS.foot[near][0]) > 0.45 || Math.abs(p.position[2] - z) > 0.3) { shoved(p, STANDS.foot[near][0], z); return false; }
  p.stance = 'air';
  p.stunt = { kind: 'hang', on: host(c).world.course!.def.edges!.findIndex((e) => e.id === lip + near), u: z - HANDS[near] + 0.9, t: 0, n: 0, face: -Math.PI / 2 };
  return true;
}
/** It waits on the wall. Whoever has not come up after a while is there all the same. */
const PATIENCE = 14;
function gathers(c: C) {
  if (c.big || c.id !== 'breach') return;
  const all = crew(c), here = all.some((p) => inside(areas.rampart, ...p.position));
  c.counters['breach/empty'] = here || !all.length ? 0 : n(c, 'empty') + 1;
  if (n(c, 'empty') < PATIENCE * 30) return;
  c.counters['breach/empty'] = 0;
  all.forEach((p, i) => haul(c, p, STANDS.walk[i % 4], RUN[1]));
}

// ---- The light
const ESCORT = 7;
/** In the metres of the walk: x north along it, z out into the field. */
const onWalk = (p: PlayerState) => { const x = p.position[0] - WALK.at[0], z = p.position[2] - WALK.at[2], a = Math.cos(WALK.yaw), b = Math.sin(WALK.yaw); return [x * a - z * b, p.position[1] - WALK.at[1], x * b + z * a]; };
const offWalk = (p: PlayerState) => { const [x, y, z] = onWalk(p); return y < FLOOR - 0.5 || Math.abs(x) > 4.4 || z < -2.7 || z > 0.4; };
/** The way from the yard onto the walk, over its stair. */
const STAIR = [[3.15, -6.4], [3.15, -2.6], [2.6, -1.2]] as const;
function stays(p: PlayerState) {
  if (p.stunt) return;
  const [x, y, z] = onWalk(p), a = Math.cos(WALK.yaw), b = Math.sin(WALK.yaw), field = (u: number, w: number): [number, number] => [WALK.at[0] + u * a + w * b, WALK.at[2] - u * b + w * a];
  if (!offWalk(p)) {
    const over = -1.75 - z, along = Math.abs(x) - 3.3, hard = (d: number) => (d > 0 ? Math.min(5.5, 1 + d * 9) : 0);
    if (over > 0 || along > 0) { const u = -Math.sign(x) * hard(along), w = hard(over); p.swept = [Math.round((u * a + w * b) * 8) / 8, Math.round((w * a - u * b) * 8) / 8]; }
    return;
  }
  // Out in the field there is no way in: the gate is shut. The blow finds him there.
  if (z > 0.4) return;
  const k = z > -2.7 && y > FLOOR - 0.9 ? 2 : Math.abs(x - 3.15) < 0.5 && z > -6.9 ? (z > -2.9 ? 2 : 1) : 0;
  const [u, w] = field(STAIR[k][0], STAIR[k][1]);
  shoved(p, u, w, 5);
}
const group = (c: C, name: string) => { const a = host(c).s.army, k = a.groups.indexOf(name), out: number[] = []; if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i); return out; };
/** Moves one of mine by hand, never faster than a man runs, and says how he does it. */
function goes(c: C, i: number, x: number, z: number, top: number, most: number, how: number, yaw: number) {
  const g = host(c), a = g.s.army, v = a.view, dx = x - v.x[i], dz = z - v.z[i], d = Math.hypot(dx, dz), k = d > most / 30 ? most / 30 / d : 1;
  v.x[i] += dx * k; v.z[i] += dz * k;
  const y = g.world.groundHeight(v.x[i], v.z[i], top), rise = y - v.y[i];
  v.y[i] += Math.max(-0.24, Math.min(0.12, rise));
  v.yaw[i] += Math.max(-0.2, Math.min(0.2, Math.atan2(Math.sin(yaw - v.yaw[i]), Math.cos(yaw - v.yaw[i]))));
  v.anim[i] = how; v.phase[i] = ((c.tick + i * 5) / 21) % 1;
  a.passive[i] = 1; a.vy[i] = a.vx[i] = a.vz[i] = a.wind[i] = 0;
}
export function lightAt(c: C): Vec3 { const course = host(c).world.course!; return toWorld(course.pose(course.piece('light'), host(c).s.time), [0, 0, 0]); }
function light(c: C) {
  if (c.big !== 'light') return;
  mark(c, 'breach/lit');
  const { counters } = c, { state } = host(c).world.course!, k = host(c).world.course!.piece('light'), [x, y, z] = lightAt(c), men = group(c, 'light'), v = host(c).s.army.view;
  const more = mark(c, 'breach/escort') ? ESCORT : men.length < 3 ? 3 : 0;
  for (let j = 0; j < more; j++) c.act({ spawn: { unit: (['penitent', 'levy', 'manAtArms'] as const)[j % 3], at: [x + 3 + 1.4 * j, y, z - 2 + 1.3 * (j % 4)], group: 'light', fixed: true, passive: true, contingent: 'guild' } });
  // Whoever has it falls, and the light lies in the grass for a second. Then the next one has it.
  const has = men.find((i) => v.id[i] === n(c, 'has')) ?? -1;
  if (has < 0 && men.length) {
    if (counters['breach/has'] !== undefined) { counters['breach/shot'] = n(c, 'shot') + 1; counters['breach/lies'] = c.tick + (n(c, 'shot') > 5 ? 0 : 34); c.act(cue('light/falls')); if (mark(c, 'said/got')) c.act(lines.got); }
    counters['breach/has'] = v.id[men.reduce((p, q) => (flat(v.x[q], v.z[q], x, z) < flat(v.x[p], v.z[p], x, z) ? q : p))];
  }
  // The mark is on the light, and whoever went for it stood behind the palisade and saw nothing of it. The others stand shoulder to shoulder behind him and
  // hold him up here. Whoever has jumped down all the same is led to the stair and up it again.
  crew(c).forEach((p) => stays(p));
  if (c.piece('light') > ARRIVES - 2.4 && mark(c, 'said/blown')) c.act(lines.blown);
  const lies = c.tick < n(c, 'lies'), stands = !state.starts[k];
  if (since(c, 'breach/lit') >= LIT && mark(c, 'breach/runs')) c.act({ piece: 'light', do: 'start' });
  if (lies && state.starts[k]) state.starts[k]++;
  men.forEach((i, j) => {
    const mine = v.id[i] === n(c, 'has'), a = j * 2.4, to = mine ? [x, z] : [x + 1.6 + 1.5 * Math.cos(a), z + 2.4 * Math.sin(a)];
    goes(c, i, to[0], to[1], y + 1.4, 6.6, lies && mine ? anim.kneel : lies ? anim.shieldWall : stands ? (mine ? anim.brace : anim.shieldWall) : anim.run, Math.atan2(x + 317, z - 42));
  });
}

// ---- The wall goes
/** Our own kegs lay at the foot of it. Along the wall from the gate to the walk, and how far out. */
const POWDER: Vec3[] = [[-315.9, -7.1, 41.4], [-316.1, -6.9, 43], [-315.8, -7, 44.6], [-315.7, -6.8, 46.2], [-316, -6.6, 42.2]];
const later = (c: C, key: string, seconds: number) => since(c, 'breach/goes') >= seconds && mark(c, key);
function blows(c: C) {
  if (!past(c, 'goes')) return;
  const g = host(c), a = g.s.army, v = a.view;
  // Fire, not earth: a stick of dynamite threw grey paving over a wall of wood, and broke it into equal crumbs.
  mark(c, 'breach/goes');
  KEGS.forEach((t, k) => { if (later(c, 'breach/keg' + k, TOLD + t)) c.act({ blast: POWDER[k], radius: 1.5 + 0.12 * k, kind: 'firePot', damage: 1 }); });
  // Every keg shoves the logs against him, and him away from them: half a step each time, as far as the walk goes.
  const goesOn = since(c, 'breach/goes') - TOLD;
  if (goesOn > 0 && goesOn < MAIN) for (const p of crew(c)) {
    const [x, y, z] = onWalk(p), hit = KEGS.reduce((sum: number, t) => sum + (goesOn >= t && goesOn < t + 0.16 ? 1 : 0), 0);
    if (!p.stunt && y > FLOOR - 0.5 && Math.abs(x) < 4.4 && z > -1.7 && hit) p.swept = [-Math.round(Math.sin(WALK.yaw) * 14) / 8, -Math.round(Math.cos(WALK.yaw) * 14) / 8];
  }
  // Told ahead by as much as a start: he leaves the boards in the moment everything comes over.
  if (later(c, 'breach/off', MAIN)) {
    c.act({ sweep: 'thrown', near: THROWN[0], radius: 4.7 });
    c.act({ sweep: 'taken', near: [-319.5, -6.2, 43.2], radius: 14 });
    c.act({ piece: 'walk', do: 'start' });
    c.act({ piece: 'heap', do: 'start', in: TOLD + 0.1 });
    c.act({ piece: 'stair', do: 'remove', in: TOLD + 0.45 });
  }
  if (since(c, 'breach/goes') < TOLD + MAIN || !mark(c, 'breach/blown')) return;
  mark(c, 'open');
  c.act(cue('wall/blown'));
  for (const [k, z] of [40.9, 43.1, 45.4].entries()) c.act({ blast: [-315.2 + 0.4 * (k % 2), -6.4, z], radius: 2.9, kind: 'firePot', damage: k === 1 ? 24 : 1 });
  for (let i = 0; i < v.count; i++) {
    const name = a.groups[a.group[i]];
    if (name === 'tower1') v.yaw[i] = 0;
    if (!(a.hp[i] > 0) || a.boss[i]) continue;
    if (name === 'tower1') { wound(g, i, a.hp[i], [4, -2, 0], 'crush'); mark(c, 'tower1/burns'); mark(c, 'tower1/down'); c.act(cue('tower1/falls')); }
    else if ((name === 'light' || name === 'assault') && flat(v.x[i], v.z[i], -316, 44) < 15) wound(g, i, 999, [(v.x[i] + 316) * 0.4, 3, (v.z[i] - 44) * 0.4], 'blast');
  }
  // What is left of the second tower goes in the same fire. On the heap it was two walls of planks round whoever stood there, and it cannot go where one sees it go.
  if (mark(c, 'tower1/gone')) for (const i of slots(c, 'tower1')) { v.engine[i] = 0; v.y[i] = -60; }
  c.act({ group: 'assault', pose: 'flee' });
}

// ---- The gap
const CROWD: UnitId[] = ['levy', 'spearman', 'levy', 'manAtArms', 'levy', 'penitent', 'manAtArms', 'spearman'];
const LANES = 9, LANE = 1.02, MIDDLE = 43;
/** Metres in which nobody can stand but himself. */
const ELBOW = 0.62;
/** Seconds from one shove that runs through all of them to the next. */
const SURGE = 1.9;
/**
 * What one of them does in the crush. Nobody does the same as his neighbour, and nobody does one thing for long: he puts his weight against the one before him, is
 * pushed back a step, stumbles over a log and is on one knee, gets up. `x` is metres back, `z` metres aside.
 */
function wrestles(k: number, seconds: number): { how: number; x: number; z: number; turn: number } {
  const long = 1.5 + ((k * 0.37) % 1) * 1.3, at = seconds / long + k * 0.61, u = at % 1, what = Math.abs(Math.floor(Math.sin(Math.floor(at) * 7.7 + k * 3.1) * 1000)) % 7, bump = Math.sin(Math.min(1, u * 1.6) * Math.PI), side = k % 2 ? 1 : -1;
  if (what < 2) return { how: anim.shove, x: -0.3 * bump, z: 0.1 * side * bump, turn: 0.15 * side };
  if (what === 2) return { how: anim.stagger, x: 0.55 * bump, z: 0.14 * side * bump, turn: 0.3 * side };
  if (what === 3) return { how: u < 0.4 ? anim.stagger : anim.kneel, x: 0.2, z: 0.4 * side * Math.min(1, u * 2.5), turn: 0.9 * side };
  if (what === 4) return { how: anim.grab, x: -0.15 * bump, z: 0, turn: 0.7 * side };
  if (what === 5) return { how: anim.brace, x: 0.12, z: 0.05 * side, turn: -0.2 * side };
  return { how: anim.shieldWall, x: 0, z: 0, turn: 0.1 * side };
}
function press(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, all = crew(c);
  // Shapes first, on what is left of the wall, against the fire. They look for us as we look for them.
  if (c.big === 'silence' && since(c, 'breach/silence') > 1.6 && mark(c, 'breach/crowd')) {
    const count = Math.min(72, 36 + 12 * (c.players.length - 1));
    for (let k = 0; k < count; k++) c.act({ spawn: { unit: CROWD[k % CROWD.length], at: [CREST.west + 0.5 + Math.floor(k / LANES) * 1.05, CREST.top, MIDDLE + ((k % LANES) - 4) * LANE], group: 'press', fixed: true, passive: true, contingent: k % 3 ? 'household' : 'pilgrims' } });
  }
  if (!['silence', 'meet', 'crush'].includes(c.big) || !all.length) return;
  const men = group(c, 'press'), mean = all.reduce((sum, p) => sum + p.position[0], 0) / all.length, t = since(c, 'breach/meet');
  const front = c.big === 'silence' ? CREST.west + 0.4 : c.big === 'meet' ? Math.max(mean + 1.1, CREST.west - t * 5) : mean - 0.7;
  const near = all.map(() => 0);
  men.forEach((i, k) => {
    const row = Math.floor(k / LANES), sway = 0.16 * Math.sin(c.tick * 0.05 + k * 1.7), calm = c.big === 'silence', does = c.big === 'crush' ? wrestles(k, c.tick / 30) : { how: 0, x: 0, z: 0, turn: 0 };
    // A shove comes from behind and runs through the rows to the front. No two rows stand behind each other like tiles.
    const surge = c.big === 'crush' ? 0.32 * Math.max(0, Math.sin(((c.tick / 30) / SURGE - row * 0.12) * 2 * Math.PI)) ** 2 : 0;
    let x = front + row * (calm ? 1.05 : 0.88) + sway + 0.3 * Math.sin(k * 5.1) + does.x - surge, z = MIDDLE + ((k % LANES) - 4 + (row % 2) * 0.5 - 0.25) * LANE + 0.3 * Math.sin(k * 3.3) + sway + does.z;
    for (const p of all) { const d = flat(x, z, p.position[0], p.position[2]); if (d < ELBOW + 0.12) { const u = d > 0.05 ? (ELBOW + 0.12) / d : 1; x = p.position[0] + (x - p.position[0] || 0.7) * u; z = p.position[2] + (z - p.position[2]) * u; } }
    // Behind him is the lens, and none of them between it and him. Whoever has been shoved in there gets out of it to the side first.
    if (c.big === 'crush') for (const p of all) {
      const stuck = v.x[i] < p.position[0] - 0.3 && Math.abs(v.z[i] - p.position[2]) < 1.2, side = (stuck ? v.z[i] : z) - p.position[2];
      if (stuck) x = v.x[i];
      if (x < p.position[0] - 0.3 && Math.abs(side) < 1.2) z = p.position[2] + (side < 0 ? -1.25 : 1.25);
    }
    // Whoever is beside the lens or behind it lifts no shield: it would be all of the picture.
    const behind = all.some((p) => v.x[i] < p.position[0] + 0.2 && Math.abs(v.z[i] - p.position[2]) < 2.6), mixed = [anim.shove, anim.shieldWall, anim.brace, anim.run][k % 4];
    const how = calm ? (k % 5 ? anim.idle : anim.brace) : v.x[i] - x > 1.4 ? anim.run : c.big !== 'crush' ? mixed : behind && does.how === anim.shieldWall ? anim.shove : does.how;
    goes(c, i, x, z, x > CREST.west ? CREST.top + 0.5 : v.y[i] + 0.7, calm ? 1 : c.big === 'meet' ? 6.2 : 2.6, how, Math.PI / 2 + 0.3 * Math.sin(k * 2.9) + does.turn);
    all.forEach((p, j) => { if (flat(v.x[i], v.z[i], p.position[0], p.position[2]) < 1.2) near[j]++; });
  });
  if (c.big !== 'crush') return;
  // His feet hardly touch the ground. Whoever leans into it is faster, whoever stands still is carried all the same.
  all.forEach((p, j) => {
    if (p.stunt) return;
    const { frame } = g.s.kit[g.s.players.indexOf(p)], push = -(frame.moveX * Math.cos(p.yaw) - frame.moveY * Math.sin(p.yaw)) < -0.4 ? 0.5 : 0;
    // With every shove he is carried two steps, and between them he is thrown back half a one.
    const beat = Math.sin((c.tick / 30 / SURGE) * 2 * Math.PI + j), left = CREST.west - 0.45 - p.position[0], side = Math.max(-0.6, Math.min(0.6, HANDS[j % 4] - p.position[2]));
    p.swept = [Math.round(Math.max(-0.5, Math.min(1.35 + push + 1.5 * beat, left * 2)) * 8) / 8, Math.round((side + 0.55 * Math.sin(c.tick * 0.083 + j * 2)) * 8) / 8];
    if (beat > 0.55 && near[j] > 1 && c.tick - n(c, 'shoved' + p.id) > SURGE * 24) { c.counters['breach/shoved' + p.id] = c.tick; contactPlayer(g, p, { what: 'shove', cause: 'body', at: [p.position[0] - 0.5, p.position[1] + 1.2, p.position[2] + 0.3 * Math.sin(c.tick)], push: [1.6, 0, 0.9 * Math.sin(c.tick * 0.31)] }); }
    p.crush = near[j] > 2 ? 0xaaaa : 0x5555;
    // Somebody has an arm free, and a knife in it. It never kills him.
    if (c.tick % 40 === j * 10 && p.health > 48 && near[j] > 3) { p.health -= 4; g.events.push({ type: 'playerHurt', player: p.id, from: [p.position[0] + 0.6, p.position[1] + 1, p.position[2]], amount: 4 }); }
  });
}

// ---- The hand
function hand(c: C, freed: Campaign['freed']) {
  const g = host(c), course = g.world.course!;
  if (past(c, 'crush') && mark(c, 'breach/helpers')) helpers(freed).forEach(({ kind = 'neighbour' }, k) => { c.act({ person: 'breach/' + k, kind, at: [CREST.at[0] + 0.6, CREST.top, HANDS[k]] }); c.act({ person: 'breach/' + k, mode: 'wait' }); });
  if (c.big === 'hand') crew(c).forEach((p) => {
    // He is shoved against the foot of it, and the next thing he feels is somebody at his collar.
    if (!p.stunt && p.position[1] < CREST.top - 0.4) lifted(c, p, 'hand');
  });
  // They have been carried over by our own people. Whoever is still down there does not get up again, and the others have a fight.
  if (past(c, 'hand')) for (const i of group(c, 'press')) {
    const a = g.s.army, v = a.view;
    // Nobody dies right on the edge: that is where the hand comes from.
    if (v.x[i] < CREST.west - 0.4) {
      // Whoever nobody looks at is gone: with all of them dead there they lay in rows, each in his own round pool. Of the others one falls now, one then.
      const seen = crew(c).some((p) => (v.x[i] - p.position[0]) * -Math.sin(p.yaw) + (v.z[i] - p.position[2]) * -Math.cos(p.yaw) > -0.4);
      if (!seen) c.retire(v.id[i]); else if ((c.tick + i * 13) % 47 === 0) wound(g, i, 999, [1, 0, 0], 'melee');
    }
    else if (past(c, 'hold')) a.passive[i] = 0;
    else goes(c, i, v.x[i] + 0.4, v.z[i], CREST.top + 0.4, 1.6, anim.stagger, Math.PI / 2);
  }
}

/** Whoever goes down in the gap or on the heap is pulled up again by the collar, onto the heap, among his own. Nobody watches this lying down. */
const LIES = 3.2;
function collar(c: C) {
  if (!past(c, 'hand') || c.big === 'over') return;
  const g = host(c);
  c.players.forEach((p, i) => {
    const key = 'breach/lies/' + p.id;
    c.counters[key] = p.stance === 'downed' || p.stance === 'dead' ? (c.counters[key] ?? 0) + 1 : 0;
    // Shoved over the edge, back to where he came from: they have him up again before he has found out how. Only somebody on his feet: whoever
    // lies there is helped above, and stood up without any health he could never be helped again.
    const under = 'breach/under/' + p.id, below = past(c, 'hold') && p.health > 0 && p.stance !== 'downed' && !p.stunt && p.position[0] < CREST.west + 0.2 && p.position[1] < CREST.top - 0.6;
    c.counters[under] = below ? (c.counters[under] ?? 0) + 1 : 0;
    if (c.counters[under] > 8) lifted(c, p, 'lip');
    if (c.counters[key] < LIES * 30) return;
    c.counters[key] = 0;
    const k = g.s.kit[i];
    k.bleed = k.rescue = 0;
    delete g.s.acts.fallen[p.id];
    p.health = 60;
    // Up again where he lies. If that is at the foot of it, he is over the edge again a moment later.
    p.stance = 'stand'; p.velocity = [0, 0, 0]; p.motion = newMotion(); delete p.stunt;
    g.events.push({ type: 'playerRevived', player: p.id, by: null });
  });
}

// ---- Holding it
const WAVE: UnitId[] = ['manAtArms', 'levy', 'spearman', 'levy', 'knight', 'levy', 'penitent', 'spearman'];
/** East of this nobody stands who wants to stand. */
const OUT = -310.6;
const inFight = (c: C) => group(c, 'holders').length + group(c, 'press').length;
const back = (far: number) => (far > 0 ? Math.round(Math.min(4.5, 1 + far * 2) * 8) / 8 : 0);
function keeps(p: PlayerState, north = -Infinity) {
  // And behind him it goes down two metres: whoever steps back while the tower falls would spend the end of it at the foot of the heap.
  const edge = CREST.west + 0.7 - p.position[0], west = edge > 0 && p.position[1] > CREST.top - 0.5 ? Math.round(Math.min(5.5, 1 + edge * 7) * 8) / 8 : 0;
  const x = back(p.position[0] - OUT), z = back(north - p.position[2]);
  if (!p.stunt && (x || z || west)) p.swept = [west - x, z];
}
const aside = (freed: Campaign['freed']) => helpers(freed).map((f, k) => ({ id: 'breach/' + k, to: stands(f, HEAP) }));
function hold(c: C, freed: Campaign['freed']) {
  const { counters } = c, g = host(c);
  if (c.big !== 'hold') return;
  mark(c, 'breach/hold');
  // Whoever pulled somebody up goes to one end of the heap, out of his picture, and takes his rifle again: from there on he is a friend like the others.
  if (since(c, 'breach/hold') > 0.8 && mark(c, 'breach/aside')) aside(freed).forEach(({ id, to }) => c.act({ person: id, to, pace: 'run' }));
  if (since(c, 'breach/hold') > 1.5) g.s.people = g.s.people.filter((h) => { const one = aside(freed).find((q) => q.id === h.id); return !one || (flat(h.position[0], h.position[2], one.to[0], one.to[2]) > 0.5 && since(c, 'breach/hold') < 6); });
  const extra = c.players.length - 1, most = Math.round((8 + 5 * extra) * (g.s.acts.retries ? 0.7 : 1)), alive = inFight(c), t = since(c, 'breach/hold');
  counters['breach/fallen'] = Math.max(n(c, 'fallen'), n(c, 'sent') - group(c, 'holders').length);
  if (alive <= most - 3 && c.tick >= n(c, 'next')) {
    counters['breach/next'] = c.tick + 66;
    for (let k = 0; k < Math.min(4 + extra, most - alive); k++) c.act({ spawn: { unit: WAVE[(n(c, 'sent') + k) % WAVE.length], at: [-300.5 - (k % 2) * 1.2, -8, 37 + ((k * 2.1 + n(c, 'sent') * 0.7) % 6.6)], group: 'holders', fixed: true, contingent: 'household' } });
    counters['breach/sent'] = n(c, 'sent') + Math.min(4 + extra, most - alive);
  }
  // Down there are all the others. Their weight puts him back on the heap, among his own.
  for (const p of crew(c)) keeps(p);
  if (t > 1.5 && mark(c, 'breach/mass')) for (let k = 0; k < 4; k++) c.act({ herd: 'mass' + k, press: true, pace: 0.9, width: 26, way: [[-289 + k * 2.6, -8.7, 40]] });
}

// ---- And down
/** One of the four blocks of the host turns and runs. */
function breaks(c: C, k: number) { c.act({ herd: 'mass' + k, way: null }); c.act({ group: 'mass' + k, pose: 'flee' }); }
function turns(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  // Nobody goes under it: those who stand beside him hold on to him.
  if (c.big === 'turns') for (const p of crew(c)) { keeps(p, STANDS.away[2][2] - 0.4); p.health = Math.max(p.health, 45); }
  if (c.big === 'turns' && since(c, 'breach/tower') > 0.4) {
    const at = towerWays[0].at(-1)!, all = crew(c), sees = (p: PlayerState, least = 0.8) => { const x = at[0] - p.position[0], z = at[2] - p.position[2]; return (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / Math.hypot(x, z) > least; };
    // Everybody has it in his picture for half a second, or it has waited long enough.
    c.counters['breach/faced'] = all.length && all.every((p) => sees(p)) ? n(c, 'faced') + 1 : 0;
    if ((n(c, 'faced') > SEEN * 30 || since(c, 'breach/tower') >= PATIENT) && mark(c, 'breach/falls')) {
      c.act({ piece: 'burning', do: 'then' });
      c.act(cue('breach/turns'));
      // The first ranks are told, because the host stands `still` and does not run by itself. Those further back see it come down first.
      for (const k of [0, 1]) breaks(c, k);
    }
    if (since(c, 'breach/falls') > 2.4 && mark(c, 'breach/last')) for (const k of [2, 3]) breaks(c, k);
    // Whoever stands under it runs at the first sound, and all the others when it goes. Nobody is left standing there to be shot at.
    const under = since(c, 'breach/falls') < 0;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && !a.boss[i] && (!under || flat(v.x[i], v.z[i], -309, 40) < 20)) { a.passive[i] = 0; a.panic[i] = Math.max(a.panic[i], 90); }
  }
  if (past(c, 'turns') && mark(c, 'breach/tower')) {
    // Nobody is left behind him, or he turns his back to it to shoot. The town has seen to them.
    for (const i of [...group(c, 'press'), ...group(c, 'holders')]) if (v.x[i] < CREST.at[0] + 1) { if (crew(c).some((p) => (v.x[i] - p.position[0]) * -Math.sin(p.yaw) + (v.z[i] - p.position[2]) * -Math.cos(p.yaw) > -0.4)) wound(g, i, 999, [-1, 0, 0.6 * Math.sin(i * 5)], 'melee'); else c.retire(v.id[i]); }
  }
  if (since(c, 'breach/falls') >= LANDED + 0.4 && mark(c, 'breach/landed')) {
    c.act({ piece: 'burning', do: 'remove' });
    c.act(cue('tower0/falls'));
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && Math.abs(v.x[i] - towerWays[0].at(-1)![0] - Math.tan(TWIST) * (v.z[i] - 28)) < 3.6 && v.z[i] > 28 && v.z[i] < 47) wound(g, i, 999, [0, 0, 3], 'crush');
  }
  // It is getting light. Nobody has had the time to look.
  if (past(c, 'hold')) hour(c, 6.35, 0.006);
  if (c.big === 'look') for (const p of crew(c)) keeps(p);
  if (past(c, 'look') && mark(c, 'breach/breaks')) {
    c.act({ group: 'holders', pose: 'flee' });
    c.act({ group: 'press', pose: 'flee' });
    c.act({ group: 'assault', pose: 'flee' });
    for (let k = 0; k < 4; k++) breaks(c, k);
  }
  if (c.big === 'over' && mark(c, 'breach/over')) { c.act(cue('breach/over')); c.act(lines.go); }
}

/** Every tick of the act. */
export function breach(c: C, freed: Campaign['freed']) {
  if (c.big === 'silence') mark(c, 'breach/silence');
  if (c.big === 'meet') mark(c, 'breach/meet');
  // Whoever let the towers stand has them burning now all the same: it is the light of all that follows, and the end of it.
  if (mark(c, 'breach')) {
    // And whoever begins here finds the night as it would have become.
    for (const key of ['lamps', 'towers']) c.counters[key] ??= c.tick - 300 * 30;
    for (const k of [0, 1]) {
      if (k && !slots(c, 'tower1').length) c.act({ spawn: { unit: 'siegeTower', at: towerWays[k].at(-1)!, group: 'tower' + k, contingent: 'guild' } });
      c.counters['tower' + k] = 999;
      torch(c, k);
    }
    // The one that burns on is a piece of its own from now on: the engine would not wait with its fall.
    for (const i of slots(c, 'tower0')) c.retire(host(c).s.army.view.id[i]);
    mark(c, 'tower0/down');
    c.act({ piece: 'burning', do: 'start' });
  }
  palisadeGoes(c);
  gathers(c);
  light(c);
  blows(c);
  press(c);
  hand(c, freed);
  collar(c);
  hold(c, freed);
  turns(c);
}
/** For whoever starts behind it: the wall lies there, and nobody has seen it go. */
export function ruins(c: C) {
  if (since(c, 'breach/blown') >= 0 || !mark(c, 'breach/ruins')) return;
  mark(c, 'open'); mark(c, 'breach/over');
  for (const id of ['walk', 'heap', ...PARTS]) if (!(c.piece(id) > 0)) c.act({ piece: id, do: 'start' });
  for (const id of ['leafS', 'leafN']) c.act({ piece: id, do: 'then' });
  c.act({ piece: 'stair', do: 'remove' });
  c.act(cue('breach/over'));
}
/** Where it is to be looked for. */
export function atBreach(c: C): Vec3 {
  if (!c.big) return areas.rampart.center;
  if (c.big === 'light') return lightAt(c);
  if (!past(c, 'hand')) return past(c, 'crush') ? STANDS.foot[1] : GAP;
  // The end of the heap from which one sees all of it, and where it does not come down.
  if (c.big === 'turns' || c.big === 'look') return STANDS.away[0];
  // Out to where they run. With the crest itself as the goal whoever stood on it already went looking for it behind the heap.
  return past(c, 'look') ? areas.field1.center : [-309, -7.4, 42];
}
