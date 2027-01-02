import { LEAD } from '../../../src/sim/heave.ts';
import type { Block, CourseDef, Edge, Key, Piece } from '../../../src/shared/course.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { Button, type PlayerState, type UnitId, type Vec3 } from '../../../src/shared/types.ts';
import type { Action, Big, MissionContext } from '../../../src/sim/mission.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { mayFall } from '../../../src/sim/felled.ts';
import { before, jostle } from '../../../src/sim/jostle.ts';
import { inside } from '../../../src/sim/region.ts';
import { blowsOf, feels } from '../../../src/shared/blow.ts';
import { anim } from '../../../src/sim/state.ts';
import type { Campaign } from '../campaign.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { HEAP, helpers, CORNERED, stands } from './friends.ts';
import { areas, CREST, HANDS, towerLong, towerSpeed, towerTurn, towerWays, WALK } from './places.ts';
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
export const RUN: Vec3[] = [[-270, -9.6, 34.4], [-280.5, -9.3, 34.9], [-299, -8.2, 41.4], [-316.3, -7.3, 42.1]];
const PACE = 5.2, run: Key[] = [];
RUN.slice(1).reduce((t, p, i) => { const next = t + Math.hypot(p[0] - RUN[i][0], p[2] - RUN[i][2]) / PACE; run.push({ t: next, move: [p[0] - RUN[0][0], p[1] - RUN[0][1], p[2] - RUN[0][2]], ease: 'linear' }); return next; }, 0);
const ARRIVES = run.at(-1)!.t;
/** Seconds it only stands there and burns, while everything round it goes out. Whoever was busy has turned to it by then. */
const LIT = 2.3;
/** Local metres of the walk: x north along the wall, y up, z out into the field. It stands behind the palisade, chest high under its points. */
const FLOOR = WALK.high;
/** Half as thick as its boards. Under them it is 1.36 m high less this, and somebody who crouches is 1.29 m: under boards of 20 cm he was in them, and held. */
const BOARD = 0.03;
/** Keep the id: the camera leaves the piece `walk` of this mission alone by its name. */
const walk: Piece = {
  id: 'walk', at: WALK.at, yaw: WALK.yaw,
  // Feet stand on the plain ones. What one sees is `dress`; the three posts are only there to say that it is wood.
  blocks: [oak([-1.68, FLOOR - BOARD, -1.25], [2.32, BOARD, 1.05]), oak([-1.68, FLOOR / 2 - BOARD, -2.24], [2.32, FLOOR / 2 - BOARD, 0.05]), ...[-3.9, 0].map((x) => wood([x, FLOOR / 2, -0.4], [0.07, FLOOR / 2 - 0.25, 0.07]))],
  dress: [{ model: 'boardwalk', at: [0, 0, 0] }],
  // It lifts, hangs for a breath, and goes over backwards. Its own posts catch it and it stays leaning there, boards towards the yard: flat, it sank out of sight behind the low wall.
  keys: [{ t: 0.22, turn: [0, 0.05, 0], move: [0, 0.12, 0], ease: 'stop' }, { t: 1.25, turn: [0, -0.99, 0], move: [0, 0.48, 0], ease: 'fall' }, { t: 1.38, turn: [0, -0.92, 0], move: [0, 0.52, 0], ease: 'stop' }, { t: 1.52, turn: [0, -0.95, 0], move: [0, 0.5, 0], ease: 'fall' }],
  cues: [{ t: 0.05, what: 'crack', at: [3, FLOOR, -1], energy: 0.9, dust: 0.3 }, { t: 0.6, what: 'crack', at: [-1, FLOOR, -1], energy: 0.7, dust: 0.3 }, { t: 1.25, what: 'hit', at: [0, 1, -2], energy: 0.9, dust: 0.45 }],
};
/** Its northern part, over the powder. It breaks off, goes higher and further round than the rest, and lies lower, with its torn boards towards them. */
const NORTH_PART = 2.3;
const walkNorth: Piece = {
  id: 'walkNorth', at: [WALK.at[0] + NORTH_PART * Math.cos(WALK.yaw), WALK.at[1], WALK.at[2] - NORTH_PART * Math.sin(WALK.yaw)], yaw: WALK.yaw,
  blocks: [oak([0.02, FLOOR - BOARD, -1.25], [1.68, BOARD, 1.05]), oak([-0.73, FLOOR / 2 - BOARD, -2.24], [0.93, FLOOR / 2 - BOARD, 0.05]), wood([1.6, FLOOR / 2, -0.4], [0.07, FLOOR / 2 - 0.25, 0.07])],
  dress: [{ model: 'boardwalkNorth', at: [0, 0, 0] }],
  keys: [{ t: 0.16, turn: [0.05, 0.12, 0.05], move: [0, 0.3, 0], ease: 'stop' }, { t: 0.98, turn: [0.24, -1.32, 0.09], move: [0.1, 0.42, -0.1], ease: 'fall' }, { t: 1.1, turn: [0.23, -1.2, 0.08], move: [0.1, 0.47, -0.1], ease: 'stop' }, { t: 1.25, turn: [0.24, -1.26, 0.09], move: [0.1, 0.43, -0.1], ease: 'fall' }],
  cues: [{ t: 0.03, what: 'crack', at: [-1.6, FLOOR, -1.2], energy: 1, dust: 0.35 }, { t: 0.98, what: 'hit', at: [0, 1, -2], energy: 0.8, dust: 0.4 }],
};
const STEPS = 8, RISE = 0.27, TREAD = 0.42;
const stair: Piece = {
  id: 'stair', at: WALK.at, yaw: WALK.yaw, keys: [], dress: [{ model: 'boardStair', at: [0, 0, 0] }],
  blocks: Array.from({ length: STEPS }, (_, n) => { const top = FLOOR - RISE * (n + 1); return oak([3.15, top / 2, -2.3 - TREAD * (n + 0.5)], [0.8, top / 2, TREAD / 2]); }),
};
/** The tops of the steps at both its open sides. */
const SHELVES = Array.from({ length: 10 }, (_, n) => 1.7 - 0.2 * n);
/** What was the second tower and nine metres of wall. Two metres high where we come from, and steps of shields and beams where they do. */
const heap: Piece = {
  id: 'heap', at: [CREST.at[0], CREST.at[1] - 2.3, CREST.at[2]], late: true, dress: [{ model: 'breachHeap', at: [0, 0, 0] }],
  // The powder lifts the ground under the wall. It comes up behind the logs while they fall.
  // In half a second it shot whoever stood outside the wall four metres straight up, and he came down on the same spot.
  keys: [{ t: 1, move: [0, 2.3, 0], ease: 'smooth' }],
  blocks: [
    oak([0, 0.5, 0], [1.4, 1.5, 5.1]),
    // Two hands high each and as deep as a foot, as far down as the timber lies. They were twice as high, and nobody who came from the field could take one.
    ...SHELVES.map((top, n) => oak([1.4 + 0.375 * (n + 0.5), (top - 1) / 2, 0], [0.1875, (top + 1) / 2, 5.1])),
    ...SHELVES.map((top, n) => oak([0, (top - 1) / 2, -5.1 - 0.375 * (n + 0.5)], [1.4, (top + 1) / 2, 0.1875])),
  ],
};
/**
 * The first tower burns until it has nothing left to stand on, and goes along the wall, right past the gap. While it leans it twists, a little out into the
 * field: straight along the wall it came down on the edge of the heap, and all one saw of it was the underside of its boards. And not further than this:
 * at 0.34 it fell right through the bronze stallions.
 */
const TWIST = 0.1;
const over = (t: number, angle: number, ease: Key['ease']): Key => ({ t, turn: [TWIST * Math.min(1, angle / 0.52), 0, angle], move: [0, 2.3 * Math.sin(angle), 2.3 * (1 - Math.cos(angle))], ease });
/** Its foot gives way in half a second. After that nothing but its own weight moves it: a stake 18.8 m high that goes over on its foot, slowly at first and never slower. It used to stop twice on its way, and everybody was told of a blow that was none. */
const GIVES = 0.5, LEANS = 0.05, TALL = 18.8, LEVEL = 1.5;
const topple: Key[] = [over(GIVES, LEANS, 'smooth')];
{ let angle = LEANS, pace = 0; for (let k = 1; angle < LEVEL; k++) { for (let j = 0; j < 10 && angle < LEVEL; j++) { pace += ((1.5 * 9.81) / TALL) * Math.sin(angle) * 0.01; angle += pace * 0.01; } topple.push(over(Math.round((GIVES + k * 0.1) * 10) / 10, Math.round(Math.min(LEVEL, angle) * 1e4) / 1e4, 'linear')); } }
export const LANDED = topple.at(-1)!.t;
/** Seconds from the script's word to the blow: the engine lets every piece wait a moment before it moves. Counted without it he flew 0.4 s before the tower was down. */
export const STRIKES = LANDED + LEAD / 30;
const burning: Piece = {
  id: 'burning', at: towerWays[0].at(-1)!, yaw: Math.PI / 2, late: true,
  blocks: [
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => oak([x * 2.05, 9.4, z * 2.35], [0.17, 9.4, 0.17]))),
    ...[-1, 1].map((x) => oak([x * 2.2, 6.2, 0], [2.3, 5.2, 0.07], { yaw: Math.PI / 2 })), oak([0, 5.4, -2.5], [2.1, 4.9, 0.07]),
    ...[4, 8, 11.8, 15.2, 18.8].map((y) => oak([0, y, 0], [2.4, 0.12, 2.6])),
  ],
  keys: [],
  then: {
    keys: topple,
    // It burns against the night sky. With all their dust these stood grey in front of it for two seconds, and again when it lay there.
    cues: [{ t: 0.1, what: 'crack', at: [0, 4, 0], energy: 0.7, dust: 0 }, { t: 1.5, what: 'creak', at: [0, 8, 0], energy: 0.9, dust: 0.1 }, { t: 2.9, what: 'crack', at: [0, 9, 0], energy: 0.9, dust: 0.1 }, { t: LANDED, what: 'break', at: [0, 11, 0], energy: 1, dust: 0.45 }],
  },
};
/**
 * What of the lying tower rests on the eastern lip of the heap: charred timber, higher than anybody climbs, as long as they look at it. The steps to the field are behind it. A push
 * nobody sees held whoever went east there at 2 to 3 m/s, and he stood on the third step, up to his chest behind a panel. Nobody draws it: the tower that lies there is drawn already.
 */
const RIM = -311.35;
const rim: Piece = { id: 'rim', at: [RIM, CREST.top, 42.5], late: true, blocks: [oak([0, 0.2, 0], [0.2, 2.2, 8.5])], keys: [] };
// Once a tower docks, its wagon fills the space below the bridge. It still takes
// hits as a siege engine. Only bodies collide with this footprint.
const wagons: Piece[] = towerWays.map((path, k) => {
  const at = path.at(-1)!, from = path.at(-2)!;
  return { id: 'wagon' + k, at, yaw: Math.atan2(from[0] - at[0], from[2] - at[2]), late: true, keys: [],
    blocks: [oak([0, 2.95, 0], [2.2, 2.8, 2.5], { holds: true })] };
});
// The rolling base follows the same bends and limited turn rate as the
// visible engine. Stops pause its clock. At the wall the dock takes over.
const axles: Piece[] = towerWays.map((path, k) => {
  const at = path[0], keys: Key[] = [], length = path.slice(1).map(([x, , z], i) => Math.hypot(x - path[i][0], z - path[i][2]));
  let t = (towerLong[k] - length.reduce((n, d) => n + d, 0)) / towerSpeed;
  const yaw = Math.atan2(at[0] - path[1][0], at[2] - path[1][2]);
  let angle = yaw;
  keys.push({ t });
  length.forEach((d, i) => {
    const a = path[i], b = path[i + 1], duration = d / towerSpeed, turn = Math.atan2(a[0] - b[0], a[2] - b[2]) - angle;
    const key = (s: number, facing: number) => keys.push({ t: t + s, ease: 'linear', turn: [facing - yaw, 0, 0],
      move: a.map((x, j) => x - at[j] + (b[j] - x) * s / duration) as Vec3 });
    const swing = Math.min(duration, Math.abs(turn) / towerTurn);
    angle += Math.sign(turn) * swing * towerTurn;
    if (swing > 0 && swing < duration) key(swing, angle);
    key(duration, angle);
    t += duration;
  });
  return { ...wagons[k], id: 'axle' + k, at, yaw, keys };
});
export const course: CourseDef = {
  pieces: [walk, walkNorth, stair, rim, { id: 'light', at: RUN[0], blocks: [], keys: run }, heap, burning, ...gate, bangs, ...wagons, ...axles],
  edges: [
    ...HANDS.map((z, k): Edge => ({ id: 'hand' + k, a: [CREST.west, CREST.top, z - 0.9], b: [CREST.west, CREST.top, z + 0.9], out: [-1, 0], hand: 'breach/' + k, shut: true })),
    // The same edge once nobody reaches down any more. Whoever is shoved over it hangs there, and is up again at once.
    ...HANDS.map((z, k): Edge => ({ id: 'lip' + k, a: [CREST.west, CREST.top, z - 0.9], b: [CREST.west, CREST.top, z + 0.9], out: [-1, 0], climbs: 0.4, shut: true })),
  ],
};

