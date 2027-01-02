import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { gesture, gestures } from '../../../src/sim/gesture.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since, user } from '../06-home-court/host.ts';
import { MEN } from './bed.ts';
import { GONE } from './course.ts';
import { ANGLER, across, inBed, LIP, onPool } from './places.ts';
import { posts } from './posts.ts';
import { CHAIR, spots } from './lakeside.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { lines } from './lines.ts';

/**
 * Ten small situations, see docs/LIFE.md and NOTES.md, "Life". None is needed, none waits for anybody.
 *
 * A scene is a few men and a clock. Each man has a list of legs: go there, do that for so long, tell the stage. The place
 * of a man follows from the clock alone, so a scene can stop when somebody comes, and go on. What they do about a stranger
 * is another list of legs, or the engine takes them and they are soldiers. All memory is in the counters: `life/<scene>` is
 * the clock in ticks. The stage knows them by their number: they are spawned right after the men in the bed.
 */
type C = MissionContext;
type P = readonly [x: number, z: number];
type Anim = (typeof ANIMS)[number];
export interface Leg {
  /** Walks there. Without it he stays where he is. */
  to?: P;
  /** Metres per second. */
  pace?: number;
  /** Seconds he stays. */
  s?: number;
  anim?: Anim;
  face?: P;
  /** Told to the stage when it begins. */
  cue?: string;
  /** So deep in the mud. */
  low?: number;
  /** How deep he sinks in half way there, and out of it again. */
  sinks?: number;
  /** Stays in the last picture of a movement that ends, such as lying where he fell. */
  holds?: true;
}
interface Way { men: Leg[][]; /** Begins again at this leg. Without it the last leg goes on for ever. */ from?: number }
/** What comes of it: another list of legs, or `fight`. Nothing: they go on with what they were doing. */
type Out = string | undefined;
export interface Scene {
  id: string;
  units: UnitId[];
  at: P[];
  contingent: 'guild' | 'pilgrims' | 'redBoar';
  ways: Record<string, Way>;
  /** So close they notice somebody who stands in front of them. They are busy, and it is dark. */
  sees: number;
  /** So long they only look. */
  stare: number;
  /** What a man with full hands does meanwhile. */
  hands?: Anim;
  near?: Out;
  /** A shot, or a blow. */
  loud?: Out;
  /** The drum has stopped. */
  alarm?: Out;
}
const code = (a: Anim) => ANIMS.indexOf(a);
const flatOf = (p: Vec3): P => [p[0], p[2]];

// ---- Where. The stage takes its marks from here
/** Both shores of the pool where two men cross it, and what they bring over, in this order. */
export const NORTH: P = [398, 197], SOUTH: P = [401.6, 219.8];
export const LOADS = 4;
/** The table with the small dam, and the crate with the spare wedges. */
export const TABLE: P = [500.6, 84.2], CRATE: P = [503.2, 82.6];
/** Wet grass beside the terrace of the river centre, and the hook at the shed where one jacket is left. */
export const YARD: P = [486.4, 194], HOOK: P = [485.2, 211];
/** In the second bend, where the mud is deepest. */
export const MUD = 128;
const mud = (off: number, on = 0): P => flatOf(inBed(MUD + on, off));
/** Where they have put down what a soldier has to wear. */
export const HEAP: P = [398, 104];
/** Small boats with a candle, where the river left them. The timber bridge keeps the rain off those in the middle. */
export const BOATS: P[] = Array.from({ length: 9 }, (_, k) => flatOf(inBed(177.5 + 2.1 * k, 1.5 * Math.sin(k * 2.1))));
export const DRY = [3, 4, 5];
/** Four spades in the grass below the courts. */
export const GRAVES: P = [397, 171.5];
/** Texas has one river in which this grass grows, and it is this one. */
export const RICE = { edge: [441.6, 172.4] as P, tub: [463.4, 178.4] as P, bank: [447.2, 213.6] as P };
export const PLANTS = 6;
export { ANGLER };

const beside = (k: number): P => { const [x, z] = BOATS[k]; return [x + 0.55, z + 0.75]; };
const go = (to: P, pace = 1.2, anim: Anim = 'walk', cue?: string): Leg => ({ to, pace, anim, cue });
const stay = (s: number, anim: Anim, face?: P, cue?: string): Leg => ({ s, anim, face, cue });
/** One thing brought over, and the way back for the next. Each time the water is a little higher, he goes deeper into the mud below it, and is a little slower. */
const trip = (k: number): Leg[] => [
  stay(3, 'operate', [NORTH[0] - 1, NORTH[1] - 0.5]), { ...go(SOUTH, 0.95 - 0.06 * k, 'carry', 'life/ford/up' + k), sinks: 0.25 + 0.14 * k }, stay(3, 'operate', [SOUTH[0] + 1.5, SOUTH[1] + 0.4], 'life/ford/over' + k),
  ...(k < LOADS - 1 ? [stay(2, 'idle', NORTH), { ...go(NORTH, 1.25), sinks: 0.25 + 0.14 * k }] : []),
];
/** Seconds he sees to his friend's leg before he goes for their things. He does it again until somebody could see him go, but not for ever. */
const TENDS = 24, PATIENCE = 150;
const friend: P = [SOUTH[0] + 1.7, SOUTH[1] + 0.7], up: P = [404.6, 226.6];

