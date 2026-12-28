import type { Block, Cue, Key, Piece } from '../../../src/shared/course.ts';
import type { Action } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The wall in front of his eyes. The real logs and leaves of the city's own gate, one piece for every bay: five kegs go off along its foot one
// after the other, each bay is pushed in by its own amount, cracks, sags for a breath, and then everything comes over at once.

/** The building quad-grounds as the game counts it. A test asks the city whether that is still so. */
export const GROUNDS = 5393;
/** The way the wall looks: local x runs north along it, local z out into the field. */
const YAW = 1.7, IN: [number, number] = [-Math.sin(YAW), -Math.cos(YAW)], NORTH: [number, number] = [Math.cos(YAW), -Math.sin(YAW)];
/** So far in, so far up and so far to the north, in metres of the world. */
const shove = (into: number, up: number, north = 0): Vec3 => [IN[0] * into + NORTH[0] * north, up, IN[1] * into + NORTH[1] * north];
const taken = (at: Vec3, half: Vec3 = [0.4, 0.6, 0.4]): Piece['from'] => ({ building: GROUNDS, boxes: [{ at, half }] });
/** Seconds after the pieces have begun, at which each keg goes off, and at which all that is left of it goes over. */
export const KEGS = [0, 0.21, 0.38, 0.55, 0.68] as const, MAIN = 1.3;
/** Seconds from the step to the first movement of a piece: a start is told ahead. */
export const TOLD = 0.4;

interface Bay { /** Metres it is pushed in before it goes. */ bulge: number; /** Seconds after MAIN. */ late: number; takes: number; /** How it lies in the end. */ in: number; up: number; north: number; lean: number; yaw: number; roll: number }
function bay(id: string, centre: Vec3, b: Bay): Piece {
  const foot: Vec3 = [centre[0], -7.3, centre[2]], at = (t: number, k: number, ease: Key['ease'], sag = 0): Key => ({ t, move: shove(b.bulge * k, -sag), turn: [b.yaw * 0.1 * k, -0.2 * b.bulge * k + sag * 0.2, b.roll * 0.12 * k], ease });
  const down = MAIN + b.late + b.takes, lies: Vec3 = [b.yaw, b.lean, b.roll];
  return {
    id, at: foot, yaw: YAW, from: taken(centre), blocks: [],
    keys: [
      // Every blow drives it in, and it springs back a little.
      { t: KEGS[0] + 0.02, move: [0, 0, 0] }, at(KEGS[0] + 0.1, 0.16, 'stop'), at(KEGS[1], 0.11, 'smooth'), at(KEGS[1] + 0.08, 0.36, 'stop'), at(KEGS[2], 0.29, 'smooth'), at(KEGS[2] + 0.08, 0.6, 'stop'), at(KEGS[3], 0.53, 'smooth'),
      at(KEGS[3] + 0.08, 0.85, 'stop'), at(KEGS[4], 0.78, 'smooth'), at(KEGS[4] + 0.12, 1, 'stop'), at(MAIN - 0.12 + b.late * 0.5, 0.93, 'smooth', 0.14), at(MAIN + b.late, 1, 'fall', 0.16),
      { t: down, move: shove(b.in, b.up - 0.05, b.north), turn: lies, ease: 'fall' }, { t: down + 0.13, move: shove(b.in + 0.05, b.up + 0.09, b.north), turn: [b.yaw, b.lean + 0.05, b.roll], ease: 'stop' }, { t: down + 0.32, move: shove(b.in + 0.06, b.up, b.north), turn: lies, ease: 'fall' },
    ],
  };
}
/** One leaf: stands open, is pushed shut, and later flies. Everything is measured from its middle. */
function leaf(id: string, middle: Vec3, yaw: number, /** Which way its top goes when it leans in. */ side: 1 | -1, shut: { move: Vec3; turn: number }, flies: Key[]): Piece {
  const part = (k: number): Pick<Key, 'move' | 'turn'> => ({ move: shut.move.map((v) => v * k) as Vec3, turn: [shut.turn * k, 0, 0] });
  const blown = (t: number, into: number, up: number, tip: number, ease: Key['ease']): Key => ({ t, move: shove(into, up).map((v, i) => v + shut.move[i]) as Vec3, turn: [shut.turn, side * tip, 0], ease });
  return {
    id, at: middle, yaw, from: taken(middle), blocks: [],
    keys: [{ t: 0.5, move: [0, 0, 0] }, { t: 1.5, ...part(0.55), ease: 'fall' }, { t: 2, ...part(1), ease: 'slam' }],
    then: { keys: [{ t: 0.02, ...part(1) }, blown(0.1, 0.12, 0, 0.03, 'stop'), blown(KEGS[1], 0.07, 0, 0, 'smooth'), blown(KEGS[1] + 0.08, 0.24, 0, 0.05, 'stop'), blown(KEGS[2], 0.17, 0, 0.02, 'smooth'), blown(KEGS[3] + 0.08, 0.5, 0, 0.1, 'stop'), blown(KEGS[4] + 0.12, 0.62, -0.02, 0.14, 'stop'), blown(MAIN, 0.55, -0.1, 0.1, 'smooth'), ...flies] },
  };
}
/** A flight in straight pieces: where it is every tenth of a second or so. */
function flight(from: number, start: Vec3, v: Vec3, takes: number, turn: (u: number) => Vec3, end: Vec3): Key[] {
  const n = 7, drop = Array.from({ length: n }, (_, i): Key => { const u = (i + 1) / n, t = u * takes; return { t: from + t, move: [start[0] + v[0] * t, start[1] + v[1] * t - 4.905 * t * t, start[2] + v[2] * t], turn: turn(u), ease: 'linear' }; });
  // What the sum leaves over goes into it little by little, so that it comes to rest exactly where it is to lie.
  const last = drop[n - 1].move!, off = end.map((e, i) => e - last[i]);
  return drop.map((k, i) => ({ ...k, move: k.move!.map((m, j) => m + off[j] * ((i + 1) / n) ** 2) as Vec3 }));
}