// ---- The steps
/** Seconds the tower waits, groaning, until everybody has turned to it. Then it falls, seen or not: it comes down right in front of them. */
const PATIENT = 3.4;
/** Before that it groans with the picture still on the men: one sees them stop and look up, and then follows their eyes to the tower. */
const GAZE = 1.6;
/** And so long they have all had it in their picture, standing there and burning, before it goes. */
const SEEN = 1.6;
const STANDS = {
  // Beside the gate. Further south the corner of Evans stands in front of the field.
  walk: ([[-318.2, 45.6], [-318.1, 46.7], [-319.1, 46.1], [-319, 47]] as const).map(([x, z]): Vec3 => [x, WALK.at[1] + FLOOR, z]),
  yard: [43.6, 41.8, 45.4, 40.2].map((z): Vec3 => [-327.6, -5.3, z]),
  // In front of the face of the heap, as deep as a man hangs.
  foot: HANDS.map((z): Vec3 => [CREST.west - 0.5, CREST.top - 2, z]),
  crest: HANDS.map((z): Vec3 => [CREST.at[0] - 0.5, CREST.top, z]),
  // As far from it as the heap goes: from fifteen metres all of it is in the picture, from its wheels to its roof.
  away: [41.4, 41.6, 40.9, 41.2].map((z, k): Vec3 => [CREST.at[0] - 0.4 + 0.6 * k, CREST.top, z]),
};
const GAP: Vec3 = [-316.4, -4.7, 42.6], n = (c: C, key: string) => c.counters['breach/' + key] ?? 0;
export const big: Big = {
  place: 'rampart', fromHereAfter: 18, waits: 4,
  late: STANDS.walk,
  steps: [
    // Their last files cover the man with the light up to the blast.
    // You cannot stop the light. The run begins in `light`, once it has stood there for a moment.
    { id: 'light', matters: { on: 'light', at: [0, 2.6, 0], half: [3.2, 2.2, 3.2], pull: 1 }, stand: STANDS.walk, men: 'busy', actions: [cue('light/runs'), ...shuts, lines.light] },
    // From his shoulder, along the inside of the wall: the gate four metres before him, and beside him the logs that come in. Thrown, he has all of it before him.
    { id: 'goes', after: 6, when: (c) => c.piece('light') >= ARRIVES, atMost: 24 + LIT, matters: { at: [-317.7, -4.9, 42.8], half: [1.6, 2.4, 3.4], pull: 1, wider: 10, back: 1.4 }, stand: STANDS.walk, men: 'busy', actions: [cue('wall/goes'), ...wallGoes] },
    // Nothing but his own breath, and the gap with the fire behind it.
    { id: 'silence', after: 4, when: landed, atMost: 6.5, matters: { at: GAP, half: [0.6, 2, 3.2], pull: 1, wider: 0, back: 0.2 }, stand: STANDS.yard, late: STANDS.yard, men: 'busy', actions: [cue('breach/silence')] },
    { id: 'meet', after: 5.4, matters: { at: [-319.5, -5.1, 43], half: [3.4, 2.2, 4.4], pull: 0.8, wider: 4 }, late: STANDS.yard, lost: 40, men: 'busy', actions: [cue('breach/meet')] },
    // The crowd between him and the gap, and its middle is the gap: he is carried through all of it, and the view turned round to the west as soon as the middle was behind him.
    { id: 'crush', after: 4.4, matters: { at: [CREST.west, CREST.top, 43], half: [15.4, 2.6, 5], pull: 0.6, wider: 6, back: -0.6 }, stand: STANDS.yard, late: STANDS.yard, lost: 40, men: 'busy', actions: [cue('crush/comes')] },
    // From the edge with the hand to the fires behind it, and its middle ahead of him. On the edge itself the middle was at his feet, and the lens tipped over.
    { id: 'hand', after: 5, when: (c) => through(c), atMost: 14, matters: { at: [-306.5, -4.2, 42.4], half: [8.2, 1.8, 4.4], pull: 1, wider: 2 }, stand: STANDS.foot, late: STANDS.foot, lost: 60, men: 'busy', actions: [cue('breach/hand'), ...HANDS.map((_, k): Action => ({ course: 'hand' + k, open: true }))] },
    { id: 'hold', after: 2, when: up, atMost: 9, matters: { at: [-307.4, -5.4, 41.8], half: [3, 1.8, 4.4], pull: 0.5, wider: 6, back: 0.6 }, stand: STANDS.crest, late: STANDS.crest, lost: 9, actions: [cue('breach/hold'), ...HANDS.map((_, k): Action => ({ course: 'hand' + k, open: false })), ...HANDS.map((_, k): Action => ({ course: 'lip' + k, open: true }))] },
    { id: 'turns', after: 14, when: (c) => since(c, 'breach/tower') >= GAZE, atMost: 28, matters: { on: 'burning', at: [0, 9, 0], half: [2.7, 9.4, 2.8], pull: 1, wider: 14, back: 1.6 }, stand: STANDS.away, late: STANDS.away, lost: 9, men: 'busy' },
    { id: 'look', after: 4, when: (c) => since(c, 'breach/falls') >= STRIKES + 1.6, atMost: PATIENT + STRIKES + 2, matters: { at: [-291, -4.7, 37], half: [7.6, 3.4, 5.6], pull: 0.8, wider: 6, back: 1 }, stand: STANDS.away, late: STANDS.away, lost: 14, men: 'flee', actions: [cue('breach/look')], lasts: 9 },
  ],
};
const order = big.steps.map((s) => s.id);
const reached = (c: C) => (c.big === 'over' ? order.length + 1 : order.indexOf(c.big) + 1);
const past = (c: C, id: string) => reached(c) > order.indexOf(id);

// ---- Players
const crew = (c: C) => c.players.filter((p) => p.health > 0);
const flat = (x: number, z: number, x2: number, z2: number) => Math.hypot(x - x2, z - z2);
/** Everybody lies where the blow has put him, and has got up again. */
function landed(c: C) { return since(c, 'breach/blown') > 1 && crew(c).every((p) => !p.floored && !p.stunt && p.stance !== 'air'); }
/** Metres from the edge within which he is at the foot of the heap. */
const AT_FOOT = 1.6;
/** The first one is at the heap, and nobody is far behind him. */
function through(c: C) {
  // 1.3 m from the edge the marker has done its work and he stands still: with 1.1 here he waited there for nothing.
  const first = crew(c).some((p) => p.position[0] > CREST.west - AT_FOOT);
  if (first) mark(c, 'breach/first');
  // The others get a few seconds. Whoever only stands there is not waited for.
  return first && (crew(c).every((p) => p.position[0] > CREST.west - 4) || since(c, 'breach/first') > 4);
}
function up(c: C) { return crew(c).every((p) => !p.stunt && p.position[1] > CREST.top - 0.3); }
/** Whoever has come to the foot of the west face by himself, and stands under one of its lips, hangs from it. Nobody is brought there. True once he hangs. */
function lifted(c: C, p: PlayerState, reach = 0) {
  const near = HANDS.reduce((best, z, k) => (Math.abs(z - p.position[2]) < Math.abs(HANDS[best] - p.position[2]) ? k : best), 0), side = p.position[2] - HANDS[near], z = HANDS[near] + Math.max(-0.9, Math.min(0.9, side));
  if (Math.abs(p.position[0] - STANDS.foot[near][0]) > 0.45 || Math.abs(side) > 1.15) return false;
  const on = host(c).world.course!.def.edges!.findIndex((e) => e.id === (near < reach ? 'hand' : 'lip') + near), u = z - HANDS[near] + 0.9;
  // Two do not hang in each other.
  if (c.players.some((q) => q !== p && q.stunt?.on === on && ['hang', 'held', 'lift', 'pull'].includes(q.stunt.kind) && Math.abs((q.stunt.u ?? 0) - u) < 0.7)) return false;
  p.stance = 'air';
  p.stunt = { kind: 'hang', on, u, t: 0, n: 0, face: -Math.PI / 2 };
  return true;
}
// ---- The light
const ESCORT = 7;
/** In the metres of the walk: x north along it, z out into the field. */
const onWalk = (p: PlayerState) => { const x = p.position[0] - WALK.at[0], z = p.position[2] - WALK.at[2], a = Math.cos(WALK.yaw), b = Math.sin(WALK.yaw); return [x * a - z * b, p.position[1] - WALK.at[1], x * b + z * a]; };
const offWalk = (p: PlayerState) => { const [x, y, z] = onWalk(p); return y < FLOOR - 0.5 || Math.abs(x) > 4.4 || z < -2.7 || z > 0.4; };
const group = (c: C, name: string) => { const a = host(c).s.army, k = a.groups.indexOf(name), out: number[] = []; if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i); return out; };
/** Metres a second gained in a second, and lost, by a man with a shield. */
const STARTS = 7, BRAKES = 9;
const onStair = (v: { x: ArrayLike<number>; y: ArrayLike<number>; z: ArrayLike<number> }, i: number) => v.x[i] < BOTTOM - 1 && v.x[i] > -329.6 && v.z[i] > 39.5 && v.z[i] < 46.2 && v.y[i] < CREST.top + 0.3;
/** Moves one of mine by hand, never faster than a man runs, and says how he does it. `heavy`: with the inertia of a man. */
function goes(c: C, i: number, x: number, z: number, top: number, most: number, how: number, yaw: number, heavy = false) {
  if (host(c).s.army.thrown[i]) return;
  most = Math.min(heavy ? ARMOURED : 5.5, most);
  // The stair and the landing behind it are hollow. Whoever a blow had set lower than a step was taken for a man in that hollow and ran on inside the stone. Nobody goes in there: here the floor is always the uppermost.
  if (onStair(host(c).s.army.view, i)) top = Math.max(top, CREST.top + 0.3);
  const g = host(c), a = g.s.army, v = a.view;
  // A player within three metres wakes whoever is passive, and the engine has sent him a step towards that player before the mission leads him. The two steps cancelled out: he stood before the lens and ran on the spot.
  // So he goes from where he stood when this tick began. What a blow or a body does to him stays.
  const start = !a.stun[i] && a.groups[a.group[i]] === 'press' ? before(g) : undefined;
  if (start && i < start.count && start.id[i] === v.id[i]) { v.x[i] = start.x[i]; v.z[i] = start.z[i]; }
  const was = [v.x[i], v.z[i]], key = 'breach/goes/' + v.id[i]; let dx = x - v.x[i], dz = z - v.z[i], d = Math.hypot(dx, dz), k = d > most / 30 ? most / 30 / d : 1;
  // A blow has him: the engine moves him, and his own legs do not add to it. Both together made 10 m/s.
  if (heavy && a.stun[i]) { dx = dz = 0; k = 1; c.counters[key + '/x'] = c.counters[key + '/z'] = 0; }
  else if (heavy) {
    // He has weight: he gets going within a few steps, and where he wants to stop he has to brake before.
    const vx = c.counters[key + '/x'] ?? 0, vz = c.counters[key + '/z'] ?? 0, fast = Math.min(most, Math.sqrt(2 * BRAKES * d), d * 30), l = d || 1;
    let ax = (dx / l) * fast - vx, az = (dz / l) * fast - vz; const l2 = Math.hypot(ax, az), can = (fast < Math.hypot(vx, vz) ? BRAKES : STARTS) / 30;
    if (l2 > can) { ax *= can / l2; az *= can / l2; }
    dx = (vx + ax) / 30; dz = (vz + az) / 30; k = 1;
  }
  v.x[i] += dx * k; v.z[i] += dz * k;
  if (heavy) {
    let vx = (v.x[i] - was[0]) * 30, vz = (v.z[i] - was[1]) * 30; const real = Math.hypot(vx, vz);
    // Carry only the speed he can make under his own power.
    if (real > ARMOURED) { vx *= ARMOURED / real; vz *= ARMOURED / real; }
    c.counters[key + '/x'] = Math.round(vx * 64) / 64; c.counters[key + '/z'] = Math.round(vz * 64) / 64;
    const ahead = -vx * Math.sin(yaw) - vz * Math.cos(yaw) > 0.5 * real;
    if (how === anim.run && real < 2.4) how = real > 0.7 ? (ahead ? anim.walk : anim.stagger) : i % 3 ? anim.shove : anim.brace;
    else if (how === anim.walk && real < 0.35) how = i % 3 ? anim.idle : anim.brace;
    else if ((how === anim.shove || how === anim.brace || how === anim.idle || how === anim.shieldWall) && real > 1) how = !ahead ? anim.stagger : real > 2.6 ? anim.run : anim.walk;
  } else if (c.counters[key + '/x'] !== undefined) {
    // Whoever took a few light steps in between had the speed of long before when his weight came back, and it threw him into the lane of the lens.
    c.counters[key + '/x'] = Math.round((v.x[i] - was[0]) * 30 * 64) / 64; c.counters[key + '/z'] = Math.round((v.z[i] - was[1]) * 30 * 64) / 64;
  }
  const y = g.world.groundHeight(v.x[i], v.z[i], top), rise = y - v.y[i];
  v.y[i] += Math.max(-0.24, Math.min(0.12, rise));
  v.yaw[i] += Math.max(-0.2, Math.min(0.2, Math.atan2(Math.sin(yaw - v.yaw[i]), Math.cos(yaw - v.yaw[i]))));
  v.anim[i] = how; v.phase[i] = ((c.tick + i * 5) / 21) % 1;
  a.passive[i] = 1; a.vy[i] = a.vx[i] = a.vz[i] = a.wind[i] = 0;
}
/** From here on the engine has him. */
function frees(c: C, i: number) {
  const a = host(c).s.army, id = a.view.id[i];
  for (const k of ['x', 'y', 'z', 'yaw']) delete c.counters[`breach/at/${id}/${k}`];
  const step = 'breach/goes/' + id;
  for (const suffix of ['/x', '/z']) delete c.counters[step + suffix];
  const stuck = 'breach/stuck/' + id;
  for (const suffix of ['', '/x', '/z']) delete c.counters[stuck + suffix];
  a.passive[i] = 0;
}
/** So many of the host nearest to a place belong to the light from now on. Returns how many there were. */
function enlists(c: C, x: number, z: number, most: number): number {
  const a = host(c).s.army, v = a.view, all = ['mass0', 'mass1', 'mass2', 'mass3'].flatMap((name) => group(c, name)).sort((i, j) => flat(v.x[i], v.z[i], x, z) - flat(v.x[j], v.z[j], x, z) || i - j).slice(0, most);
  if (!all.length) return 0;
  if (!a.groups.includes('light')) a.groups.push('light');
  for (const i of all) { a.group[i] = a.groups.indexOf('light'); v.pose[i] = 0; a.passive[i] = 1; }
  return all.length;
}
export function lightAt(c: C): Vec3 { const course = host(c).world.course!; return toWorld(course.pose(course.piece('light'), host(c).s.time), [0, 0, 0]); }
/** Where the tower will throw him onto his back, a minute later, and so far round it nobody dead lies: he fell onto one of them, and into him. */
const BED = { x: -313.8, z: 43, r: 2 };
/** The same place, or the nearest one outside the bed. Those who stand round the light die where they stand when the wall goes, and two of them did it there. */
function kept(x: number, z: number): [number, number] {
  // The mark is between his feet. Leave room for the rest of his
  // body as well when the blast knocks him down beside the landing.
  const clear = BED.r + ELBOW;
  const dx = x - BED.x, dz = z - BED.z, d = Math.hypot(dx, dz) || 1, k = d < clear ? clear / d : 1;
  return [BED.x + dx * k, BED.z + dz * k];
}
function light(c: C) {
  if (c.big !== 'light') return;
  mark(c, 'breach/lit');
  const { counters } = c, { state } = host(c).world.course!, k = host(c).world.course!.piece('light'), [x, y, z] = lightAt(c), men = group(c, 'light'), v = host(c).s.army.view;
  // The first of them step out of the host, where it is nearest. Whoever comes later was behind the houses: nobody is suddenly there.
  const first = mark(c, 'breach/escort'), left = first ? ESCORT - enlists(c, x, z, ESCORT) : men.length < 3 ? 3 : 0;
  for (let j = 0; j < left; j++) c.act({ spawn: { unit: (['penitent', 'levy', 'manAtArms'] as const)[j % 3], at: hidden(c, n(c, 'later') + j), group: 'light', fixed: true, passive: true, contingent: 'guild' } });
  if (left > 0) counters['breach/later'] = n(c, 'later') + left;
  // Whoever has it falls, and the light lies in the grass for a second. Then the next one has it.
  const has = men.find((i) => v.id[i] === n(c, 'has')) ?? -1;
  if (has < 0 && men.length) {
    if (counters['breach/has'] !== undefined) { counters['breach/shot'] = n(c, 'shot') + 1; counters['breach/lies'] = c.tick + (n(c, 'shot') > 5 ? 0 : 34); c.act(cue('light/falls')); if (mark(c, 'said/got')) c.act(lines.got); }
    counters['breach/has'] = v.id[men.reduce((p, q) => (flat(v.x[q], v.z[q], x, z) < flat(v.x[p], v.z[p], x, z) ? q : p))];
    c.act(cue('light/bearer/' + counters['breach/has']));
  }
  if (c.piece('light') > ARRIVES - 2.4 && mark(c, 'said/blown')) c.act(lines.blown);
  // Nor does it run on by itself: until one of them is there it lies where it is. Not for ever, the wall has to go.
  const alone = !!state.starts[k] && !men.some((i) => flat(v.x[i], v.z[i], x, z) < 3.2) && n(c, 'alone') < 180;
  if (alone) counters['breach/alone'] = n(c, 'alone') + 1;
  const lies = alone || c.tick < n(c, 'lies'), stands = !state.starts[k];
  if (since(c, 'breach/lit') >= LIT && mark(c, 'breach/runs')) c.act({ piece: 'light', do: 'start' });
  if (lies && state.starts[k]) state.starts[k]++;
  men.forEach((i, j) => {
    const mine = v.id[i] === n(c, 'has'), a = j * 2.4, to = mine ? [x, z] : kept(x + 1.6 + 1.5 * Math.cos(a), z + 2.4 * Math.sin(a));
    goes(c, i, to[0], to[1], y + 1.4, 6.6, lies && mine ? anim.kneel : lies ? anim.shieldWall : stands ? (mine ? anim.brace : anim.shieldWall) : anim.run, Math.atan2(x + 317, z - 42));
  });
}