/** The three with the life jackets. Whoever wears one lies down in the wet grass and swims. */
const turn = (k: number): Leg[] => {
  const me = VESTS[k], lawn: P = [YARD[0] - 3.6, YARD[1] + 0.4 * k - 1];
  return [stay(5, 'idle', VESTS[(k + 1) % 3], 'life/vest/' + k), go(lawn, 1.3), stay(1.2, 'knockdown'), { s: 5, anim: 'knockdown', holds: true }, stay(1.2, 'getUp'), stay(1.6, 'cheer', YARD), go(me, 1.3)];
};
export const VESTS: P[] = [YARD, [YARD[0] + 1.3, YARD[1] + 0.9], [YARD[0] - 0.9, YARD[1] + 2]];
const long = (legs: Leg[], from: P) => { let at = from, t = 0; for (const l of legs) { if (l.to) { t += Math.hypot(l.to[0] - at[0], l.to[1] - at[1]) / (l.pace ?? 1.2); at = l.to; } else t += l.s ?? 1; } return t; };
/** What the others do meanwhile: one does up the straps, both watch, and it is the best thing that has happened all week. */
const watches = (k: number, wearer: number): Leg[] => {
  const all = long(turn(wearer), VESTS[wearer]), lawn: P = [YARD[0] - 4, YARD[1]];
  return [stay(5, (wearer + 1) % 3 === k ? 'operate' : 'idle', VESTS[wearer]), stay(4.5, 'idle', lawn), stay(5, k > wearer ? 'cheer' : 'idle', lawn), stay(all - 14.5, 'idle', lawn)];
};

const heave = (down: boolean): Leg[][] => [
  [{ s: 5, anim: 'brace', face: mud(3), low: 0.72 }, { s: 3.4, anim: 'flinch', face: mud(3), low: 0.76 }, { s: 6, anim: 'operate', face: mud(3), low: 0.74 }],
  [stay(5, 'brace', mud(0)), ...(down ? [stay(1.2, 'knockdown'), stay(1.2, 'getUp'), stay(1, 'idle', mud(0))] : [stay(3.4, 'operate', mud(0))]), stay(6, 'idle', mud(0))],
  [stay(5, 'brace', mud(0)), stay(3.4, down ? 'cheer' : 'idle', mud(2.6)), stay(6, down ? 'idle' : 'point', mud(0))],
];
const pull = [heave(true), heave(false)];