const S: Vec3 = [-318.65, -5.41, 43.87], N: Vec3 = [-319.05, -5.41, 40.79];
const shutS = { move: [0.77, 0, -0.68] as Vec3, turn: -1.189 }, shutN = { move: [0.92, 0, 0.46] as Vec3, turn: 1.19 };
const away = (from: Vec3, to: Vec3): Vec3 => to.map((v, i) => v - from[i]) as Vec3;
const out = (move: Vec3, into: number, up: number) => shove(into, up).map((v, i) => v + move[i]) as Vec3;
export const gate: Piece[] = [
  // The south leaf turns over in the air and comes down on its face where the yard begins to rise; the north one goes flat along the ground and stops against Derrick.
  leaf('leafS', S, 2.89, -1, shutS, flight(MAIN, out(shutS.move, 0.55, -0.1), [-9.4, 5.2, 0.6], 1.15, (u) => [shutS.turn - 0.7 * u, -0.1 - 4.6 * u, 0.5 * Math.sin(u * 3.14)], away(S, [-328.4, -5.32, 41]))),
  leaf('leafN', N, -2.63, 1, shutN, flight(MAIN, out(shutN.move, 0.55, -0.1), [-6.2, 2.6, -1.4], 0.8, (u) => [shutN.turn + 0.5 * u, 0.1 + 1.45 * u, -0.35 * Math.sin(u * 3.14)], away(N, [-323.3, -6.3, 39.7]))),
  bay('postS', [-317.72, -5.98, 44.35], { bulge: 0.3, late: 0.12, takes: 0.85, in: 1.3, up: 1, north: -0.5, lean: -1.5, yaw: -0.45, roll: 0 }),
  bay('postN', [-318.28, -5.98, 40.08], { bulge: 0.24, late: 0.2, takes: 0.9, in: 1.1, up: 1, north: 0.5, lean: -1.5, yaw: 0.5, roll: 0 }),
  {
    // The beam over it, with both banner poles. It stays up a moment longer than what carried it.
    id: 'beam', at: [-318, -2.86, 42.21], yaw: YAW, from: { building: GROUNDS, boxes: [{ at: [-318, -2.86, 42.21], half: [0.4, 0.4, 0.4] }, { at: [-318, -0.9, 42.2], half: [0.6, 0.8, 2.6] }] }, blocks: [],
    keys: [{ t: KEGS[1] }, { t: KEGS[1] + 0.1, move: shove(0.1, 0.05), turn: [0, -0.05, 0], ease: 'stop' }, { t: KEGS[3], move: shove(0.12, 0), turn: [0, 0, 0.03] }, { t: MAIN, move: shove(0.4, -0.05), turn: [0, -0.12, 0.06], ease: 'stop' }, { t: MAIN + 0.18, move: shove(0.8, 0.25), turn: [0.05, -0.4, 0.14], ease: 'stop' }, { t: MAIN + 1.02, move: shove(2.2, -3.42), turn: [0.22, -1.72, 0.05], ease: 'fall' }, { t: MAIN + 1.12, move: shove(2.25, -3.3), turn: [0.22, -1.66, 0.0], ease: 'stop' }, { t: MAIN + 1.3, move: shove(2.3, -3.4), turn: [0.22, -1.72, 0], ease: 'fall' }],
  },
  bay('bayN', [-318.47, -6.53, 38.65], { bulge: 0.35, late: 0.24, takes: 0.8, in: 1.1, up: 0.98, north: -0.7, lean: -1.52, yaw: -0.12, roll: 0.03 }),
  bay('bay0', [-317.55, -6.53, 45.65], { bulge: 0.52, late: 0, takes: 0.72, in: 1.7, up: 1, north: -0.9, lean: -1.5, yaw: 0.22, roll: -0.04 }),
  bay('bay1', [-317.27, -6.53, 47.75], { bulge: 0.42, late: 0.1, takes: 0.82, in: 1.2, up: 0.3, north: -0.2, lean: -1.36, yaw: -0.1, roll: 0.05 }),
  bay('bay2', [-316.99, -6.53, 49.86], { bulge: 0.3, late: 0.3, takes: 1, in: 0.8, up: 0.25, north: 0, lean: -1.18, yaw: 0.16, roll: -0.07 }),
  // The last one holds on to the house. It only hangs over.
  { ...bay('bay3', [-316.72, -6.53, 51.97], { bulge: 0.14, late: 0.42, takes: 0.9, in: 0.3, up: 0.02, north: 0, lean: -0.24, yaw: 0.05, roll: 0.1 }) },
  // The small old step behind it goes with the walk that stands over it.
  { id: 'oldstep', at: [-318.31, -7.2, 49.42], yaw: YAW, from: { building: GROUNDS, boxes: [{ at: [-318.31, -5.73, 49.42], half: [0.3, 0.2, 0.3] }, { at: [-318.3, -8, 49.4], half: [1.6, 0.6, 3] }] }, blocks: [], keys: [{ t: MAIN + 0.1 }, { t: MAIN + 0.8, move: [-0.5, -1.2, 0], turn: [0, -0.6, 0.2], ease: 'fall' }] },
  // Under that walk there was a crawl space, 1.2 m below the beam one slides in over and too low to climb out of. A player lay in it for 200 s.
  // It is stacked with timber up to that beam, so whoever slides in goes out again as he came. It goes with the walk.
  { id: 'crates', at: [-318.15, -7.3, 49.6], yaw: 0.133, whole: true, keys: [{ t: MAIN + 0.1 }, { t: MAIN + 0.8, move: [0, -2, 0], ease: 'fall' }], blocks: [-2.17, 0, 2.17].map((z) => ({ at: [0, 0.67, z] as Vec3, half: [0.85, 0.67, 1.08] as Vec3, look: 'wood', surface: 'wood' })) },
  // While the leaves are shut nobody goes through them. Gone with the first keg.
  { id: 'shut', at: [-318.05, -5.41, 42.2], yaw: YAW, late: true, keys: [], blocks: [{ at: [0, 0, 0], half: [1.95, 1.8, 0.08], look: 'none', surface: 'wood' }] },
];
const wood: Block[] = [{ at: [0, -0.45, 0], half: [2.4, 0.05, 2.4], look: 'wood', surface: 'wood' }];
const at = (north: number, up: number, field = 0): Vec3 => { const [x, z] = [NORTH[0] * north - IN[0] * field, NORTH[1] * north - IN[1] * field]; return [x, up, z]; };
/** What one hears and feels of it, and the splinters: on a piece of plain wood under the heap. On the parts of the city it would be the plaster dust of a house. */
const heard = (cues: Cue[]): Piece => ({ id: 'bangs', at: [-317.9, -7.3, 42.2], late: true, blocks: wood, keys: [], cues });
export const bangs = heard([
  { t: KEGS[0], what: 'crack', at: at(1.2, 1.2), energy: 0.5, dust: 0.25 }, { t: KEGS[1], what: 'crack', at: at(-0.4, 1.8), energy: 0.55, dust: 0.25 }, { t: KEGS[2], what: 'crack', at: at(-1.9, 2.6), energy: 0.6, dust: 0.3 },
  { t: KEGS[3], what: 'crack', at: at(-3.4, 2.4), energy: 0.65, dust: 0.3 }, { t: KEGS[4], what: 'crack', at: at(0.4, 3), energy: 0.7, dust: 0.3 }, { t: 0.98, what: 'creak', at: at(-1, 3.6), energy: 0.8, dust: 0.3 },
  { t: MAIN, what: 'break', at: at(0, 1.4, 1), energy: 0.95, dust: 0.4 }, { t: MAIN + 0.74, what: 'hit', at: at(-3.4, 1, -3), energy: 0.9, dust: 0.45 }, { t: MAIN + 0.95, what: 'hit', at: at(-5.5, 0.8, -3), energy: 0.7, dust: 0.35 }, { t: MAIN + 1.05, what: 'hit', at: at(2.6, 1, -3), energy: 0.7, dust: 0.35 },
]);
const FALLS = gate.map((p) => p.id).filter((id) => !id.startsWith('leaf') && id !== 'shut');
/** Somebody runs and puts his shoulder to it. */
export const shuts: Action[] = [{ piece: 'leafS', do: 'start' }, { piece: 'leafN', do: 'start' }, { piece: 'shut', do: 'start', in: 2 }];
/** The first keg. Everything else follows from the clocks of the pieces. */
export const goes: Action[] = [...FALLS.map((id): Action => ({ piece: id, do: 'start' })), { piece: 'bangs', do: 'start' }, { piece: 'leafS', do: 'then' }, { piece: 'leafN', do: 'then' }, { piece: 'shut', do: 'remove' }];
export const PARTS = [...FALLS, 'leafS', 'leafN'];