// ---- The wall goes
/** Our own kegs lay at the foot of it. Along the wall from the gate to the walk, and how far out. */
const POWDER: Vec3[] = [[-315.9, -7.1, 41.4], [-316.1, -6.9, 43], [-315.8, -7, 44.6], [-315.7, -6.8, 46.2], [-316, -6.6, 42.2]];
const later = (c: C, key: string, seconds: number) => since(c, 'breach/goes') >= seconds && mark(c, key);
/** What goes off last: the heap at the gate, and one keg under the walk, south of whoever stands on it. From there he flies into the yard; square from the wall he fell into the ditch behind it. */
const BLOWN: Vec3[] = [[-315.6, -6.4, 43.1], [-315.3, -6.7, 48.8]], THROWS = 11, SHAKES = 26;
/**
 * The wave hits everybody near: a push away from the charge, and nothing after it but his weight, the walls and the ground. Who stands on the walk has the keg under it,
 * everybody else the gate, and the further off he is the less of it he gets. Nobody is taken anywhere: outside he falls outside. The engine wants to know it 0.4 s ahead,
 * so that his own machine throws him in the same tick.
 */
function hurls(c: C) {
  for (const p of crew(c)) {
    const { d, x, z, hard } = wave(c, p);
    if (!hard || d > THROWS || p.vehicle !== null) continue;
    c.act({ throw: [x * 7 * hard, 1.5 * hard, z * 7 * hard], player: p.id, still: 0.5 });
    c.counters['breach/hurled' + p.id] = c.tick;
  }
}
/** The others, in the moment it goes off: they catch themselves. */
function shakes(c: C) {
  for (const p of crew(c)) {
    const { x, z, hard, from } = wave(c, p);
    if (hard && p.vehicle === null && c.counters['breach/hurled' + p.id] === undefined) jostle(host(c), p, { x: x * 6 * hard, z: z * 6 * hard, cause: 'blast', at: from });
  }
}
/** Which way from the charge that is nearest to what he stands on, and how much of it reaches him. */
function wave(c: C, p: PlayerState) {
  // A step down from the boards is still over the charge under the walk.
  // The gate blast would send somebody on the stair into the ditch behind the wall.
  const course = host(c).world.course!;
  const onStair = course.under(p.position, c.tick) === course.piece('stair');
  const from = BLOWN[onStair || !offWalk(p) ? 1 : 0], dx = p.position[0] - from[0], dz = p.position[2] - from[2], d = Math.hypot(dx, dz) || 1;
  return { from, d, x: dx / d, z: dz / d, hard: Math.max(0, 1 - d / SHAKES) };
}
function blows(c: C) {
  if (!past(c, 'goes')) return;
  const g = host(c), a = g.s.army, v = a.view;
  // Fire, not earth: a stick of dynamite threw grey paving over a wall of wood, and broke it into equal crumbs.
  mark(c, 'breach/goes');
  KEGS.forEach((t, k) => { if (later(c, 'breach/keg' + k, TOLD + t)) c.act({ blast: POWDER[k], radius: 1.5 + 0.12 * k, kind: 'firePot', damage: 1 }); });
  // Those who brought the light know what lies there: they turn and run, and the wave has them out in the field. They stood before the gate and dropped where they were; the heap came up under them, and they lay where the tower throws the players.
  if (since(c, 'breach/blown') < 0) for (const i of group(c, 'light')) goes(c, i, v.x[i] + 4, v.z[i] + Math.max(-1, Math.min(1, (v.z[i] - 42) * 0.5)), v.y[i] + 0.8, 5.5 - 0.1 * (i % 6), anim.flee, -Math.PI / 2);
  // Every keg shoves the logs against him, and him away from them: he catches himself with a step or two, and where the walk ends he stops.
  const goesOn = since(c, 'breach/goes') - TOLD;
  // What burns there burns him as well, but nobody goes down in the air.
  if (goesOn > 0 && goesOn < MAIN + 5) for (const p of crew(c)) p.health = Math.max(p.health, 45);
  if (goesOn > 0 && goesOn < MAIN) for (const p of crew(c)) {
    const [x, y, z] = onWalk(p), hit = KEGS.reduce((sum: number, t) => sum + (goesOn >= t && goesOn < t + 0.16 ? 1 : 0), 0);
    if (y > FLOOR - 0.5 && Math.abs(x) < 4.4 && z > -1.7 && hit) jostle(g, p, { x: -Math.sin(WALK.yaw) * 2.4, z: -Math.cos(WALK.yaw) * 2.4, cause: 'blast', at: BLOWN[1] });
  }
  // Told ahead by as much as a start: he leaves the boards in the moment everything comes over.
  if (later(c, 'breach/off', MAIN)) {
    hurls(c);
    // The wave has him first, and the boards a moment later: started together they rose against him, threw him straight up and dropped him into the ditch.
    for (const piece of ['walk', 'walkNorth']) c.act({ piece, do: 'start', in: TOLD + 0.32 });
    c.act({ piece: 'heap', do: 'start', in: TOLD + 0.1 });
    c.act({ piece: 'stair', do: 'remove', in: TOLD + 0.45 });
  }
  if (since(c, 'breach/blown') >= SMOTHERS && mark(c, 'breach/smothered')) {
    const { fires } = g.s;
    for (let k = fires.length - 1; k >= 0; k--) { const [x, y, z] = fires[k].position; if (Math.abs(x - CREST.at[0]) < 3.2 && Math.abs(z - CREST.at[2]) < 6.8 && y < CREST.top) fires.splice(k, 1); }
  }
  if (since(c, 'breach/goes') < TOLD + MAIN || !mark(c, 'breach/blown')) return;
  mark(c, 'open');
  c.act({ piece: 'wagon1', do: 'remove' });
  c.act(cue('wall/blown'));
  c.act({ blast: BLOWN[1], radius: 2.4, kind: 'firePot', damage: 1 });
  shakes(c);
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
const LANES = 7, LANE = 1.02, MIDDLE = 43;
// How far each file gets ahead of the main body before it pours through.
const BREAKS = [0, 2.2, 0.8, 4.6, 1.2, 3.1, 0.4];
const crowdSize = (c: C) => Math.min(45, 36 + 3 * (c.players.length - 1));
/** Out of reach of the powder, and in the picture of whoever looks at the light: here they wait for the wall to go. Their foremost rank, and the middle of it. */
const MUSTER = { x: -297, z: 41.8 };
/** On their way there, between the stakes in the south and the bronze stallions. */
const BEND = { x: -285, z: 32 };
/** Seconds after the blast at which the heap lies, and what burned on the ground under its timber is out: the logs one sees reach two metres further west than what one stands on. Unseen it burned on for seven seconds, and every third man of the crowd went up in flames on a heap on which nothing burned. */
const SMOTHERS = 1;
/** Seconds after the blast at which they run into its dust. */
const INTO_IT = 0.35;
/** In the order of their ranks: the first seven are the front one, from the north to the south. */
function ranked(c: C): number[] {
  const { id } = host(c).s.army.view, rank = (i: number) => c.counters['breach/rank/' + id[i]] ?? 999;
  return group(c, 'press').sort((i, j) => rank(i) - rank(j) || i - j);
}
/** Out of the host that has stood in the field all the time, whoever is nearest. They were set down behind the heap, three ranks at once and two steps from whoever stood outside the wall. */
function called(c: C, most: number) {
  const a = host(c).s.army, v = a.view, sent = n(c, 'crowd');
  const men = ['mass0', 'mass1', 'mass2', 'mass3'].flatMap((name) => group(c, name)).filter((i) => !a.boss[i] && !v.engine[i] && UNITS[v.unit[i]] !== 'longbowman')
    .sort((i, j) => flat(v.x[i], v.z[i], BEND.x, BEND.z) - flat(v.x[j], v.z[j], BEND.x, BEND.z) || i - j).slice(0, most);
  if (!a.groups.includes('press')) a.groups.push('press');
  for (let from = 0; from < men.length; from += LANES) men.slice(from, from + LANES).sort((i, j) => v.z[i] - v.z[j]).forEach((i, lane) => {
    a.group[i] = a.groups.indexOf('press'); a.herd[i] = a.coast[i] = 0; v.pose[i] = 0; a.passive[i] = 1;
    c.counters['breach/rank/' + v.id[i]] = sent + from + lane;
  });
  c.counters['breach/crowd'] = sent + men.length;
}
/** The handrail of the stair in the yard that still stands, from its foot to its head: [x, z]. The other one, 2.3 m south of it, goes down with the gate (night.ts). */
const RAILS: [number, number][][] = [[[-321.7, 41.45], [-325.2, 42.05]]];
/** Where he may go across the yard: between its walls with room for a shield, and not through a handrail. Whoever comes to one passes it on his own side. */
function across(x: number, z: number, was: number, wide = false): number {
  // Behind the gate the houses stand closer than in the gap.
  // Above the stair it is open as far as the low wall in the south, and whoever backed off along that had nobody behind him.
  // The south side opens onto the landing before the northern rail ends.
  // Keep the second shield on that side of the retreating player's back.
  const most = wide && x < -326.3 ? 3.9 : x < -317.6 ? 2.5 : 3.05;
  const south = wide && x < -324 ? 3.9 : most, off = z - MIDDLE;
  let to = MIDDLE + Math.max(-most, Math.min(south, x < -317.6 && !wide ? off * 0.8 : off));
  if (x > -326 && x < -321) for (const [[ax, az], [bx, bz]] of RAILS) { const at = az + (bz - az) * Math.max(0, Math.min(1, (x - ax) / (bx - ax))); if (Math.abs(to - at) < 0.5 || (was - at) * (to - at) < 0) to = at + (was < at ? -0.5 : 0.5); }
  return to;
}
/** The stair in the yard has one handrail left, and beside it two ways: x of its head and of its foot, and the middle of each way. */
const HEAD = -326.15, BOTTOM = -321.15, STAIR_WAYS = [40.95, 44] as const, WIDE = 1;
const wayOf = (x: number, z: number) => RAILS.reduce((n, [[ax, az], [bx, bz]]) => n + (z > az + (bz - az) * Math.max(0, Math.min(1, (x - ax) / (bx - ax))) ? 1 : 0), 0);
/** Behind somebody who stands on the stair one gets by another of its ways: up beside him, and down again in his. Where a man goes next who wants to (x, z) behind him. */
function round(mx: number, mz: number, x: number, z: number, p: Vec3): [number, number] {
  if (p[0] < HEAD - 0.2 || p[0] > BOTTOM + 1.2) return [x, z];
  if (mx < HEAD + 0.2) return x > HEAD && Math.abs(mz - z) > 0.35 ? [HEAD - 0.15, z] : [x, z];
  const his = wayOf(p[0], p[2]), own = wayOf(mx, mz);
  // The southern way is four metres wide since the rail is gone: there one gets by at his elbow.
  if (his === WIDE && (own === WIDE || mx > BOTTOM)) return [x, z];
  // Behind him already, in the same way.
  if (own === his && (mx < p[0] - 0.3 || (mx < p[0] + 0.6 && Math.abs(mz - p[2]) > 0.55))) return [x, z];
  if (mx > BOTTOM) { const ways = STAIR_WAYS.filter((_, k) => k !== his), to = ways.reduce((a, b) => (Math.abs(a - mz) < Math.abs(b - mz) ? a : b)); return Math.abs(mz - to) > 0.4 ? [BOTTOM + 0.3, to] : [HEAD - 0.4, to]; }
  return own === his ? [BOTTOM + 0.4, mz] : [HEAD - 0.4, STAIR_WAYS[own]];
}
/** Metres in which nobody can stand but himself. */
const ELBOW = 0.62;
/** Seconds from one shove that runs through all of them to the next. */
const SURGE = 1.5;
/** Metres from which a man in the crush presses on him. Whoever makes way for the lens stands 1.25 m off: with 1.2 here he walked through all of them and nobody touched him. */
const REACH = 1.6;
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
const inDitch = (p: PlayerState) => p.position[0] < CREST.west && p.position[2] > 46.3 && p.position[1] < -5.7;
/** Metres in a second: nobody in mail runs faster, not to close in behind him and not to get past him. */
const ARMOURED = 4;
/** Where men stand close behind him and beside him, in metres back from the heap and aside. The lens hangs behind him and looks through between the first two, and he does not fit through there. */
const PLACES = [[1.16, 0.6], [1.16, -0.6], [0.3, 0.86], [0.3, -0.86], [1.65, 1.2], [1.65, -1.2]] as const;
/** Metres of the gap before him, and from its middle to the middle of the men beside it. */
const AHEAD = 1.9, GAPS = 0.66;
/** At the foot of the heap nobody can step back before him any more: from so many metres before it on they come past him, this far to the side, and stay behind the lens. */
const NARROWS = 3.6, PAST = 1.12, ROUND_THEM = 1.75;
/** So many men stand on each metre of the way from him to the heap. */
const HOLDS = 4.5;
/** Seconds without a step forward after which they stand as close as they can, and by how many metres closer that is. */
const TIGHT = 8, CLOSER = 0.24;
/** Ticks from one time they shove him off their shields to the next. */
const OFF = 31;
/** Seconds into the meeting at which the first of them go round him. With 2.6 he pushed on for three seconds with nobody at his shoulders. */
const ROUND = 1.4;
/** Seconds after which the crowd goes on past whoever has not got through it. */
const MOVES_ON = 11, LEFT = 2.5, ALONE = 5;
/** How far he has got. The line they hold behind him goes with that and never back: whoever gives way comes up against them. */
const furthest = (c: C, p: PlayerState) => c.counters['breach/held' + p.id] ?? p.position[0];
/** They give a little under his back, and never let him through between them: the line is where they last stood, or right behind him. */
const lineOf = (c: C, p: PlayerState) => Math.min(furthest(c, p), p.position[0] + 0.08);
/** He pushes on, or at least does not lean back. */
const pushes = (c: C, p: PlayerState) => c.tick - (c.counters['breach/leans' + p.id] ?? -99) > 30;
/** Who stands where round whom. Whoever falls is followed by the nearest who has nobody yet, and he steps over him. Returns for each man his player and his place. */
function closes(c: C, men: readonly number[], all: readonly PlayerState[]) {
  const v = host(c).s.army.view, n = c.counters, has = new Map<number, { p: PlayerState; place: number }>();
  for (const p of all) {
    const held = 'breach/held' + p.id, since = 'breach/heldAt' + p.id;
    // As long as it is open behind him they run after him. From the moment it is closed on, the line stands.
    if (n['breach/shut' + p.id] === undefined) { n[held] = p.position[0]; n[since] = c.tick; }
    else if (p.position[0] > n[held] + 0.05) { if (p.position[0] > n[held] + 0.3 || c.tick - n[since] < 30) n[since] = c.tick; n[held] = p.position[0]; }
  }
  const free = new Set(men);
  for (const i of men) { const at = n['breach/round/' + v.id[i]], p = at === undefined ? undefined : all.find((q) => q.id === Math.floor(at / 10)); if (!p) continue;
    // Whoever has not got there in time stays where he is, if there is another one who is nearer. All six were called off at once, two of them right behind him, and those who came for them began in front of the heap.
    const late = 'breach/late/' + v.id[i], q = PLACES[at! % 10], far = (m: number) => flat(v.x[m], v.z[m], lineOf(c, p) - q[0], p.position[2] + q[1]), off = far(i); n[late] = off > 1.5 ? (n[late] ?? 0) + 1 : 0; free.delete(i);
    if (n[late] > (n['breach/shut' + p.id] === undefined ? 20 : 80)) { n[late] = 0; if (men.some((m) => n['breach/round/' + v.id[m]] === undefined && far(m) < off - 1)) { delete n['breach/round/' + v.id[i]]; continue; } }
    has.set(i, { p, place: at! % 10 }); }
  // A shield behind a retreating player can't get to the back of a
  // friend pushing on without passing through the retreat. Exchange
  // posts with the shield still coming up the stair, not positions.
  if (all.length > 1) for (const p of all) {
    if (pushes(c, p) || n['breach/shut' + p.id] !== undefined) continue;
    for (const place of [0, 1]) {
      const [back, aside] = PLACES[place], [x, , z] = p.position;
      const distance = (i: number) => flat(v.x[i], v.z[i], x - back, z + aside);
      const assigned = [...has].find(([, q]) => q.p === p && q.place === place);
      if (!assigned || distance(assigned[0]) < 1.5) continue;
      let best = -1, least = distance(assigned[0]) - 1;
      for (const [i, q] of has) {
        if (v.x[i] >= x || (q.p === p ? q.place < 2 : !pushes(c, q.p))) continue;
        const d = distance(i);
        if (d < least) { best = i; least = d; }
      }
      if (best < 0) continue;
      const [old, q] = assigned, other = has.get(best)!;
      has.set(old, other); has.set(best, q);
      n['breach/round/' + v.id[old]] = other.p.id * 10 + other.place;
      n['breach/round/' + v.id[best]] = p.id * 10 + place;
      n['breach/late/' + v.id[old]] = n['breach/late/' + v.id[best]] = 0;
    }
  }
  // Whoever is furthest back has the shortest time.
  const order = [...all].sort((p, q) => p.position[0] - q.position[0] || p.id - q.id);
  PLACES.forEach(([back, aside], place) => { for (const p of order) {
    if ([...has.values()].some((q) => q.p === p && q.place === place)) continue;
    // Round him and not through him: on the side where he is already.
    let best = -1, least = Infinity; for (const i of free) { const d = flat(v.x[i], v.z[i], lineOf(c, p) - back, p.position[2] + aside) + ((v.z[i] - p.position[2]) * aside < 0 ? 2 : 0)
      + (place !== 2 && place !== 3 && p.position[0] > HEAD && p.position[0] < BOTTOM + 1.2 && v.x[i] > p.position[0] - 0.3 && v.x[i] < BOTTOM && wayOf(v.x[i], v.z[i]) === wayOf(p.position[0], p.position[2]) && wayOf(p.position[0], p.position[2]) !== WIDE ? 6 : 0); if (d < least) [best, least] = [i, d]; }
    if (best < 0) return; free.delete(best); has.set(best, { p, place }); n['breach/round/' + v.id[best]] = p.id * 10 + place; n['breach/late/' + v.id[best]] = 0;
  } });
  for (const p of all) if ([...has].filter(([i, q]) => q.p === p && q.place < 2 && v.x[i] < p.position[0] - 0.4 && flat(v.x[i], v.z[i], p.position[0], p.position[2]) < 1.75 && Math.abs(v.z[i] - p.position[2]) < 1).length > 1) mark(c, 'breach/shut' + p.id);
  return has;
}
function press(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, all = crew(c);
  // They follow the light out of the host at a run, and stand in the field in their ranks when the wall goes.
  if (c.big === 'light' && since(c, 'breach/runs') >= 0 && mark(c, 'breach/called')) called(c, crowdSize(c));
  const blown = since(c, 'breach/blown');
  // Whoever was shot on the way is followed by the next one.
  if (blown >= 0 && mark(c, 'breach/filled')) called(c, crowdSize(c) - group(c, 'press').length);
  if (c.big === 'light' || c.big === 'goes' || (c.big === 'silence' && since(c, 'breach/silence') <= 1.2)) {
    const into = blown >= INTO_IT;
    ranked(c).forEach((i, k) => {
      const lane = (k % LANES) - 3, row = Math.floor(k / LANES), bends = v.x[i] > BEND.x + 1;
      const x = bends ? BEND.x : into ? CREST.west + 2 + row * 0.85 : MUSTER.x + row * 1.1, z = bends ? BEND.z + lane * 0.9 : (into ? MIDDLE : MUSTER.z) + lane * LANE;
      const far = flat(v.x[i], v.z[i], x, z), runs = far > 1.2;
      goes(c, i, x, z, v.x[i] < FOOT ? CREST.top + 0.5 : v.y[i] + 0.8, far > 0.25 ? ARMOURED - 0.07 * ((k * 5) % 7) : 1, runs ? anim.run : far > 0.25 ? anim.walk : (c.tick / 30 + k * 0.7) % 3 < 2 ? anim.shieldWall : anim.brace,
        runs ? Math.atan2(v.x[i] - x, v.z[i] - z) : Math.PI / 2, true);
    });
    return;
  }
  if (!['silence', 'meet', 'crush'].includes(c.big) || !all.length) return;
  const men = ranked(c), mean = all.reduce((sum, p) => sum + p.position[0], 0) / all.length, t = since(c, 'breach/meet');
  const crush = c.big === 'crush', ring = crush || (c.big === 'meet' && t > ROUND) ? closes(c, men, all) : undefined, late = since(c, 'breach/pushes') > MOVES_ON;
  // Nobody is left alone behind them: whoever has had no friend near him for some seconds is let go before the others.
  // First they have to be on him: counted from the start, whoever backed off from three who push on was free before anybody had come up to him.
  if (crush) for (const p of all) { const key = 'breach/left' + p.id, go = 'breach/letGo' + p.id, shut = counters['breach/shut' + p.id];
    counters[key] = all.length > 1 && !all.some((q) => q !== p && flat(q.position[0], q.position[2], p.position[0], p.position[2]) < 4) ? (counters[key] ?? 0) + 1 : 0;
    // Behind the low wall he has already fallen out of the press. They pass by
    // while he climbs back around its end, just as for a friend left behind.
    if (inDitch(p) || counters[key] > ALONE * 30 || (shut !== undefined && Math.min(counters[key], c.tick - shut) > LEFT * 30)) counters[go] = 1; }
  const on = (p: PlayerState) => late || !!counters['breach/letGo' + p.id];
  // The line is where they last stood before him. Whoever backs away has them after him.
  // One of four who falls far back has his own six for that: in the mean of all of them the rows stood on those who push on.
  const most = Math.max(...all.map((p) => lineOf(c, p))), held = all.filter((p) => lineOf(c, p) > most - 2.5);
  const front = c.big === 'silence' ? CREST.west + 0.4 : c.big === 'meet' ? Math.max(mean + 1.1, CREST.west - t * 5) : held.reduce((sum, p) => sum + lineOf(c, p), 0) / held.length - 0.7;
  for (const p of all) { const f = g.s.kit[g.s.players.indexOf(p)].frame; if (-f.moveX * Math.cos(p.yaw) + f.moveY * Math.sin(p.yaw) > 0.3) counters['breach/leans' + p.id] = c.tick; }
  const near = all.map(() => 0);
  // From the foremost of us to the hindmost, and whether somebody stands in the gap before one who pushes on.
  const ahead = [...all].sort((p, q) => q.position[0] - p.position[0] || p.id - q.id);
  const inGap = (x: number, z: number) => all.some((q) => pushes(c, q) && x - q.position[0] > 0.2 && x - q.position[0] < AHEAD && Math.abs(z - q.position[2]) < GAPS - 0.1);
  // Between him and the heap there is room for so many and no more. The heap cannot be climbed again from here, and all who had been pushed back stood before it in a wall: the nearest of them goes past him, one after the other.
  if (crush && !late && c.tick % 3 === 0) {
    const first = ahead.find((p) => pushes(c, p) && p.position[0] > BOTTOM - 0.5 && !p.stunt);
    if (first) {
      const before = men.filter((i) => !ring?.has(i) && counters['breach/past/' + v.id[i]] === undefined && v.x[i] > first.position[0] + 0.1 && v.x[i] < CREST.west + 0.2);
      if (before.length > HOLDS * Math.max(0, CREST.west - 0.8 - first.position[0])) counters['breach/past/' + v.id[before.reduce((i, j) => (flat(v.x[i], v.z[i], first.position[0], first.position[2]) < flat(v.x[j], v.z[j], first.position[0], first.position[2]) ? i : j))]] = first.id;
    }
  }
  men.forEach((i, k) => {
    const own = ring?.get(i);
    const p = all.reduce((a, b) => (flat(v.x[i], v.z[i], a.position[0], a.position[2]) < flat(v.x[i], v.z[i], b.position[0], b.position[2]) ? a : b));
    if (crush && on(p)) {
      // They want into the town, not him. All at once they pour past him on both sides, and the way to the heap is free.
      const side = v.z[i] < p.position[2] ? -1 : 1;
      const z = Math.abs(v.x[i] - p.position[0]) < 2.5 && Math.abs(v.z[i] - p.position[2]) < 1 ? p.position[2] + side * 1.1 : v.z[i];
      goes(c, i, v.x[i] - 4, across(v.x[i], z, v.z[i], true), v.x[i] > CREST.west - 1 ? CREST.top + 0.5 : v.y[i] + 0.7, ARMOURED - 0.1 * (k % 5), anim.run, Math.PI / 2, true);
      all.forEach((q, j) => { if (flat(v.x[i], v.z[i], q.position[0], q.position[2]) < REACH) near[j]++; });
      return;
    }
    if (own) {
      const { p, place } = own,
        // The two at his back stand further apart while he pushes on: he moves sideways as well, and at 0.6 m one of them was in the lane of the lens half of the time.
        [back, beside] = PLACES[place], aside = place !== 2 && place !== 3 && pushes(c, p) ? Math.sign(beside) * (place < 2 ? 0.95 : 1.55) : beside, tight = Math.min(1, (c.tick - c.counters['breach/heldAt' + p.id]) / 30 / TIGHT), leans = 0.07 * Math.sin(c.tick * 0.11 + k * 2.1);
      let x = lineOf(c, p) - back + CLOSER * tight * (place < 2 || place > 3 ? 1 : 0) + leans, z = p.position[2] + aside * (1 - (place > 1 ? 0.12 : 0) * tight) + leans;
      // Aim on the player's side of the rail before going round the top.
      // An unreachable shoulder made the second shield circle the stair.
      if (place < 2 && p.position[0] > HEAD && p.position[0] < BOTTOM && x > HEAD && !pushes(c, p))
        z = across(x, z, STAIR_WAYS[wayOf(p.position[0], p.position[2])], true);
      const [sx, sz] = place === 2 || place === 3 ? [x, z] : round(v.x[i], v.z[i], x, z, p.position), stair = sx !== x || sz !== z; [x, z] = [sx, sz];
      // Whoever has got into that lane goes out of it first, to the side on which he is, and comes after him from there.
      const off = v.z[i] - p.position[2], inLane = pushes(c, p) && v.x[i] < p.position[0] - 0.4 && Math.abs(off) < 0.72;
      // If the stair brought him round the other side, follow that shoulder.
      // Aiming for his old place again as soon as he clears the lane made him
      // turn back into it, over and over.
      if (!stair && pushes(c, p) && v.x[i] < p.position[0] - 0.4 && off * aside < 0) z = p.position[2] - aside;
      if (inLane) { x = Math.min(x, v.x[i]); z = p.position[2] + Math.sign(off || aside) * 1.05; }
      // From in front of him first past his shoulder.
      if (!stair && v.x[i] > p.position[0] - 0.3 && Math.abs(v.z[i] - p.position[2]) < 0.85) { x = Math.max(x, p.position[0] - 0.5); z = p.position[2] + Math.sign(aside) * (p.position[0] > HEAD && p.position[0] < BOTTOM && wayOf(p.position[0], p.position[2]) !== WIDE ? 0.68 : 0.95); }
      // Beside one of them is often before another one, and before each of them it stays open.
      // Two or three of them stood in a friend's gap on the stair for 2.5 s. Where a friend pushes on behind him he is closed in by that friend, and they come past to that one's back.
      for (const q of ahead) if (q !== p && x > q.position[0] - 0.2 && x < q.position[0] + AHEAD && Math.abs(z - q.position[2]) < GAPS) {
        const off = v.z[i] - q.position[2];
        z = q.position[2] + Math.sign(off || 1) * (pushes(c, q) ? 0.9 : GAPS); if (pushes(c, q)) x = v.x[i] > q.position[0] + 0.2 && Math.abs(off) < GAPS - 0.06 ? v.x[i] : Math.min(x, q.position[0] - 0.9);
      }
      // And on the way to his place nobody stays in a friend's gap: out of it to the nearer side first, if there is room there.
      for (const q of ahead) if (q !== p && pushes(c, q)) {
        const now = v.x[i] - q.position[0], off = v.z[i] - q.position[2]; if (now < 0.2 || now > AHEAD || Math.abs(off) > GAPS - 0.1) continue;
        const to = [Math.sign(off || 1), -Math.sign(off || 1)].find((k) => !inGap(v.x[i], q.position[2] + k * 0.9)); if (to) { x = v.x[i]; z = q.position[2] + to * 0.9; }
        break;
      }
      const there = flat(v.x[i], v.z[i], x, z) < 0.5, how = !there ? anim.run : place < 2 ? (c.tick / 30 + k * 0.4) % 2.4 < 1.5 ? anim.brace : anim.shove : (c.tick / 30 + k * 0.7) % 3 < 1.8 ? anim.shieldWall : anim.shove;
      // They face him, all of them.
      goes(c, i, x, across(v.x[i], z, v.z[i], true), v.x[i] > CREST.west ? CREST.top + 0.5 : v.y[i] + 0.7, there ? 3 : ARMOURED, how, Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]), true);
      near[all.indexOf(p)] += flat(v.x[i], v.z[i], p.position[0], p.position[2]) < REACH ? 1 : 0;
      return;
    }
    // Three rows with the heap at their backs were a wall across the whole breach. Whoever is before him there comes past him: that is where they all want to go.
    if (crush) {
      const key = 'breach/past/' + v.id[i], at = counters[key], open = (q: PlayerState) => q.position[0] > CREST.west - NARROWS && !q.stunt && pushes(c, q);
      let q = at === undefined ? undefined : all.find((o) => o.id === at);
      if (!q && v.y[i] < CREST.top - 0.9) { q = all.find((o) => open(o) && v.x[i] > o.position[0] + 0.15 && Math.abs(v.z[i] - o.position[2]) < 1); if (q) counters[key] = q.id; }
      if (q) {
        const side = v.z[i] < q.position[2] ? -1 : 1, off = Math.abs(v.z[i] - q.position[2]), by = v.x[i] < q.position[0] - 0.9;
        // Outside of those who stand at his sides and his back: between him and them they came out right before the lens.
        const taken = men.some((m) => { const o = ring?.get(m); return m !== i && o?.p === q && o.place < 4 && (v.z[m] - q.position[2]) * side > 0.3; }), wide = taken ? ROUND_THEM : by ? 1.35 : PAST, clear = taken ? ROUND_THEM - 0.35 : 0.8;
        // First aside, then on. Behind him they turn round to those who are still in front.
        const on = by && k % 3 > 0;
        const x = on ? Math.max(-331, v.x[i] - 3) : by ? Math.min(v.x[i], q.position[0] - 1.7 - 0.3 * (k % 4)) : off < clear ? v.x[i] : v.x[i] - 1.5;
        goes(c, i, x, across(v.x[i], q.position[2] + side * wide, v.z[i], true), v.y[i] + 0.7, by && !on ? 2.6 : ARMOURED - 0.4, on ? anim.run : by ? anim.shove : off < clear ? anim.stagger : anim.run, Math.PI / 2, true);
        all.forEach((o, j) => { if (flat(v.x[i], v.z[i], o.position[0], o.position[2]) < REACH) near[j]++; });
        return;
      }
    }
    const row = Math.floor(k / LANES), sway = 0.16 * Math.sin(c.tick * 0.05 + k * 1.7), calm = c.big === 'silence', does = c.big === 'crush' ? wrestles(k, c.tick / 30) : { how: 0, x: 0, z: 0, turn: 0 };
    // A shove comes from behind and runs through the rows to the front. No two rows stand behind each other like tiles.
    const surge = c.big === 'crush' ? 0.32 * Math.max(0, Math.sin(((c.tick / 30) / SURGE - row * 0.12) * 2 * Math.PI)) ** 2 : 0;
    let x = front + row * (calm ? 1.05 : 0.88) + sway + 0.3 * Math.sin(k * 5.1) + does.x - surge, z = MIDDLE + ((k % LANES) - 3 + (row % 2) * 0.5 - 0.25) * LANE + 0.3 * Math.sin(k * 3.3) + sway + does.z;
    const lead = BREAKS[k % LANES];
    if (!crush) {
      // The men behind follow through the same gaps. As the press catches
      // up the leaders keep going, without turning back to form a line.
      const early = Math.max(0, lead - (calm ? 0 : 3 * t));
      x = Math.max(Math.min(front, mean + 1.1) + row * 0.88, x - early);
    }
    for (const p of all) { const d = flat(x, z, p.position[0], p.position[2]); if (d < ELBOW + 0.12) { const u = d > 0.05 ? (ELBOW + 0.12) / d : 1; x = p.position[0] + (x - p.position[0] || 0.7) * u; z = p.position[2] + (z - p.position[2]) * u; } }
    // Behind him is the lens, and none of them between it and him. Whoever has been shoved in there gets out of it to the side first.
    if (c.big === 'crush') for (const p of all) {
      // Right behind him are those who have a place at his back. Whoever has none stood in between and pressed them into the lane: he goes outside of them.
      const behindHim = v.x[i] < p.position[0] - 0.3 && v.x[i] > p.position[0] - 2.4, wide = behindHim && ring ? ROUND_THEM : 1.2;
      const stuck = v.x[i] < p.position[0] - 0.3 && Math.abs(v.z[i] - p.position[2]) < wide, side = (stuck ? v.z[i] : z) - p.position[2];
      if (stuck) x = v.x[i];
      if (x < p.position[0] - 0.3 && Math.abs(side) < wide) z = p.position[2] + Math.sign(side || 1) * (wide + 0.05);
    }
    z = across(v.x[i], z, v.z[i]);
    // Before him there is always a gap of one man's width to push into: he sees it, and the fire at its end. Whoever stands in it leaves it to the side on which there is room.
    let parts = false;
    if (crush) for (const p of all) {
      const now = v.x[i] - p.position[0], to = x - p.position[0], off = v.z[i] - p.position[2]; if (Math.max(now, to) < 0 || Math.min(now, to) > AHEAD || (Math.abs(off) > GAPS && Math.abs(z - p.position[2]) > GAPS)) continue;
      const own = wayOf(v.x[i], v.z[i]), stands = (q: number) => q > 40.6 && q < 45.4 && (v.x[i] < HEAD || v.x[i] > BOTTOM || wayOf(v.x[i], q) === own), side = off < 0 ? -1 : 1;
      z = p.position[2] + (stands(p.position[2] + side * GAPS) ? side : -side) * (GAPS + 0.06); parts = Math.abs(off) < GAPS - 0.08;
      if (parts) x = v.x[i] + 0.25;
    }
    // Whoever is beside the lens or behind it lifts no shield: it would be all of the picture.
    const behind = all.some((p) => v.x[i] < p.position[0] + 0.2 && Math.abs(v.z[i] - p.position[2]) < 2.6), mixed = [anim.shove, anim.shieldWall, anim.brace, anim.run][k % 4];
    // A leading shield dips for two short steps over the broken timbers.
    const slips = !crush && lead > 2.5 && v.x[i] < CREST.west + 0.95 && v.x[i] > CREST.west - 0.15;
    // Those who have not come up to the heap yet run on until they have.
    const pace = calm && v.x[i] - x < 2.5 ? 1.8 + lead * 0.44 : ARMOURED;
    const how = calm && pace > 2.6 && v.x[i] - x > 0.6 ? anim.run : calm ? (v.x[i] - x > 0.12 ? anim.walk : k % 5 ? anim.idle : anim.brace) : v.x[i] - x > 1.4 ? anim.run : c.big !== 'crush' ? mixed : behind && does.how === anim.shieldWall ? anim.shove : does.how;
    const lane = c.big === 'crush' && all.some((p) => v.x[i] < p.position[0] - 0.3 && Math.abs(v.z[i] - p.position[2]) < (ring ? ROUND_THEM - 0.3 : 0.9));
    goes(c, i, x, z, x > CREST.west ? CREST.top + 0.5 : v.y[i] + 0.7, slips ? 1.5 : !crush || lane || parts ? pace : 2.6, slips || lane || parts ? anim.stagger : how, Math.PI / 2 + 0.3 * Math.sin(k * 2.9) + does.turn, !lane && !parts);
    all.forEach((p, j) => { if (flat(v.x[i], v.z[i], p.position[0], p.position[2]) < REACH) near[j]++; });
  });
  if (c.big !== 'crush') return;
  // They want over the heap to the west and he wants to the east: nobody carries him there. Between two shoves he gets on by himself, as fast as bodies let him. Each shove
  // runs through the rows to the front and costs him a step or two, and every third one more than that.
  const beat = Math.sin((c.tick / 30 / SURGE) * 2 * Math.PI), wave = Math.floor(c.tick / 30 / SURGE);
  all.forEach((p, j) => {
    if (p.stunt) return;
    if (on(p)) { delete p.crush; return; }
    p.crush = near[j] > 1 && beat > -0.1 ? 0xaaaa : near[j] ? 0x5555 : 0;
    // Behind him it is closed where somebody really stands: shield to shield, 45 degrees to each side of a man. Only to the west; the way through them stays open.
    let least = 9, by = -1, back = 9;
    for (const i of men) {
      const dx = v.x[i] - p.position[0], dz = v.z[i] - p.position[2], d = Math.hypot(dx, dz); if (dx > -0.25 || d > (c.counters['breach/shut' + p.id] === undefined ? 1.35 : 1.9) || !(a.hp[i] > 0)) continue;
      if (d < least) [least, by] = [d, i];
      if (dx < -0.6) back = Math.min(back, d);
      const o = Math.round(Math.atan2(dx, dz) / (Math.PI / 4));
      // 2 and not 3: whoever cannot move at all counts as stuck in a wall for the engine, and it helps him out of it with 3.4 m/s, right through them.
      for (const k of [o - 1, o, o + 1]) if (Math.sin((k * Math.PI) / 4) < -0.3) { const at = (k & 7) * 2; p.crush = (p.crush & ~(3 << at)) | (2 << at); }
    }
    // Whoever leans back against them is shoved off again: a shield in his back, and a step he did not want.
    const f = g.s.kit[g.s.players.indexOf(p)].frame, west = -f.moveX * Math.cos(p.yaw) + f.moveY * Math.sin(p.yaw);
    if (by >= 0 && least < 1.22 && west > 0.3 && c.tick - (c.counters['breach/off' + p.id] ?? -99) > OFF) {
      const u = (p.position[0] - v.x[by]) / least, w = (p.position[2] - v.z[by]) / least;
      const moved = jostle(g, p, { x: 2.4 * Math.max(0.8, u), z: 0.8 * w, cause: 'body', at: [v.x[by], p.position[1] + 1.2, v.z[by]] });
      if (moved) c.counters['breach/off' + p.id] = c.tick;
    }
    // With a shield at his back a shove from the front only jolts him: there is nowhere to go. Whoever leans on them himself is between them, and gets it from behind.
    // The two at his shoulders are not at his back: with them counted no shove moved him any more.
    if (by >= 0 && least < 1.3 && west > 0.3) return;
    const closed = back < 1.3;
    if (beat > 0.55 && near[j] > 1 && n(c, 'shoved' + p.id) !== wave + 1) {
      const speed = closed ? 1.3 : (wave + j) % 3 ? 1.8 : 2.8, side = 0.5 * Math.sin(c.tick * 0.31 + j * 2);
      if (jostle(g, p, { x: -speed, z: side * speed, cause: 'body', at: [p.position[0] + 0.5, p.position[1] + 1.2, p.position[2] - side * 0.4] })) c.counters['breach/shoved' + p.id] = wave + 1;
    }
    // Somebody has an arm free, and a knife in it. Whoever gets on is never killed by it.
    if (CREST.west - 0.45 - p.position[0] > 2.6 && c.tick % 40 === j * 10 && p.health > 48 && near[j] > 2) { p.health -= 4; g.events.push({ type: 'playerHurt', player: p.id, from: [p.position[0] + 0.6, p.position[1] + 1, p.position[2]], amount: 4 }); }
  });
}
/** So many seconds he may stand in it without getting on, and then they have him. */
const STANDS_STILL = 5;
/** Whoever does nothing in the crush is not carried to the heap. He is shoved about for a while, gets the knives, and goes down under them: a friend helps him up, or it begins again. */
function sinks(c: C) {
  if (c.big !== 'crush' && c.big !== 'hand') return;
  const g = host(c);
  for (const p of crew(c)) {
    const best = 'breach/best' + p.id, when = 'breach/bestAt' + p.id;
    if (p.stunt || p.position[0] > CREST.west - AT_FOOT || c.counters[best] === undefined || p.position[0] > c.counters[best] + 0.4) { c.counters[best] = p.position[0]; c.counters[when] = c.tick; continue; }
    // Whoever shoots, or tries to get away, does something. For him the press gets tighter, and then the crowd goes on.
    const f = g.s.kit[g.s.players.indexOf(p)].frame;
    if (f.moveX || f.moveY || f.buttons & Button.fire) { c.counters[when] = c.tick; continue; }
    const still = c.tick - c.counters[when], v = g.s.army.view;
    // In the ditch behind the low wall nobody is near him.
    if (still > STANDS_STILL * 30 && still % 24 === 0 && !group(c, 'press').some((i) => flat(v.x[i], v.z[i], p.position[0], p.position[2]) < 2 && Math.abs(v.y[i] - p.position[1]) < 1.2)) continue;
    if (still > STANDS_STILL * 30 && still % 24 === 0) hurt(g, p, 14, [p.position[0] + 0.7, p.position[1] + 1, p.position[2] + 0.4 * Math.sin(c.tick)]);
  }
}