export const scenes: Scene[] = [
  {
    id: 'ford', units: ['manAtArms', 'levy'], at: [[SOUTH[0] + 0.4, SOUTH[1] + 1.2], friend], contingent: 'pilgrims', sees: 11, stare: 2.6, hands: 'carry', loud: 'fight', alarm: 'out',
    ways: {
      '': { men: [[stay(11, 'operate', friend), stay(5, 'spot', NORTH), stay(8, 'kneel', friend), go(NORTH, 1.15), ...[0, 1, 2, 3].flatMap(trip), go([SOUTH[0] + 0.4, SOUTH[1] + 1.2]), stay(1e6, 'kneel', friend)], [...Array.from({ length: 30 }, () => [stay(9, 'kneel', NORTH), stay(3, 'point', NORTH), stay(20, 'kneel', NORTH)]).flat()]] },
      // Somebody has his shield. He looks for it, longer than makes sense.
      lost: { men: [[go(NORTH, 1.2), stay(3, 'spot', [NORTH[0] - 5, NORTH[1]]), go([NORTH[0] - 3, NORTH[1] + 1.6]), stay(3, 'operate'), stay(3, 'spot', SOUTH), go([SOUTH[0] + 0.4, SOUTH[1] + 1.2], 0.9), stay(600, 'cower', friend)], [stay(600, 'kneel', NORTH)]] },
      out: { men: [[go([SOUTH[0] + 0.7, SOUTH[1] + 0.9], 1.9, 'run'), stay(1.5, 'operate', friend), go([up[0] - 0.8, up[1]], 1), stay(600, 'spot', [430, 190])], [stay(6, 'kneel', NORTH), go(up, 1), stay(600, 'kneel', [430, 190])]] },
    },
  },
  {
    id: 'vests', units: ['looter', 'levy', 'looter'], at: VESTS, contingent: 'redBoar', sees: 10, stare: 3, near: 'fight', loud: 'fight', alarm: 'look',
    ways: {
      '': { from: 0, men: [0, 1, 2].map((k) => [0, 1, 2].flatMap((w) => (w === k ? turn(k) : watches(k, w)))) },
      look: { men: [0, 1, 2].map((k): Leg[] => [stay(1 + 0.7 * k, 'spot', [470, 150]), go([470 + k, 196 + k], 2.4, 'run'), go([455 + k, 202 + k], 2.4, 'run'), go([449.8 + 0.9 * k, 205.6 + 1.2 * k], 2.4, 'run'), stay(600, 'spot', [434, 190])]) },
    },
  },
  {
    id: 'stuck', units: ['levy', 'levy', 'manAtArms'], at: [mud(0), mud(2.7), mud(4)], contingent: 'guild', sees: 9, stare: 1.8, hands: 'brace', loud: 'down', alarm: 'free',
    ways: {
      '': { from: 0, men: [0, 1, 2].map((k) => pull.flatMap((h) => h[k])) },
      // They let go of the rope. He has nowhere to go.
      down: { men: [[{ s: 9, anim: 'cower', low: 0.8 }], [stay(9, 'cower')], [stay(9, 'cower')]] },
      // Out he comes, without the boot.
      free: { men: [
        [{ s: 0.4, anim: 'brace', low: 0.3 }, stay(1.2, 'knockdown'), stay(1.3, 'getUp'), stay(3, 'idle', mud(2)), go(mud(-1, 14), 1.3), go(mud(0.5, 32), 1.3), stay(600, 'kneel', mud(-3, 32))],
        [stay(1.2, 'knockdown'), stay(1.3, 'getUp'), stay(3.6, 'cheer', mud(0)), go(mud(0.6, 14), 1.3), go(mud(1.8, 33.4), 1.3), stay(600, 'idle', mud(0, 32))],
        [stay(2.4, 'idle', mud(0)), stay(3.4, 'idle', mud(2)), go(mud(1.8, 14), 1.3), go(mud(-0.9, 34.6), 1.3), stay(600, 'idle', mud(0, 32))],
      ] },
    },
  },
  {
    id: 'table', units: ['engineer', 'levy', 'levy'], at: [[TABLE[0], TABLE[1] + 1.15], [TABLE[0] - 1.35, TABLE[1] - 0.1], [TABLE[0] + 1.35, TABLE[1] - 0.2]], contingent: 'guild', sees: 12, stare: 1.8, near: 'fight', loud: 'fight', alarm: 'fight',
    ways: {
      '': { from: 0, men: [
        [stay(7, 'operate', TABLE, 'life/table/pour'), stay(2, 'point', TABLE), stay(3, 'operate', TABLE, 'life/table/left'), stay(2, 'point', TABLE), stay(3, 'operate', TABLE, 'life/table/right'), stay(2, 'idle', TABLE), stay(3, 'point', TABLE), stay(2, 'idle', TABLE), stay(2.5, 'cheer', TABLE), stay(11.5, 'operate', TABLE, 'life/table/again')],
        [stay(9, 'idle', TABLE), stay(3, 'spot', TABLE), stay(10, 'idle', TABLE), stay(1.2, 'stagger', TABLE), stay(4, 'idle', TABLE), stay(10.8, 'kneel', TABLE)],
        [stay(22, 'idle', TABLE), stay(1.2, 'operate', TABLE, 'life/table/middle'), stay(1.2, 'stagger', TABLE), stay(3.6, 'idle', TABLE), stay(10, 'kneel', TABLE)],
      ] },
    },
  },
  {
    id: 'leavers', units: ['levy', 'levy'], at: [[418.4, 88.6], [420, 87.6]], contingent: 'pilgrims', sees: 15, stare: 2.6, hands: 'cower', near: 'away', loud: 'away', alarm: 'away',
    ways: {
      // One wants to go. The other one cannot decide.
      '': { from: 0, men: [
        [stay(3, 'spot', [436, 74]), go([408, 96], 1.5), stay(1.5, 'cower', [436, 74]), go(HEAP, 1.5), stay(5, 'operate', [HEAP[0] - 1, HEAP[1]]), go([409, 95.4], 1.6), stay(3, 'point', [420, 88]), stay(8, 'idle', [420, 88]), stay(2.5, 'point', HEAP), go([418.4, 88.6], 1.1), stay(6, 'kneel', [420, 87.6])],
        [stay(23, 'cower', [436, 74]), go([411.4, 94.2], 1), stay(3.5, 'idle', [409, 95.4]), stay(3, 'spot', [436, 74]), go([420, 87.6], 1.2), stay(9, 'cower', [436, 74])],
      ] },
      // Now it is decided.
      away: { men: [[go([406, 97.4], 3.4, 'run'), go([398, 101], 3.4, 'run'), go([386, 99], 3.4, 'run'), go([376, 93], 3.4, 'run'), stay(600, 'cower', [436, 74])], [stay(0.8, 'flinch'), go([407, 98.8], 3.2, 'run'), go([399, 102.4], 3.2, 'run'), go([387, 100.6], 3.2, 'run'), go([377.4, 94.6], 3.2, 'run'), stay(600, 'cower', [436, 74])]] },
    },
  },
  {
    id: 'boats', units: ['priest'], at: [beside(0)], contingent: 'pilgrims', sees: 7, stare: 4, hands: 'pray', loud: 'prays', alarm: 'looks',
    ways: {
      '': { from: 0, men: [[...BOATS.flatMap((b, k): Leg[] => [go(beside(k), 0.9), stay(2.4, 'kneel', b), stay(0.4, 'operate', b, 'life/lit/' + k)]), stay(5, 'pray', BOATS[8]), go(beside(4), 1.1), go(beside(0), 1.1)]] },
      prays: { men: [[stay(12, 'pray')]] },
      looks: { men: [[stay(6, 'spot', flatOf(inBed(160, 0)))]] },
    },
  },
  ...posts,
];
/** Ways that are over after a while, and then it goes on as before. */
const passing: Record<string, number> = { down: 9, prays: 12, looks: 6, glance: 5 };