/** On its steps, at a run, as far as `to`. The ways of persons do not know a heap that was not there this morning. True once he is there. */
function climbs(c: C, id: string, to: Vec3): boolean {
  const g = host(c), h = g.runtime.person(id);
  if (!h || h.grip !== undefined) return false;
  // To the steps in the north only along the top.
  const [x, y, z] = h.position, over = to[2] < 38 && z > 38.4 && flat(x, z, to[0], 38.3) > 0.2, gx = to[0], gz = over ? 38.3 : to[2], d = flat(x, z, gx, gz);
  if (d < 0.05) return !over;
  const k = Math.min(1, 0.13 / d), nx = x + (gx - x) * k, nz = z + (gz - z) * k;
  // placed: one step of 13 cm at the most, on the ground that was asked for there. He goes over the heap, and no wall stands on it.
  h.position = [nx, g.world.groundHeight(nx, nz, y + 0.9), nz];
  return false;
}
// A man just behind the player can be directly in front of the lens. Keep
// him through the turn and let him fall with the others in the fight.
function inView(c: C, i: number) {
  const { army: { view: v }, acts: { trail } } = host(c).s;
  const close = (at: Vec3) => flat(v.x[i], v.z[i], at[0], at[2]) < 18;
  return crew(c).some(p => close(p.position) || (trail?.[p.id] ?? []).some(close) ||
    (v.x[i] - p.position[0]) * -Math.sin(p.yaw) + (v.z[i] - p.position[2]) * -Math.cos(p.yaw) > -0.4);
}