// ---- Who they are
export const first = (id: string) => { let n = MEN; for (const s of scenes) { if (s.id === id) return n; n += s.units.length; } throw new Error('No such scene: ' + id); };
const high = (id: string) => (id === 'vests' ? -37 : id === 'table' ? -39.8 : id === 'leavers' ? -39.5 : id === 'watch' ? -40 : id === 'gang' ? -41 : -42.5);
/** Right after the column, so that everybody knows them by their number. Each wakes for himself. */
export const people: Action[] = [
  ...scenes.flatMap((s) => s.units.map((unit, k): Action => ({ spawn: { unit, at: [s.at[k][0], high(s.id), s.at[k][1]], pose: 'guard', wakes: 'hurt', fixed: true, group: 'life/' + s.id, contingent: s.contingent } }))),
  { person: 'gardener', kind: 'student', at: [RICE.edge[0], -41, RICE.edge[1]] },
  { person: 'angler', kind: 'neighbour', at: [ANGLER.seat[0], -40.36, ANGLER.seat[1]] },
  // One of the two has made up his mind about this at least.
  { reward: 'crossbow', at: [HEAP[0] - 1.1, -39.33, HEAP[1] + 0.3] },
];
const at = ([x, z]: P, y: number): Vec3 => [x, y, z];
const told = (signal: string): Action => ({ signal });
export const things = [
  { id: 'life/shield', says: 'Take his shield', at: at([NORTH[0] - 1, NORTH[1] - 0.4], -42.8), via: 'use' as const, radius: 2, actions: [] },
  { id: 'life/rope', says: 'Pull the rope', at: at(mud(3.4), -42.9), via: 'use' as const, radius: 2.4, work: 6, actions: [{ reward: 'ammo' as const, at: at(mud(4.6), -42.6) }] },
  { id: 'life/wedges', says: 'Burn the wedges', at: at(CRATE, -39.6), via: 'use' as const, radius: 2, work: 3, actions: [] },
  { id: 'life/candles', says: 'Straighten the candles', at: at(GRAVES, -39.5), via: 'use' as const, radius: 2.4, work: 3, actions: [] },
  { id: 'life/boat', says: 'Shelter the candle', at: at(BOATS[0], -43.6), via: 'use' as const, radius: 1.8, work: 1.5, repeat: true, actions: [] },
  { id: 'life/vest', says: 'Take the life jacket', at: at(HOOK, -37.2), via: 'use' as const, radius: 2, actions: [] },
  { id: 'life/bucket', says: 'Carry a bucket', at: at([RICE.edge[0] + 1.2, RICE.edge[1] + 1.2], -40.8), via: 'use' as const, radius: 1.8, actions: [] },
  { id: 'life/cup', says: 'Drink from the cup', at: at([ANGLER.seat[0] + 0.9, ANGLER.seat[1] + 0.7], -39.8), via: 'use' as const, radius: 1.8, actions: [{ give: 'heal' as const, by: 'life/cup', at: at([ANGLER.seat[0] + 1.6, ANGLER.seat[1] + 1], -39.8) }] },
];

// ---- Where a man is at a moment of his course
interface Stand { x: number; z: number; yaw?: number; anim: Anim; low: number; pace: number; /** 0 to 1 through this leg. */ share: number; leg: number; moves: boolean; holds: boolean }
const face = (x: number, z: number, [tx, tz]: P) => Math.atan2(x - tx, z - tz);
export const period = (w: Way, k: number, from: P) => long(w.men[k], from);
export function stand(w: Way, k: number, start: P, seconds: number): Stand {
  const legs = w.men[k];
  let t = seconds;
  if (w.from !== undefined) t %= long(legs, start);
  let [x, z] = start;
  for (let n = 0; ; n++) {
    const l = legs[n], [tx, tz] = l.to ?? [x, z], d = Math.hypot(tx - x, tz - z), pace = l.pace ?? 1.2, s = l.to ? d / pace : (l.s ?? 1);
    if (t < s || n === legs.length - 1) {
      const u = Math.min(1, s ? t / s : 1);
      return { x: x + (tx - x) * u, z: z + (tz - z) * u, yaw: l.to ? face(x, z, l.to) : l.face && face(x, z, l.face), anim: l.anim ?? 'idle', low: l.low ?? (l.sinks ? l.sinks * Math.sin(Math.PI * u) : 0), pace, share: u, leg: n, moves: !!l.to && u < 1, holds: !!l.holds };
    }
    t -= s; x = tx; z = tz;
  }
}

// ---- What they notice
const alive = (g: Game, i: number) => g.s.army.hp[i] > 0;
const key = (s: Scene, what = '') => 'life/' + s.id + (what && '/' + what);
export const wayOf = (s: Scene, m: Record<string, number>) => Object.keys(s.ways)[m[key(s, 'way')] ?? 0];
/** Soldiers now, or never asked. */
export const over = (c: C, id: string) => c.counters['life/' + id + '/over'] !== undefined;
export const facing = code;
export function change(c: C, s: Scene, way: string) {
  const m = c.counters, g = host(c), v = g.s.army.view;
  m[key(s, 'way')] = Object.keys(s.ways).indexOf(way);
  m[key(s)] = 0;
  // A new course begins where each of them is.
  s.units.forEach((_, k) => { m[key(s, 'x' + k)] = v.x[first(s.id) + k]; m[key(s, 'z' + k)] = v.z[first(s.id) + k]; });
  if (way) c.act(told('life/' + s.id + '/' + way));
}
const start = (s: Scene, k: number, m: Record<string, number>): P => (m[key(s, 'way')] ? [m[key(s, 'x' + k)], m[key(s, 'z' + k)]] : s.at[k]);
/** How far off the nearest player is whom he can see. Behind him only at arm's length. */
function noticed(g: Game, i: number, reach: number): { d: number; at: P } | null {
  const v = g.s.army.view;
  let best: { d: number; at: P } | null = null;
  for (const p of g.s.players) {
    // Whoever carries a timber belongs here.
    if (p.health <= 0 || g.s.counters['plank/' + p.id] !== undefined) continue;
    const dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], d = Math.hypot(dx, dz);
    if (d > reach * (p.stance === 'crouch' ? 0.55 : 1) || (best && d > best.d) || Math.abs(p.position[1] - v.y[i]) > 5) continue;
    if (d > 2.2 && -dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i]) < d * 0.1) continue;
    if (g.world.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + 1.2, p.position[2])) continue;
    best = { d, at: [p.position[0], p.position[2]] };
  }
  return best;
}
/** A shot or a blast so near that it is meant for them, or might be. Asked every tick, because a shot is over after one. */
const loud = (c: C, x: number, z: number) => host(c).events.some((e) => (e.type === 'shot' && Math.hypot(e.origin[0] - x, e.origin[2] - z) < 32) || (e.type === 'explosion' && Math.hypot(e.position[0] - x, e.position[2] - z) < 45));
const FOREVER = 4e9;
/** Keeps a man out of the engine's hands. A wound is news for the scene, not yet for the engine. */
function own(g: Game, i: number) {
  // The engine would have them go and look at whatever they half see, in the pose of somebody who walks. Here they do that themselves.
  for (let n = g.s.lures.length - 1; n >= 0; n--) if (g.s.lures[n].slot === i) g.s.lures.splice(n, 1);
  const a = g.s.army, hurt = a.hp[i] < a.max[i] - 0.01;
  if (a.view.pose[i] !== 8 || hurt) {
    if (a.view.pose[i] !== 8) pose(g, i, 'patrol');
    a.max[i] = a.hp[i];
    const q = g.s.acts.squads.find((o) => o.first === i);
    if (q) { q.life = a.hp[i]; q.awake = false; q.calm = true; }
  }
  a.passive[i] = a.calm[i] = 1;
  a.steady[i] = FOREVER;
  return hurt;
}
function wakes(g: Game, i: number) { g.s.army.steady[i] = 0; pose(g, i, 'join'); }
const turnTo = (v: { yaw: Float32Array | number[] }, i: number, yaw: number, by = 0.16) => { const d = Math.atan2(Math.sin(yaw - v.yaw[i]), Math.cos(yaw - v.yaw[i])); v.yaw[i] += Math.abs(d) < 0.02 ? d : d * by; };

function play(c: C, s: Scene) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, n0 = first(s.id), men = s.units.map((_, k) => n0 + k).filter((i) => alive(g, i));
  if (!men.length) return;
  const over = key(s, 'over'), stare = key(s, 'stare');
  if (m[over] !== undefined) {
    // They are soldiers now. One after another, because the last one still has his arms in something.
    let left = 0;
    for (const i of men) if (v.pose[i] === 8 && a.steady[i] === FOREVER) { if (c.tick - m[over] > (i - n0) * 27) wakes(g, i); else left++; }
    // After a restart all of them are at their posts again, and so is the scene.
    if (!left && c.tick - m[over] > 120 && men.every((i) => v.pose[i] === 3)) for (const k of Object.keys(m)) if (k === key(s) || k.startsWith(key(s) + '/')) delete m[k];
    return;
  }
  let hurt = false;
  for (const i of men) hurt = own(g, i) || hurt;
  const way = wayOf(s, m), usual = way === '' || passing[way] !== undefined;
  const meet = (out: Out) => { if (out === 'fight') { m[over] = c.tick; c.act(told('life/' + s.id + '/over')); } else if (out !== undefined && out !== way) change(c, s, out); };
  if (since(c, 'dam/alarm') > 1 && s.alarm !== undefined && m[key(s, 'alarm')] === undefined) { m[key(s, 'alarm')] = c.tick; delete m[stare]; if (way !== 'free' && way !== 'away') { meet(s.alarm); return; } }
  if (usual && (hurt || men.some((i) => loud(c, v.x[i], v.z[i])))) { delete m[stare]; meet(s.loud); if (m[over] !== undefined) return; }
  // Somebody stands there. They look, and only then does it become something.
  if (usual && way === '' && m[stare] === undefined && c.tick % 5 === 0 && c.tick > (m[key(s, 'used')] ?? 0)) {
    const i = men[(c.tick / 5) % men.length];
    if (noticed(g, i, s.sees)) { m[stare] = c.tick; c.act(told('life/' + s.id + '/stare')); }
  }
  let still = m[stare] !== undefined;
  if (still && c.tick - m[stare] > s.stare * 30) {
    delete m[stare];
    still = false;
    // They have seen that nothing comes of it.
    m[key(s, 'used')] = c.tick + 900;
    if (s.near !== undefined) { meet(s.near); return; }
  }
  const now = wayOf(s, m), w = s.ways[now], before = m[key(s)] ?? 0;
  if (!still) m[key(s)] = before + 1;
  if (passing[now] !== undefined && before > passing[now] * 30) { change(c, s, ''); m[key(s)] = m[key(s, 'was')] ?? 0; delete m[key(s, 'way')]; return; }
  if (now === '') m[key(s, 'was')] = before;
  for (const i of men) {
    const k = i - n0, t = before / 30, to = stand(w, k, start(s, k, m), t);
    // What the stage has to know, once each time.
    if (!still) { const next = stand(w, k, start(s, k, m), t + 1 / 30), cue = w.men[k][next.leg].cue; if (cue && (next.leg !== to.leg || before === 0)) c.act(told(cue)); }
    const see = still ? noticed(g, i, 40) : null;
    const dx = to.x - v.x[i], dz = to.z - v.z[i], d = Math.hypot(dx, dz), step = Math.min(d, Math.max(to.pace, 1.4) * (d > 0.5 ? 1.5 : 1.05) / 30);
    const deep = m[key(s, 'low' + k)] ?? to.low, low = deep + Math.max(-0.05, Math.min(0.05, to.low - deep));
    m[key(s, 'low' + k)] = low;
    if (still) {
      if (see) turnTo(v, i, face(v.x[i], v.z[i], see.at));
      const age = (c.tick - m[stare]) / 30, hands = to.anim === 'carry' ? 'carry' : s.hands && s.hands !== 'carry' ? s.hands : 'idle';
      v.anim[i] = code(age < 0.5 + 0.12 * k ? (to.anim === 'carry' ? 'carry' : 'flinch') : hands);
      v.phase[i] = (v.phase[i] + (to.anim === 'carry' ? 0 : 0.02)) % 1;
      continue;
    }
    const walks = d > 0.3 || to.moves;
    if (d > 0.004) {
      v.x[i] += (dx / d) * step;
      v.z[i] += (dz / d) * step;
      turnTo(v, i, Math.atan2(-dx, -dz));
    } else if (to.yaw !== undefined) turnTo(v, i, to.yaw);
    if (c.tick <= 1 || c.tick % 3 === 0 || walks || low !== to.low) v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + low + 0.7) - low;
    v.anim[i] = code(walks ? (to.moves ? to.anim : 'walk') : to.anim);
    v.phase[i] = !walks && ['knockdown', 'getUp', 'stagger', 'flinch'].includes(to.anim) ? (to.holds ? 0.99 : Math.min(0.99, to.share)) : (v.phase[i] + (walks ? (to.pace > 2 ? 0.043 : 0.03 * to.pace) : 0.02)) % 1;
  }
}