// ---- The hand. They come up the far side of the heap, where nobody in the yard sees them before they are at its top.
function hand(c: C, freed: Campaign['freed']) {
  const g = host(c), course = g.world.course!;
  if (c.big === 'crush') mark(c, 'breach/pushes');
  const near = past(c, 'hand') || (c.big === 'crush' && crew(c).some((p) => p.position[0] > CREST.west - 5));
  // The two on the north landing are still visible when help arrives.
  // Hand off at their own posts and walk them up the existing north steps.
  const hands = helpers(freed);
  if (past(c, 'silence')) hands.forEach((one, k) => {
    if (one.id !== 'binder' && one.id !== 'swimmer') return;
    const id = 'breach/' + k;
    if (mark(c, 'breach/north/' + k)) {
      c.act({ person: id, kind: one.kind ?? 'neighbour', at: one.at });
      c.act({ person: id, mode: 'wait' });
    }
    if (past(c, 'hold')) return;
    const lane = one.id === 'swimmer' ? -313.9 : -312.5;
    const turn = 'breach/turn/' + k, stair = 'breach/stair/' + k;
    if (c.counters[turn] === undefined) {
      if (climbs(c, id, [lane, -7.5, 33.25])) mark(c, turn);
    } else if (c.counters[stair] === undefined) {
      if (climbs(c, id, [lane, CREST.top, 37.85])) mark(c, stair);
    } else climbs(c, id, [CREST.at[0] - 0.4, CREST.top, HANDS[k]]);
  });
  // The last rank has cleared the foot while the players still face the
  // press. Waiting until somebody reached the lip showed four people arriving at once.
  if (c.counters['breach/helpers'] === undefined && past(c, 'meet')) {
    const clear = since(c, 'breach/meet') >= 0.6 && 
      group(c, 'press').every(i => g.s.army.view.x[i] < -309.1);
    if (clear || near || since(c, 'breach/pushes') > 2.5) {
      mark(c, 'breach/helpers');
      hands.forEach(({ kind = 'neighbour' }, k) => {
        if (c.counters['breach/north/' + k] !== undefined) return;
        // Whoever of the players is out in the field would see them stand there from one moment to the next.
        const foot: Vec3 = [-308.1, -7.8, HANDS[k]], seen = !unseen(c, foot);
        if (seen) c.counters['breach/way/' + k] = 1;
        c.act({ person: 'breach/' + k, kind, at: seen ? CORNERED[0] : foot });
        c.act({ person: 'breach/' + k, mode: 'wait' });
      });
    }
  }
  hands.forEach((_, k) => {
    const key = 'breach/way/' + k, on = c.counters[key]; if (on === undefined || on > CORNERED.length) return;
    if (climbs(c, 'breach/' + k, CORNERED[on] ?? [-308.1, -7.8, HANDS[k]])) c.counters[key]++;
  });
  // A metre from the edge, so that whoever comes to its foot sees who will pull him up, and hangs there for a third of a second and not for a whole one.
  if (near && !past(c, 'hold')) hands.forEach((_, k) => {
    if (c.counters['breach/north/' + k] === undefined && !((c.counters['breach/way/' + k] ?? 99) <= CORNERED.length)) climbs(c, 'breach/' + k, [CREST.at[0] - 0.4, CREST.top, HANDS[k]]);
  });
  // Where nobody of ours reaches down he pulls himself up.
  const reach = hands.length;
  if (c.big === 'hand' && mark(c, 'breach/lips')) HANDS.forEach((_, k) => { if (k >= reach) { c.act({ course: 'hand' + k, open: false }); c.act({ course: 'lip' + k, open: true }); } });
  if (c.big === 'hand') crew(c).forEach((p) => {
    // He has got to the foot of it, and the next thing he feels is somebody at his collar.
    if (!p.stunt && p.position[1] < CREST.top - 0.4) lifted(c, p, reach);
  });
  // They have been carried over by our own people. Whoever is still down there does not get up again, and the others have a fight.
  if (past(c, 'hand')) for (const i of group(c, 'press')) {
    const a = g.s.army, v = a.view;
    // Nobody dies right on the edge: that is where the hand comes from. Who stands there at its foot is shoved out of the way first, to the side he
    // is on already. One stayed where he was, in the very man who was being pulled up, who then looked straight down at him all the way.
    const by = v.y[i] < CREST.top - 0.9 && crew(c).find((p) => flat(v.x[i], v.z[i], p.position[0], p.position[2]) < 1.25);
    if (by) { goes(c, i, Math.min(v.x[i], CREST.west - 0.5), by.position[2] + (v.z[i] < by.position[2] ? -1.4 : 1.4), v.y[i] + 0.5, 4.2, anim.stagger, Math.PI / 2, true); continue; }
    if (v.x[i] < CREST.west - 0.4 || v.y[i] < CREST.top - 0.9) {
      // Whoever nobody looks at is gone: with all of them dead there they lay in rows, each in his own round pool. Of the others one falls now, one then.
      const seen = inView(c, i);
      if (!seen) c.retire(v.id[i], true); else if ((c.tick + i * 7) % (c.big === 'hand' ? 13 : 47) === 0) wound(g, i, 999, [1, 0, 0], 'melee');
      // The others come to a stand and hold against it.
      else if (c.big === 'hand') goes(c, i, v.x[i], v.z[i], v.y[i] + 0.7, 2, i % 3 ? anim.shove : anim.brace, v.yaw[i], true);
    }
    else if (past(c, 'hold')) a.passive[i] = 0;
    else goes(c, i, v.x[i] + 0.4, v.z[i], CREST.top + 0.4, 1.6, anim.stagger, Math.PI / 2, true);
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
    if (c.counters[under] > 8) lifted(c, p);
    if (c.counters[key] < LIES * 30) return;
    c.counters[key] = 0;
    const k = g.s.kit[i];
    k.bleed = k.rescue = 0;
    delete g.s.acts.fallen[p.id];
    p.health = 60;
    // Up again where he lies. If that is at the foot of it, he is over the edge again a moment later.
    p.stance = 'crouch'; p.velocity = [0, 0, 0]; p.motion = newMotion(); delete p.stunt;
    g.events.push({ type: 'playerRevived', player: p.id, by: null });
  });
}

// ---- Holding it: two rushes out of the dark, and a breath between them
const aside = (freed: Campaign['freed']) => helpers(freed).map((f, k) => ({ id: 'breach/' + k, to: stands(f, HEAP) }));
/** Round the corner of Derrick in the north, and of Evans at the far end: out there nobody on the heap sees them until they come. */
const CORNERS: [number, number][] = [[-301, 31], [-303, 32], [-307, 24.6], [-300, 29.4], [-308.6, 25], [-298.6, 27.6], [-287, 50], [-297, 26], [-285.4, 51]];
/** Does no player see whoever stands there? */
const unseen = (c: C, [x, y, z]: Vec3) => c.players.every((p) => [0.5, 1.7].every((h) => host(c).world.covered(p.position[0], p.position[1] + 2.1, p.position[2], x, y + h, z)));
/** Where the next of them comes from: somewhere no player sees. */
function hidden(c: C, k: number): Vec3 {
  const g = host(c), at = (j: number): Vec3 => { const [x, z] = CORNERS[j % CORNERS.length], y = g.world.groundHeight(x, z, -6.5); return [x, y, z]; };
  for (let j = k; j < k + CORNERS.length; j++) if (unseen(c, at(j))) return at(j);
  return at(k);
}
/** Men in the first rush and in the second, and so many more for everybody who is not alone. */
const RUSH = [14, 22], MORE = [5, 8];
/** Seconds: the first rush at least and at most, the breath after it, and what the second one has before the tower groans. */
const FIRST = [7, 10.5], BREATH = 3.4, SECOND = 8.5;
/** Where a rush stops being a run and becomes a fight: half way up the heap. */
const FOOT = -308.9;
/** Seconds into a rush at which a pot of fire comes down before the heap, where, and how long it is in the air. Between the lanes of most of them: it is there to be run past. */
export const POTS = [{ at: 2.5, to: [-300.4, 0, 39.4] }, { at: 3.7, to: [-302.2, 0, 44] }] as const, POT_FLIES = 0.95;
/** The nearest of the host break out of it and run. They have stood there in the dark all the time: nobody has to come from nowhere. */
function rush(c: C, k: 1 | 2) {
  const a = host(c).s.army, v = a.view, few = host(c).s.acts.retries ? 0.7 : 1, many = Math.round((RUSH[k - 1] + MORE[k - 1] * (c.players.length - 1)) * few);
  const men = ['mass0', 'mass1', 'mass2', 'mass3'].flatMap((name) => group(c, name)).filter((i) => !a.boss[i] && !v.engine[i]).sort((i, j) => flat(v.x[i], v.z[i], -305, 41) - flat(v.x[j], v.z[j], -305, 41) || i - j).slice(0, many);
  if (!a.groups.includes('holders')) a.groups.push('holders');
  // Each takes the lane he is nearest to, so that nobody crosses over.
  men.sort((i, j) => v.z[i] - v.z[j]).forEach((i, n) => {
    a.group[i] = a.groups.indexOf('holders'); a.herd[i] = 0; a.passive[i] = 1; v.pose[i] = 0; a.coast[i] = 0; a.hp[i] = Math.min(a.hp[i], a.max[i]);
    c.counters['breach/runs/' + v.id[i]] = 38.7 + (5.7 * (n + 0.5)) / men.length;
  });
  // Whoever is missing comes round the corner of a house.
  for (let m = men.length; m < many; m++) c.act({ spawn: { unit: WAVE[m % WAVE.length], at: hidden(c, m), group: 'holders', fixed: true, contingent: 'household' } });
  c.act(cue('breach/rush' + k));
}
const WAVE: UnitId[] = ['manAtArms', 'levy', 'spearman', 'levy', 'knight', 'levy', 'penitent', 'spearman'];
/** Out of the dark into the light of the fires, spread out as they come, shouting. On the slope of the heap the fight has them. */
function runners(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (const i of group(c, 'holders')) {
    const key = 'breach/runs/' + v.id[i], lane = c.counters[key]; if (lane === undefined) continue;
    // Knocked off his feet he is the engine's until he stands again: for whoever is passive that never ends.
    if (a.stun[i]) { frees(c, i); continue; }
    if (v.x[i] <= FOOT || crew(c).some((p) => flat(v.x[i], v.z[i], p.position[0], p.position[2]) < 2.6)) { delete c.counters[key]; frees(c, i); continue; }
    // Join the south approach before turning west past the statue.
    // A diagonal straight at the heap runs into its northeast corner.
    const around = v.x[i] > -296 && v.z[i] < 37;
    const dx = around ? Math.max(-4, -291 - v.x[i]) : -4;
    const dz = Math.max(-4, Math.min(4, lane - v.z[i]));
    const stuck = 'breach/stuck/' + v.id[i], n = c.counters;
    // Measure the last resolved step, not the one just requested. If a
    // tree or a neighbour still blocks him, let the army find a path.
    if (n[stuck + '/x'] !== undefined && flat(n[stuck + '/x'], n[stuck + '/z'], v.x[i], v.z[i]) < 0.06) {
      if ((n[stuck] = (n[stuck] ?? 0) + 1) > 8) {
        delete n[key];
        frees(c, i);
        continue;
      }
    } else delete n[stuck];
    n[stuck + '/x'] = v.x[i]; n[stuck + '/z'] = v.z[i];
    goes(c, i, v.x[i] + dx, v.z[i] + dz, v.y[i] + 0.8, 5.6 + ((i * 7) % 10) * 0.11, anim.run, Math.atan2(-dx, -dz));
  }
}
/** He has had enough and runs back to where he came from. Whoever is behind a player already has nowhere to run to. */
function runsBack(c: C, i: number) {
  const g = host(c), a = g.s.army, v = a.view, all = crew(c), key = 'breach/runs/' + v.id[i];
  delete c.counters[key]; a.wind[i] = 0;
  if (all.some((p) => v.x[i] < p.position[0] - 0.2) || v.x[i] < CREST.at[0] - 0.6) {
    if (inBed(c, i)) overWith(c, i); else if (inView(c, i)) wound(g, i, 999, [-1, 0, 0.6 * Math.sin(i * 5)], 'melee'); else c.retire(v.id[i], true);
    return;
  }
  c.counters['breach/back/' + v.id[i]] = Math.max(38.4, Math.min(45.4, v.z[i]));
}
/** Down the heap and out of the light. Then the engine has him, and he is gone as soon as nobody sees him. */
function runBack(c: C) {
  const g = host(c), a = g.s.army, v = a.view, runs: number[] = [];
  for (const i of [...group(c, 'holders'), ...group(c, 'press')]) {
    const key = 'breach/back/' + v.id[i], lane = c.counters[key]; if (lane === undefined) continue;
    if (a.stun[i]) { frees(c, i); continue; }
    if (v.x[i] > -284) { delete c.counters[key]; frees(c, i); v.pose[i] = 7; continue; }
    const z = v.x[i] < -300 ? lane : lane - 5, dz = Math.max(-3, Math.min(3, z - v.z[i]));
    // First he turns round, a step or two back while he does it, and then he runs.
    const way = Math.atan2(-4, -dz), faces = (1 + Math.cos(way - v.yaw[i])) / 2;
    goes(c, i, v.x[i] + 4, v.z[i] + dz, v.y[i] + 0.6, (5.9 + ((i * 7) % 10) * 0.09) * Math.max(0.12, faces * faces), anim.flee, way, true);
    runs.push(i);
  }
}
/** Not all in the same moment: one looks round, and then the next. */
function breaksOff(c: C) {
  const t = since(c, 'breach/breath'), v = host(c).s.army.view;
  if (t < 0 || t > 1.4 || since(c, 'breach/rush2') >= 0) return;
  for (const i of group(c, 'holders')) if (c.counters['breach/back/' + v.id[i]] === undefined && !v.pose[i] && t >= ((v.id[i] * 37) % 100) / 90) runsBack(c, i);
}
function hold(c: C, freed: Campaign['freed']) {
  const g = host(c);
  if (c.big !== 'hold' && c.big !== 'turns') return;
  if (c.big === 'hold') {
    mark(c, 'breach/hold');
    // Whoever pulled somebody up goes to one end of the heap, out of his picture, and takes his rifle again: from there on he is a friend like the others.
    if (since(c, 'breach/hold') > 0.8) aside(freed).forEach(({ id, to }) => climbs(c, id, to));
    if (since(c, 'breach/hold') > 1.5) g.s.people = g.s.people.filter((h) => { const one = aside(freed).find((q) => q.id === h.id); return !one || flat(h.position[0], h.position[2], one.to[0], one.to[2]) > 0.1; });
    const one = since(c, 'breach/rush1'), two = since(c, 'breach/rush2'), rest = since(c, 'breach/breath');
    if (one < 0 && mark(c, 'breach/rush1')) rush(c, 1);
    // It breaks when most of them lie there, or when they have had enough of it.
    if (rest < 0 && (one > FIRST[1] || (one > FIRST[0] && group(c, 'holders').length <= 4)) && mark(c, 'breach/breath')) c.act(cue('breach/breath'));
    breaksOff(c);
    if (two < 0 && rest >= BREATH && mark(c, 'breach/rush2')) rush(c, 2);
    // Their own people have two pots of fire for each of them.
    for (const k of [1, 2]) for (const [j, { at, to }] of POTS.entries()) {
      const t = since(c, 'breach/rush' + k), key = `breach/pot${k}${j}`;
      if (t >= at - POT_FLIES && mark(c, key)) c.act(cue('heap/pot' + j));
      if (t >= at && mark(c, key + '/lands')) c.act({ blast: [to[0], g.world.groundHeight(to[0], to[2], -6.5) + 0.1, to[2]], radius: 1.5, kind: 'firePot', damage: 70 });
    }
  }
  runners(c);
  runBack(c);
}