// ---- The two from town. They have no weapons and no part in this, and nobody has told them to stop
interface Course { legs: Leg[]; start: P }
const garden: Way = { from: 0, men: [[stay(9, 'idle'), go([447, 178.6], 1.15), go(RICE.tub, 1.15), stay(7, 'idle'), go([447, 178.6], 1.4), go(RICE.edge, 1.4)]] };
const saved: Way = { men: [[go([452, 186], 3.2), go([453, 200], 3.2), go(RICE.bank, 3.2), stay(600, 'idle')]] };
const packs: Way = { men: [[stay(5, 'idle'), go([486, 21], 1.7), go([512, 26], 1.7), go([546, 29], 1.7), stay(600, 'idle')]] };
function town(c: C) {
  const g = host(c), m = c.counters, first = since(c, 'dam/alarm') >= 0;
  const move = (id: string, w: Way, start: P, clock: string) => {
    const h = c.person(id);
    if (!h) return;
    const t = (m[clock] = (m[clock] ?? 0) + 1) / 30, to = stand(w, 0, start, t), dx = to.x - h.position[0], dz = to.z - h.position[2], d = Math.hypot(dx, dz), step = Math.min(d, (Math.max(to.pace, 1.2) * 1.2) / 30);
    if (d < 0.004) return;
    const x = h.position[0] + (dx / d) * step, z = h.position[2] + (dz / d) * step;
    h.position = [x, g.world.groundHeight(x, z, h.position[1] + 0.7), z];
  };
  // She puts one more in the tub each time, and stands like a post when somebody is loud.
  const her = c.person('gardener');
  if (her) {
    // While nobody sees her she looks at the river once more, and climbs a lamp post with her tub instead. There she is found, lakeside.ts.
    const post = spots.find((s) => s.id === 'rice')!.at, alone = (x: number, z: number) => g.s.players.every((p) => Math.hypot(p.position[0] - x, p.position[2] - z) > 62);
    // placed: both ends were over 62 m from every player when she climbed. She stays on the post until the lake reaches her.
    if (m['life/rice/up'] !== undefined) { if (m['lake/at'] === undefined) her.position = [...post]; }
    else if (since(c, 'dam/breaks') >= 0 && since(c, 'wave/over') < 0 && alone(her.position[0], her.position[2]) && alone(post[0], post[2])) { mark(c, 'life/rice/up'); c.act(told('life/rice/up')); c.act({ piece: 'perch/rice', do: 'start' }); }
    else if (first) { if (mark(c, 'life/rice/start')) { m['life/rice/x'] = her.position[0]; m['life/rice/z'] = her.position[2]; } move('gardener', saved, [m['life/rice/x'], m['life/rice/z']], 'life/rice/saved'); }
    else {
      if (loud(c, her.position[0], her.position[2])) { if (c.tick > (m['life/rice/duck'] ?? 0)) c.act(told('life/rice/duck')); m['life/rice/duck'] = c.tick + 180; }
      if (c.tick >= (m['life/rice/duck'] ?? 0)) {
        const was = stand(garden, 0, RICE.edge, (m['life/rice'] ?? 0) / 30).leg;
        move('gardener', garden, RICE.edge, 'life/rice');
        if (was !== 3 && stand(garden, 0, RICE.edge, m['life/rice'] / 30).leg === 3) plant(c, 1);
      }
    }
  }
  const him = c.person('angler');
  if (him) {
    // He goes round the wood with his chair while nobody is near enough to see him leave or arrive.
    const unseen = () => g.s.players.every((p) => Math.hypot(p.position[0] - him.position[0], p.position[2] - him.position[2]) > 62 && Math.hypot(p.position[0] - ANGLER.pool[0], p.position[2] - ANGLER.pool[1]) > 62);
    if (m['life/angler/pool'] !== undefined || since(c, 'wave/over') >= 0 || (since(c, 'dam/breaks') >= 0 && unseen())) {
      // He sets the chair on the door before the water lifts it.
      const course = g.world.course;
      if (course && mark(c, 'life/angler/pool')) him.position = toWorld(course.pose(course.piece('door')), CHAIR);
    }
    else if (first) move('angler', packs, ANGLER.seat, 'life/angler/packs');
    else if (c.tick > (m['life/angler/hush'] ?? 0) && loud(c, him.position[0], him.position[2])) {
      m['life/angler/hush'] = c.tick + 300;
      c.act(told('life/angler/hush'));
    }
  }
}
function plant(c: C, n: number) {
  for (let k = 0; k < n; k++) { const have = (c.counters['life/rice/n'] = (c.counters['life/rice/n'] ?? 0) + 1); if (have <= PLANTS) c.act(told('life/rice/' + have)); }
}