// ---- And down
/** The rush is not beaten, it stops: the tower groans, one after the other they stand and look up at it, and then they run. */
const UP = 1.25;
function looksUp(c: C) {
  const t = since(c, 'breach/tower'); if (t < 0 || t > 2.6) return;
  const a = host(c).s.army, v = a.view, at = towerWays[0].at(-1)!;
  for (const i of [...group(c, 'holders'), ...group(c, 'press')]) {
    const from = 0.15 + ((v.id[i] * 37) % 100) / 130; if (t < from || v.pose[i]) continue;
    delete c.counters['breach/runs/' + v.id[i]];
    if (c.counters['breach/back/' + v.id[i]] !== undefined) continue;
    if (t > from + UP) { runsBack(c, i); continue; }
    // He comes to a stand, he does not freeze in the middle of a step.
    goes(c, i, v.x[i], v.z[i], v.y[i] + 0.7, 1, v.id[i] % 5 ? anim.spot : anim.point, Math.atan2(v.x[i] - at[0], v.z[i] - at[2]));
    a.panic[i] = 0;
  }
}
/** Health at which fire has nearly killed somebody. */
const FAILS = 24;
const inBed = (c: C, i: number) => { const v = host(c).s.army.view; return v.y[i] > CREST.top - 0.6 && flat(v.x[i], v.z[i], BED.x, BED.z) < BED.r; };
/** From here on nobody else leads him. */
function overWith(c: C, i: number) {
  const a = host(c).s.army; if (!a.groups.includes('over')) a.groups.push('over');
  a.group[i] = a.groups.indexOf('over');
  // The final stagger already owns this casualty. A second burn tick used to
  // kill him mid-step and leave him across the player's landing.
  a.burn[i] = 0;
  a.view.flags[i] &= ~4;
  c.counters['breach/over/' + a.view.id[i]] = c.tick;
}
/** Whoever has got behind him by then and stands where he will lie does not die there: he is shoved over the edge, and stays down at its foot. */
function shovedOver(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  // The fire catches those coming over the heap. Keep the landing clear as they go down.
  if (c.big === 'silence' || c.big === 'meet' || c.big === 'crush') for (const i of group(c, 'press')) if (inBed(c, i) && a.burn[i] && a.hp[i] <= FAILS && v.x[i] > CREST.west) overWith(c, i);
  for (const i of group(c, 'over')) {
    if ((v.x[i] < CREST.west - 0.5 && !a.burn[i]) || c.tick - c.counters['breach/over/' + v.id[i]] > 40) wound(g, i, 999, [-1, 0, 0], 'melee');
    else goes(c, i, CREST.west - 1.1, v.z[i], v.y[i] + 0.5, 4.2, anim.stagger, -Math.PI / 2, true);
  }
}
/** One of the four blocks of the host turns and runs. */
function breaks(c: C, k: number) { c.act({ herd: 'mass' + k, way: null }); c.act({ group: 'mass' + k, pose: 'flee' }); }
/** Metres from the lying tower within which the air it pushes before it and the jolt of the heap take his feet away, and as far as he reels. */
const RECOVERED = 60, FELLS = 3.6, REELS = 11;
/** Metres he gets with so many metres a second along the ground, 0.45 s of them in the air and then on wood and cloth, and the other way round. */
const flies = (v: number) => 0.45 * v + (v * v) / 12, leaves = (far: number) => 6 * (Math.sqrt(0.2025 + far / 3) - 0.45);
/** As far south as it may throw somebody on the heap. Further on the lens behind him is in the wall of Evans. */
const FREE_TO = 43.4;
/** It strikes. Whoever stands near it goes down, the nearer the harder, which the engine wants to know 0.4 s `ahead`; the others catch themselves within a few steps. */
function strikes(c: C, ahead: boolean) {
  const g = host(c), course = g.world.course!, k = course.piece('burning'), blow = blowsOf(course, k).at(-1), a = g.s.army, v = a.view;
  if (!blow) return;
  for (const p of crew(c)) {
    const { d, push } = feels(blow, p.position, blow.hit), at: Vec3 = [p.position[0] - push[0] * d, p.position[1] + 0.6, p.position[2] - push[1] * d];
    if (d > REELS) continue;
    // Away from its side, to the west, and the way all of it goes, to the south. He looks at its foot, in the north: thrown that way he went down on his hands, towards it. Now it takes him from the front and he falls on his back.
    const hard = 1 - d / REELS, x = -0.93, z = 0.37;
    // Right beside it he is flung clear of it: where it lies nobody would see him any more. Behind him is the edge: what does not go that way goes along the heap. It was cut off
    // there, and whoever stood a metre from the edge fell over where he was, 0.3 m, with fourteen tons coming down beside him.
    const key = 'breach/felled' + p.id, room = Math.max(0.3, p.position[0] - CREST.west - 0.9),
      // On its eastern side he has the steps of the heap before him, and the jolt comes up through them. He is in the air for longer then, and needs less speed for the same way.
      slope = Math.min(1.6, Math.max(0, CREST.top - p.position[1]) * 4), far = flies(5.6 * hard), west = Math.min(far * -x, room), south = Math.min(Math.sqrt(far * far - west * west), Math.max(0.05, FREE_TO - (p.id % 4) * 0.3 - p.position[2])),
      way = Math.hypot(west, south), quick = leaves(way) / way / (1 + 0.5 * slope);
    if (ahead && d < FELLS && mayFall(g, p)) { c.counters[key] = c.tick; c.act({ throw: [-west * quick, 0.9 + 1.3 * hard + slope, south * quick], player: p.id }); }
    if (!ahead && c.counters[key] === undefined) jostle(g, p, { x: x * 4.5 * hard, z: z * 4.5 * hard, cause: 'blast', at });
  }
  if (ahead) return;
  // Those who are running away from it here are led by nobody any more: the ground throws them, and the engine knows how.
  for (let i = 0; i < v.count; i++) {
    const key = 'breach/back/' + v.id[i]; if (!(a.hp[i] > 0) || c.counters[key] === undefined || flat(v.x[i], v.z[i], blow.at[0], blow.at[2]) > blow.radius + 12) continue;
    delete c.counters[key]; frees(c, i); a.panic[i] = Math.max(a.panic[i], 120);
  }
}
function turns(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  // Nobody goes under it: those who stand beside him hold on to him.
  if (c.big === 'turns') for (const p of crew(c)) p.health = Math.max(p.health, RECOVERED);
  if (c.big === 'turns' && since(c, 'breach/tower') > GAZE + 0.4) {
    const at = towerWays[0].at(-1)!, all = crew(c), sees = (p: PlayerState, least = 0.8) => { const x = at[0] - p.position[0], z = at[2] - p.position[2]; return (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / Math.hypot(x, z) > least; };
    // Everybody has it in his picture for half a second, or it has waited long enough.
    c.counters['breach/faced'] = all.length && all.every((p) => sees(p)) ? n(c, 'faced') + 1 : 0;
    if ((n(c, 'faced') > SEEN * 30 || since(c, 'breach/tower') >= GAZE + PATIENT) && mark(c, 'breach/falls')) {
      c.act({ piece: 'burning', do: 'then' });
      c.act(cue('breach/turns'));
      // The first ranks are told, because the host stands `still` and does not run by itself. Those further back see it come down first.
      for (const k of [0, 1]) breaks(c, k);
    }
    if (since(c, 'breach/falls') > 2.4 && mark(c, 'breach/last')) for (const k of [2, 3]) breaks(c, k);
    // Whoever stands under it runs at the first sound, and all the others when it goes. Nobody is left standing there to be shot at.
    const under = since(c, 'breach/falls') < 0;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && !a.boss[i] && !(since(c, 'breach/tower') < 2.4 && ['holders', 'press'].includes(a.groups[a.group[i]])) && (!under || flat(v.x[i], v.z[i], -309, 40) < 20)) { a.passive[i] = 0; a.panic[i] = Math.max(a.panic[i], 90); }
  }
  looksUp(c);
  if ((past(c, 'turns') || (c.big === 'hold' && since(c, 'breach/rush2') >= SECOND)) && mark(c, 'breach/tower')) {
    c.act(cue('breach/groans'));
    // Nobody is left behind him, or he turns his back to it to shoot. The town has seen to them.
    for (const i of [...group(c, 'press'), ...group(c, 'holders')]) if (v.x[i] < CREST.at[0] - 0.6) { if (inBed(c, i)) overWith(c, i); else if (inView(c, i)) wound(g, i, 999, [-1, 0, 0.6 * Math.sin(i * 5)], 'melee'); else c.retire(v.id[i], true); }
  }
  if (since(c, 'breach/falls') >= LANDED - 0.01 && mark(c, 'breach/warns')) strikes(c, true);
  if (since(c, 'breach/falls') >= STRIKES - 0.01 && mark(c, 'breach/strikes')) strikes(c, false);
  if (since(c, 'breach/falls') >= STRIKES && mark(c, 'breach/landed')) {
    c.act({ piece: 'burning', do: 'remove' });
    c.act(cue('tower0/falls'));
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && Math.abs(v.x[i] - towerWays[0].at(-1)![0] - Math.tan(TWIST) * (v.z[i] - 28)) < 3.6 && v.z[i] > 28 && v.z[i] < 47) wound(g, i, 999, [0, 0, 3], 'crush');
  }
  // It is getting light. Nobody has had the time to look.
  if (past(c, 'hold')) hour(c, 6.35, 0.006);
  // From the blow on it is the tower itself that is in the way, as soon as nobody stands where it lies.
  if (c.big === 'look' && since(c, 'breach/strikes') >= 0 && crew(c).every((p) => p.position[0] < RIM - 0.55) && mark(c, 'breach/rim')) c.act({ piece: 'rim', do: 'start' });
  if (c.big !== 'look' && since(c, 'breach/rim') >= 0 && mark(c, 'breach/rimGone')) c.act({ piece: 'rim', do: 'remove' });
  if (c.big === 'look') for (const p of crew(c)) p.health = Math.max(p.health, RECOVERED);
  if (past(c, 'look') && mark(c, 'breach/breaks')) {
    c.act({ group: 'holders', pose: 'flee' });
    c.act({ group: 'press', pose: 'flee' });
    c.act({ group: 'assault', pose: 'flee' });
    for (let k = 0; k < 4; k++) breaks(c, k);
  }
  if (c.big === 'over' && mark(c, 'breach/over')) { c.act(cue('breach/over')); c.act(lines.go); }
}