// ---- What a player does about it
const did = (c: C, id: string) => host(c).events.some((e) => e.type === 'mission' && e.phase === id);
/** Nobody carries on with something others began: hands off for three seconds, and it has to be begun again. */
function begun(c: C) {
  const m = c.counters;
  for (const p of things) {
    if (!('work' in p)) continue;
    const now = m['work/' + p.id];
    if (!now) continue;
    if (now !== m['life/last/' + p.id]) { m['life/last/' + p.id] = now; m['life/idle/' + p.id] = c.tick; }
    else if (c.tick - (m['life/idle/' + p.id] ?? 0) > 90) delete m['work/' + p.id];
  }
}
/** Health that somebody with a life jacket keeps in the river. The others keep 35. */
export const floats = (c: C, player: number) => (c.counters['life/vest/on' + player] !== undefined ? 60 : 35);
function deeds(c: C) {
  const g = host(c), m = c.counters, a = g.s.army;
  const by = (id: string) => scenes.find((s) => s.id === id)!, calm = (id: string) => m['life/' + id + '/over'] === undefined;
  // The shield that was still on the other side.
  const shield = c.prop('life/shield');
  if (shield?.active && did(c, 'life/ford/up1')) c.act({ setProp: 'life/shield', active: false });
  if (did(c, 'life/shield')) m['life/ford/lost'] = 1;
  if (m['life/ford/lost'] === 1 && calm('ford') && wayOf(by('ford'), m) === '' && did(c, 'life/ford/over0')) { m['life/ford/lost'] = 2; change(c, by('ford'), 'lost'); }
  // Somebody took hold of the rope as well. It does not matter who.
  if (did(c, 'life/rope')) { const s = by('stuck'); if (calm('stuck') && wayOf(s, m) !== 'free') { delete m['life/stuck/stare']; change(c, s, 'free'); } }
  if (c.prop('life/rope')?.active && wayOf(by('stuck'), m) === 'free') c.act({ setProp: 'life/rope', active: false });
  if (c.used('life/rope') && c.tick % 30 === 0 && since(c, 'life/thanks') < 0 && c.near(at(mud(1), -43.6), 12) && mark(c, 'life/thanks')) c.act(lines.stuck);
  // Without spare wedges they can put one back once, not twice.
  if (did(c, 'life/wedges')) m['dam/again'] = Math.max(1, m['dam/again'] ?? 0);
  // Whoever lights their candles can walk past the men who dug there. Not if he shoots at them.
  if (did(c, 'life/candles')) {
    const group = a.groups.indexOf('courts');
    for (const q of g.s.acts.squads) if (!q.awake && a.group[q.first] === group) { q.calm = q.wary = true; q.going = undefined; for (let i = q.first; i < q.first + q.count; i++) a.calm[i] = 1; }
  }
  if (did(c, 'life/vest')) { const p = user(c, 'life/vest') ?? g.s.players.filter((q) => q.health > 0).sort((p, q) => Math.hypot(p.position[0] - HOOK[0], p.position[2] - HOOK[1]) - Math.hypot(q.position[0] - HOOK[0], q.position[2] - HOOK[1]))[0]; if (p) { m['life/vest/on' + p.id] = c.tick; c.act(told(`life/vest/on/${p.id}`)); } }
  if (did(c, 'life/bucket')) plant(c, 2);
  boats(c);
  // Half of it was sawn through last night. Whoever sees the saw needs little more than half the time.
  if (c.work('wedge0') > 0 && c.work('wedge0') < 0.5 && mark(c, 'life/saw')) m['work/wedge0'] += SAWN * SAWS * 30;
  begun(c);
}
export const SAWN = 0.4, SAWS = 8;
/** The one that whoever stands there would light next. One foot in the wrong place, and there is one less. */
function boats(c: C) {
  const g = host(c), m = c.counters, prop = c.prop('life/boat');
  if (!prop || since(c, 'dam/breaks') >= 0) { if (prop?.active) c.act({ setProp: 'life/boat', active: false }); return; }
  const kept = (k: number) => m['life/keep/' + k] !== undefined, crushed = (k: number) => m['life/crushed/' + k] !== undefined;
  if (did(c, 'life/boat')) { const k = m['life/boats/next']; if (k !== undefined && !kept(k) && !crushed(k)) { m['life/keep/' + k] = c.tick; c.act(told('life/keep/' + k)); } }
  if (c.tick % 6) return;
  let best = -1, near = 9;
  for (const p of c.players) {
    if (p.health <= 0 || Math.abs(p.position[1] + 44) > 1.4) continue;
    for (let k = 0; k < BOATS.length; k++) {
      if (kept(k) || crushed(k)) continue;
      const d = Math.hypot(p.position[0] - BOATS[k][0], p.position[2] - BOATS[k][1]);
      if (d < 0.38 && Math.hypot(p.velocity[0], p.velocity[2]) > 1.5) { m['life/crushed/' + k] = c.tick; c.act(told('life/crushed/' + k)); continue; }
      if (d < near) { near = d; best = k; }
    }
  }
  if (best < 0 || best === m['life/boats/next']) return;
  m['life/boats/next'] = best;
  delete m['work/life/boat'];
  prop.position = [BOATS[best][0], g.world.groundHeight(...BOATS[best], -43) + 0.2, BOATS[best][1]];
}

// South of even the tail of the bus as it swings across the river.
export const eddy = (seconds: number): Vec3 => [413 + 2.8 * Math.cos(0.14 * seconds), 0, 214.8 + 1.2 * Math.sin(0.14 * seconds)];

/** The one with the jacket was right. He goes round and round in the pool, sitting up, and cannot do anything about it. */
function afloat(c: C) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view;
  if (since(c, 'dam/breaks') < 0) return;
  if (m['life/float'] === undefined) {
    const s = scenes.find((o) => o.id === 'vests')!;
    if (m['life/vests/over'] !== undefined || wayOf(s, m) !== 'look') return;
    const k = [0, 1, 2].find((k) => m['life/vest/worn'] === k) ?? 0, i = first('vests') + k;
    if (!alive(g, i)) { m['life/float'] = -1; return; }
    if ((m['wave/s'] ?? 0) < 176) return;
    m['life/float'] = i;
    m['life/float/t'] = c.tick;
    c.act(told('life/afloat'));
  }
  const i = m['life/float'];
  if (i < 0 || !alive(g, i)) return;
  own(g, i);
  // The surge takes him over the lip upstream of the ramp, then through
  // the broken middle. The eddy lies on the far side of the bus lane.
  const t = (c.tick - m['life/float/t']) / 30;
  const { u, v: down } = onPool([v.x[i], 0, v.z[i]]);
  const to = down < -3 && u > 2 ? across(-2, 0, -5)
    : down < 0 && c.piece('middle') < GONE.middle ? across(-1.3 + Math.sin(t), 0, -5 + Math.cos(t))
    : down < 7 ? across(-1, 0, 8)
    : eddy(t);
  const dx = to[0] - v.x[i], dz = to[2] - v.z[i], d = Math.hypot(dx, dz), step = Math.min(d, t < 6 ? 0.16 : 0.05);
  if (d > 0.001) { v.x[i] += (dx / d) * step; v.z[i] += (dz / d) * step; }
  // On his back, his arms out. Now and then he remembers that there are people on the bank, and sits up to call them.
  const call = (c.tick / 30) % 14, rises = Math.max(0, Math.min(1, call / 0.6, (2.6 - call) / 0.6));
  const level = g.world.ground?.waterLevel(v.x[i], v.z[i]) ?? NaN;
  const crest = down < -3 && u > 10 && u < 15.5;
  const floor = crest ? Math.max(v.y[i] - 0.12, Math.min(LIP, v.y[i] + 0.09)) : g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.3);
  const y = Number.isFinite(level) ? Math.max(floor, level - 1.1 + 0.36 * rises + 0.05 * Math.sin(c.tick * 0.09)) : floor;
  // water.ts takes everybody down by 0.12 afterwards, to where one swims without a jacket. This has to be the stronger one.
  v.y[i] += Math.max(-0.12, Math.min(0.3, y - v.y[i]));
  v.yaw[i] += 0.011;
  gesture(g, i, call < 2.4 ? null : 'float', { yaw: v.yaw[i] });
  v.anim[i] = code(call < 2.4 ? 'cheer' : 'idle');
  v.phase[i] = (v.phase[i] + 0.02) % 1;
}

export function life(c: C) {
  const m = c.counters, g = host(c);
  gestures(g);
  // They have been at it for a while already.
  if (mark(c, 'life/begin')) for (const s of scenes) m[key(s)] = 30 * 7;
  const wave = since(c, 'dam/breaks') >= 0;
  if (!m['life/ford/way'] && m['life/ford'] >= TENDS * 30 - 1 && m['life/ford/goes'] === undefined) {
    if (c.tick > PATIENCE * 30 || c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - NORTH[0], p.position[2] - NORTH[1]) < 90)) m['life/ford/goes'] = c.tick;
    else m['life/ford'] = 0;
  }
  for (const s of scenes) {
    // From here on the river decides, except for those who were told to get out of it.
    if (wave && s.id !== 'ford' && !(s.id === 'vests' && m['life/float'] === undefined)) continue;
    if (wave && s.id === 'ford' && wayOf(s, m) !== 'out') continue;
    play(c, s);
  }
  if (since(c, 'dam/breaks') < 0) for (const s of scenes) if (s.id === 'leavers' && wayOf(s, m) === 'away' && (m[key(s)] ?? 0) > 30 * 12) for (let k = 0; k < 2; k++) {
    // Nobody will ever know where they went.
    const i = first('leavers') + k, v = g.s.army.view;
    if (alive(g, i) && c.players.every((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) > 24)) c.retire(v.id[i]);
  }
  // After them, because it asks what they have just done. What players did in this tick has been told before all of it.
  for (let k = 0; k < 3; k++) if (did(c, 'life/vest/' + k)) m['life/vest/worn'] = k;
  deeds(c);
  afloat(c);
  town(c);
  if (c.near(at(YARD, -37.8), 14) && since(c, 'life/vest/on') < 0 && c.looks(at(YARD, -37.8), 16) && m['life/vests/over'] === undefined && c.tick % 10 === 0 && stand(scenes[1].ways[''], 0, VESTS[0], (m['life/vests'] ?? 0) / 30).holds && mark(c, 'life/vest/on')) c.act(lines.vest);
}