/** While everybody has eyes for the gap the host comes nearer, at a walk, as far as the edge of the light. */
function gathersRound(c: C) {
  if (!past(c, 'silence') || past(c, 'turns') || !mark(c, 'breach/mass')) return;
  // By way of a first point: counted, they stand in each other half as often as when they are sent straight there (3 pairs at a time against 6 to 8).
  for (let k = 0; k < 4; k++) c.act({ herd: 'mass' + k, press: true, pace: 1.5, width: 16, way: [[-270, -9.9, 26], [-289 + k * 2.6, -9.2, 33]] });
}

/** Every tick of the act. */
export function breach(c: C, freed: Campaign['freed']) {
  const objective = host(c).s.objective;
  if (objective?.id === 'breach' && c.big) objective.goal = c.big === 'crush' ? 'Push through the gap'
    : c.big === 'hand' ? 'Reach the ledge' : c.big === 'hold' ? 'Hold the ridge' : undefined;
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
    // Retiring the crew leaves the engine wreck in the world. The burning piece
    // replaces the whole tower, so remove its old hull just as for the second one.
    const v = host(c).s.army.view;
    for (const i of slots(c, 'tower0')) {
      c.retire(v.id[i], true);
      v.engine[i] = 0;
      v.y[i] = -60;
    }
    mark(c, 'tower0/down');
    c.act({ piece: 'wagon0', do: 'remove' });
    c.act({ piece: 'burning', do: 'start' });
  }
  palisadeGoes(c);
  light(c);
  blows(c);
  press(c);
  sinks(c);
  hand(c, freed);
  collar(c);
  gathersRound(c);
  hold(c, freed);
  turns(c);
  shovedOver(c);
}
/** For whoever starts behind it: the wall lies there, and nobody has seen it go. */
export function ruins(c: C) {
  if (since(c, 'breach/blown') >= 0 || !mark(c, 'breach/ruins')) return;
  mark(c, 'open'); mark(c, 'breach/over');
  for (const id of ['walk', 'walkNorth', 'heap', ...PARTS]) if (!(c.piece(id) > 0)) c.act({ piece: id, do: 'start' });
  for (const id of ['leafS', 'leafN']) c.act({ piece: id, do: 'then' });
  c.act({ piece: 'stair', do: 'remove' });
  c.act(cue('breach/over'));
}
/** Where it is to be looked for. */
export function atBreach(c: C): Vec3 {
  if (!c.big) return areas.rampart.center;
  // He cannot reach the torch beyond the palisade. The gaze follows the runner.
  if (c.big === 'light') return areas.rampart.center;
  if (!past(c, 'hand')) return past(c, 'crush') ? STANDS.foot[1] : GAP;
  // While he is being pulled up it is the hand itself. Beyond the heap, the way there on foot is round it, and he turned his back on whoever had him.
  if (c.big === 'hand') return [CREST.west + 0.4, CREST.top, HANDS[0]];
  // The end of the heap from which one sees all of it, and where it does not come down.
  if (c.big === 'turns') return STANDS.away[0];
  // Out to where they run, from the look back on: with the goal at his own feet he turned round and round on it, and saw a third of what lies there. With the crest itself as the goal whoever stood on it already went looking for it behind the heap.
  return past(c, 'look') ? areas.field1.center : [-309, -7.4, 42];
}
