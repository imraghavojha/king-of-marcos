import type { Vec3 } from '../../../shared/types.ts';
import { hides, type Cover } from '../../core/surface.ts';
import { clamp, type Frame, type Model } from '../score.ts';
import { MESS } from '../../../../content/missions/09-top-down/life.ts';
import { floors as light } from '../../../../content/missions/09-top-down/floors.ts';
import { HALF, RACKS, SEWN, SHAFT, TABLES, TO, inTower, levels, spot } from '../../../../content/missions/09-top-down/places.ts';
import data from './09-floors.json' with { type: 'json' };

/** Spots beside walls, open places to hang things over, and every window, from tests/missions/b-floors.ts. */
const places = data as unknown as Record<string, { spots: number[][]; hang: number[][]; windows: number[][] }>;
type Item = [model: Model, side: number, up: number, out: number, turn?: number, size?: number, tilt?: number];
/** Something with its own place on the floor, in the tower's metres: x to the hill, y to the engines. */
type Piece = [model: Model, x: number, y: number, up?: number, turn?: number, size?: number, pitch?: number, roll?: number];
/**
 * A spot is standing room with something solid half a metre behind it, and on many of them that is only the end of a wall or a post. What is hung up needs the whole wall: these
 * have one, and the cloths of all the others hung in the air. Checked against the building by tests/missions/hung-09.test.ts.
 */
export const WALLED: Record<number, number[]> = { 3: [5, 14], 5: [2, 8] };
const HUNG = new Set<Model>(['curtain', 'sheet']);
/** The list of spots was made when the lift had no shaft yet: on four and five some of them are in it or reach into it, and whoever rode down came to hang on the crates there. */
const inShaft = (n: number, p: Vec3) => { const [x, y] = inTower(p[0], p[2]); return (n === 4 || n === 5) && Math.abs(x - SHAFT.x) < SHAFT.half + 0.7 && y < SHAFT.front + 0.7 && y > SHAFT.back - 0.7; };
/** From the floor up to where a cord goes through the tiles of the ceiling. */
const CEILING = 3.55;
/** A cord from up there down to something that hangs. */
function cord(f: Frame, key: string, at: Vec3, top: number) {
  const long = top - at[1];
  if (long > 0.05) f.put(key, 'masonCord', at, { size: long / 1.9 });
}
interface Look {
  /** One entry per spot, used in turn. Side and out are measured from the wall behind it. */
  walls?: Item[][];
  /** What makes the floor what it is, in the big room towards the engines that everybody crosses. */
  room?: Piece[];
  /** Hung over the open floor, at this height. */
  hang?: { model: Model; up: number; size?: number; turn?: number; tilt?: number }[];
  /** Put up over the office whiteboard that the model has at every crossing. Same measures, from the middle of its foot. */
  board?: Item[];
  /** What covers the windows that do not face the light. */
  cover?: { model: Model; size: number; pitch?: number; down?: number };
  /** Lamps and what glows: place, candela, radius, colour, and how much it flickers. */
  glow?: [x: number, y: number, up: number, cd: number, radius: number, color: number, flicker?: number][];
}
const FIRE = 0xff9a48, COLD = 0x9fc4ff, RED = 0xff3a22;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Rows of the same thing. */
const rows = (n: number, piece: (i: number) => Piece[]) => range(n).flatMap(piece);

// The building's own plan, the same on most floors: a corridor in front of the stairs, then a thin wall with a door every
// 4.8 m, then an office behind every door with one desk in it. Floors 7 and 11 are open, 1 and 2 are the podium.
const DOORS = [-10.2, -5.4, -0.6, 4.2], BETWEEN = [-7.8, -3, 1.8, 6.1], WALL = 5.25;
const offices = (piece: (x: number, i: number) => Piece[]) => DOORS.flatMap(piece);
const along = (piece: (x: number, i: number) => Piece[]) => BETWEEN.flatMap(piece);

/**
 * What each floor was used for by the time the party comes down through it. One use, one kind of damage and one direction
 * for the daylight, so that nobody has to count stairs to know where they are.
 */
const looks: Record<number, Look> = {
  // Laid for forty. The candles still burn on the side away from the wind, and the corner is gone.
  11: {
    room: [
      ...rows(4, (i): Piece[] => [['banquet', TABLES[i][0], TABLES[i][1], 0.01, 1.571 + TABLES[i][2]]]),
      ...rows(8, (i): Piece[] => (i === 7
        ? [['chair', 6.2, 1.8, 0, 1.4], ['chair', 6.25, 3.3, 0, 1.7]]
        : [['chair', -8.2 + 1.85 * i, 6 + 0.1 * (i % 2), 0, 3.14 + 0.2 * Math.sin(i * 5)], ['chair', -8 + 1.85 * i, 8.4, 0, 0.3 * Math.sin(i * 3)]])),
      ['chair', -13.2, 4.3, 0.24, 1, 1, 1.5], ['chair', 6.4, 9.8, 0.24, 2.2, 1, 1.5],
      // The roast, and what was meant to go with it.
      ['meal', -3.4, 7.2, 0.82, 0.3, 1.5], ['bread', -3.4, 7.2, 0.96, 0.3, 1.9], ['meal', 1.6, 7.2, 0.82, 1.2, 1.2], ['bread', -7.4, 7.2, 0.9, 1.1, 1.3],
      ['coats', -15.9, 2.4, 0, 1.571, 0.9],
    ],
    glow: [[-6.9, 7.2, 1.15, 120, 6, FIRE, 1], [-1.2, 7.2, 1.15, 150, 6, FIRE, 1], [5.05, 2.6, 1.15, 120, 6, FIRE, 1]],
  },
  // Where the Guild slept. Cots, boots in pairs, and sheets over the windows that do not face the light.
  10: {
    walls: [[['litter', 0, 0.12, 0.1, 1.57], ['boot', 0.75, 0, 0.3, 0.6]], [['coats', 0, 0, 0, 0, 0.8]], [['boot', -0.7, 0, 0.2, 0], ['boot', -0.5, 0, 0.2, 0.1]]],
    room: [
      ...along((x, i): Piece[] => (i > 1 ? [] : [['litter', x, WALL, 0.12, 1.571], ...(i ? [] : [['boot', x - 1.35, WALL, 0, 0.1], ['boot', x - 1.35, WALL - 0.2, 0, 0.02]] as Piece[])])),
      ...offices((x): Piece[] => [-1.75, 1.75].flatMap((s): Piece[] => [['litter', x + s, 10.1, 0.12, s > 0 ? 0 : 0.06], ['boot', x + s - 0.1, 8.7, 0, 0.1], ['boot', x + s + 0.12, 8.7, 0, 0.02]])),
    ],
    board: [['coats', 0, 0, 0.45], ['sheet', -0.75, 1.75, 0.14, 0, 0.8]],
    hang: [{ model: 'sheet', up: 2.2, size: 0.62 }],
    cover: { model: 'sheet', size: 2.3 },
  },
  // Nobody ever used this one. New chairs in rows, parcels nobody has opened, and the windows are clean.
  9: {
    walls: [[['parcel', 0, 0.02, 0.1, 0.4, 1.3]], [['chair', 0, 0, 0, 0]], [['parcel', -0.2, 0.02, 0, 0.2, 1.4], ['parcel', 0.25, 0.02, 0.05, 0.9, 1.2]]],
    room: [
      ...along((x): Piece[] => [-0.8, 0, 0.8].flatMap((s): Piece[] => [['chair', x + s, WALL, 0, Math.PI]])),
      ...offices((x): Piece[] => [['chair', x - 0.5, 7.7, 0, Math.PI], ['chair', x + 0.5, 7.7, 0, Math.PI], ['parcel', x + 1.9, 10.8, 0, 0.1, 1.5]]),
    ],
  },
  // The floor they barricaded. Desks and doors on their edge, planks over every window but the eastern ones.
  8: {
    walls: [[['chair', 0.1, 0, 0.1, 1]], [['door', -0.4, 0, 0.22, 0, 1, -0.2]], [['crate', -0.3, 0, 0, 0.2, 1.3], ['crate', 0.4, 0, 0.05, 0.7, 1.1], ['crate', 0, 0.62, 0, 0.4, 1.1]], [['chair', 0, 0.55, 0, 0.4, 1, 3], ['chair', 0.5, 0, 0.1, 2]]],
    room: [
      ...along((x, i): Piece[] => [['table', x, WALL, 0.36, 0.06 * i, 1, 1.42], ['door', x - 0.4, WALL + 0.1, 0.2, 0.05, 1, -0.12]]),
      ...offices((x, i): Piece[] => [['plank', x, 5.7, 0.8, 1.571, 0.85, 0, 0.12 * (i % 3) - 0.1], ['plank', x, 5.7, 1.35, 1.571, 0.85, 0, 0.06 * (i % 2)]]),
      ...rows(2, (i): Piece[] => [['table', 9.7, 3.6 + 1.6 * i, 0.4, 1.571, 1, 0, 1.45], ['crate', -15.8, 4.2 + 1.2 * i, 0, 0.3 * i, 1.4]]),
    ],
    board: [['door', -1.3, 0, 0.35, 0.1, 1.05, 0.1], ['plank', 0, 1, 0.42, 1.62, 1.5], ['plank', 0.1, 1.6, 0.4, 1.47, 1.5]],
    cover: { model: 'plank', size: 1.4 },
  },
  // Server racks in rows, their cables pulled out and hanging, one rack on its side. Blue leds, and no daylight at all.
  7: {
    room: [
      ...rows(6, (i): Piece[] => [['wire', -11.5 + 3.3 * i, 6.3, 2.3, 0.4 * i, 0.5, 0.5 + 0.2 * (i % 2)]]),
      ['wire', -1.4, -9.2, 0.7, 0.6, 0.6, 0.1], ['wire', -3.2, -8.9, 0.5, 2.2, 0.5, 0.1],
      ['spool', 3.4, -8.9, 0.29, 0.4, 1.4], ['spool', -13.4, -9.4, 0.29, 1.9, 1.4],
    ],
    walls: [[['spool', 0, 0.3, 0, 0, 1.3]], [['battery', -0.2, 0, 0], ['battery', 0.2, 0, 0.1, 0.3], ['tools', 0, 0.2, 0]]],
    hang: [{ model: 'wire', up: 2.45, size: 0.8, tilt: 0.9 }, { model: 'wire', up: 2.2, size: 0.6, turn: 1.1, tilt: 1.2 }],
    board: [['shutter', 0, 0, 0.12, 0, 0.92]],
    cover: { model: 'shutter', size: 1 },
  },
  // The side the first stones hit. The west windows are gone, rubble inside, and the paper of the whole office still in the air.
  6: {
    walls: [[['brick', 0, 0.05, 0.2, 0.3, 1.6], ['brick', 0.3, 0.05, 0.4, 1.3, 1.6]], [['leaf', 0, 0.02, 0.3, 0.5], ['leaf', 0.4, 0.03, 0.5, 1.3], ['leaf', -0.3, 0.02, 0.6, 0.2]], [['chair', 0, 0.24, 0.2, 0.6, 1, 1.5]]],
    room: [
      ...rows(4, (i): Piece[] => [['scree', 9 - 0.9 * i, 4.6 - 0.9 * (i % 3), 0, i, 0.1 - 0.01 * i], ['scree', 5.6 - 1.4 * i, 10.4 - 0.7 * (i % 2), 0, i * 2, 0.09]]),
      ['rock', 6.6, 3.4, 0.36, 0.4, 1.7], ['rock', -4.2, 10.2, 0.33, 1.4, 1.5],
      ...along((x, i): Piece[] => [[i % 2 ? 'plaster' : 'chair', x, WALL - 0.1, i % 2 ? 0.5 : 0.24, 0.1 * i, i % 2 ? 1 : 1, i % 2 ? -0.35 : 1.5]]),
      ...rows(14, (i): Piece[] => [['leaf', -14 + ((i * 7.3) % 23), 1 + ((i * 3.7) % 4), 0.012 + 0.002 * (i % 4), i * 2.3, 1.1]]),
      ...offices((x, i): Piece[] => [['plaster', x + 1.2, 7.4, 0.12, i, 1.1, 1.45], ['leaf', x, 8.8, 0.82, i, 1], ['leaf', x - 0.5, 9, 0.82, i * 2, 1]]),
    ],
    board: [['door', -1.15, 0, 0.34, 0.05, 1.05, 0.1], ['plaster', 0.5, 0.74, 0.3, 0.04, 1.4, 0.1]],
  },
  // Where the standards are sewn. Cloth over the desks, the glass and the walls, so the whole floor is red.
  5: {
    walls: [[['flag', 0, 0, 0, 0, 0.85]], [['spool', -0.2, 0.29, 0, 1.2, 1.4], ['spool', 0.4, 0.29, 0.1, 0.8, 1.4], ['spool', 0.1, 0.85, 0, 0.3, 1.4]], [['curtain', 0, 1.15, -0.24, 0, 0.13]]],
    room: [
      // The 4.83 m office bays end in a half wall after the last door.
      ...[-7.83, -3, 1.83, 5.84].map((x): Piece => ['curtain', x, 5.6, 1.5, Math.PI, x > 5 ? 0.105 : 0.17]),
      ...offices((x, i): Piece[] => [['deskCloth', -10.25 + i * 4.83, 8.91], ['chair', x, 8, 0, Math.PI], ['spool', x + 0.6, 8.9, 1.12, i, 1]]),
      ...[-1, 1].flatMap((k): Piece[] => rows(5, (j) => [['deskCloth', -3 + k * 11.38, -7 + j * 2.44, 0, k * Math.PI / 2]])),
      // Under every roll that is ready to go.
      ...SEWN.map(([x, y, turn]): Piece => ['table', x, y, 0, turn]),
    ],
    hang: [{ model: 'flag', up: 0, size: 0.9 }],
    board: [['curtain', 0, 1.32, 0.16, 0, 0.2]],
    cover: { model: 'windowCloth', size: 0.34, down: 0.2 },
    glow: [[-10, 3.4, 1.9, 420, 10, RED], [-3, 3.4, 1.9, 480, 10, RED], [5, 3.4, 1.9, 420, 10, RED], [-3, -5, 1.7, 260, 8, RED], [-5, -10, 1.8, 260, 9, RED], [-3, 9, 1.8, 300, 11, RED]],
  },
  // Stores. When the tower gave a little, everything on the shelves slid to one end.
  4: {
    walls: [[['crate', -0.4, 0, 0, 0.1, 1.4], ['crate', 0.4, 0, 0, 0.2, 1.4], ['crate', 0, 0.7, 0, 0.15, 1.4]], [['bag', -0.3, 0, 0, 0.2, 1.5], ['bag', 0.25, 0, 0.05, 0.6, 1.5]], [['cooler', 0, 0, 0, 0.1]]],
    room: [
      ...rows(24, (i): Piece[] => [['crate', -15.2 + 1.2 * (i % 2), 2.8 + 0.95 * Math.floor((i % 10) / 2), 0.66 * Math.floor(i / 10), 0.12 * Math.sin(i * 7) + (i > 19 ? 0.4 * i : 0), 1.42, i > 19 ? 0.2 : 0]]),
      ...rows(4, (i): Piece[] => [['crate', -12.9 + 0.5 * (i % 2), 2.4 + 0.9 * i, i % 2 ? 0 : 0.2, i * 1.3, 1.2, 0, i % 2 ? 0 : 0.6]]),
      // The shelves themselves, empty and leaning the same way.
      ...along((x): Piece[] => [0.5, 1.1, 1.7].map((up): Piece => ['plank', x, WALL + 0.15, up, 1.571, 0.75, 0.14, 0]).concat([['post', x - 0.9, WALL + 0.15, 0, 0, 1.4, 0, 0.14], ['post', x + 0.9, WALL + 0.15, 0, 0, 1.4, 0, 0.14]])),
      ['rockets', 9.4, 3.4, 0, 0.4, 1.1], ['ammo', -0.4, WALL, 0, 0.4], ['ammo', 4.2, 8.8, 0.81, 1.4], ['case', -5.4, 8.9, 0.81, 0.1],
    ],
    board: range(6).map((i): Item => ['crate', 0.9 * (i % 3) - 0.9, 0.72 * Math.floor(i / 3), 0.45, 0.08 * i, 1.65]),
    cover: { model: 'crate', size: 1.7, down: 1 },
  },
  // Their hospital. Low beds in every room and along the corridor, screens, and bags that swing from the ceiling.
  3: {
    walls: [[['litter', 0, 0.3, 0.1, 1.57], ['aid', 1.1, 0, 0]], [['wheelchair', 0, 0, 0.1]], [['bucket', -0.3, 0, 0.1], ['sheet', 0.2, 1.25, -0.24, 0, 0.6]]],
    room: [
      ...along((x, i): Piece[] => (i === 2 ? [] : [['litter', x, WALL - 0.1, 0.3, 1.571], ['pole', x + 1.25, WALL + 0.02, 1.62, Math.PI, 0.33, -Math.PI / 2], ['sheet', x + 1.25, WALL - 0.6, 1.36, 1.571, 0.58]])),
      ...offices((x): Piece[] => [['litter', x - 1.7, 9.6, 0.3, 0], ['litter', x + 1.7, 9.6, 0.3, 0], ['aid', x, 8.9, 0.81, 0.4]]),
      ['table', 2.6, 4.8, 0, 0.1], ['aid', 2.3, 4.8, 0.8, 0.4], ['bucket', 3.7, 4.9, 0], ['aid', 3, 4.7, 0.8, 1.7], ['wheelchair', 9.4, 4.4, 0, 2.2],
    ],
    board: [['sheet', -0.05, 1.5, 0.14, 0, 1.35], ['aid', 1.1, 0, 0.7, 0.3]],
    glow: [[2.6, 4.2, 1.7, 260, 7, 0xffc987, 0.4], [-7, 3.6, 1.4, 170, 7, 0xffc987, 0.4], [-5.4, 9, 1.5, 130, 6, 0xffc987, 0.4]],
  },
  // The Guild's own work: shores against the ceiling, saws standing in the columns, sawdust, and lamps on the ground.
  2: {
    walls: [[['pole', 0, 0, 0.2, 0, 0.88], ['plank', 0, 0.05, 0.5, 0.3, 1.2]], [['tools', 0, 0, 0.2], ['bucket', 0.4, 0, 0.1], ['broom', -0.4, 0, 0]], [['pole', -0.3, 0, 0.2, 0, 0.88], ['pole', 0.5, 0, 0.3, 0, 0.88]]],
    room: [
      ...rows(8, (i): Piece[] => [['pole', -9 + 1.9 * i, 6.3 + 0.8 * (i % 2), 0, 0, 0.88, 0, 0.07 * Math.sin(i * 5)], ['plank', -9 + 1.9 * i, 6.3 + 0.8 * (i % 2), 0.05, i, 0.5]]),
      ...rows(3, (i): Piece[] => [['plank', -8 + 4 * i, 9, 0.6, 1.571, 1.3], ['tools', -7 + 4 * i, 8.4, 0, i]]),
      ['straw', -3, 4, 0, 0.4, 1.5], ['straw', 1.4, 6.4, 0, 1.9, 1.4],
    ],
    board: [['pole', -1.2, 0, 0.3, 0, 0.88], ['pole', 1.2, 0, 0.35, 0, 0.88], ['plank', 0, 1.2, 0.4, 1.57, 1.7]],
    // From below, so that every shore throws its shadow on the ceiling.
    glow: [[-5, 7.4, 0.35, 420, 9, 0xffd9a0], [2, 7.6, 0.35, 420, 9, 0xffd9a0], [-1, 2.4, 0.35, 260, 8, 0xffd9a0]],
  },
  // Their mess: what six men were eating, in a lobby with daylight on every side.
  1: {
    room: [
      ['banquet', -15, 14, 0, 0], ['mess', ...MESS.pot, 0, Math.PI], ['chair', -16.3, 13.2, 0, 1.6], ['chair', -13.7, 14.6, 0, -1.6], ['chair', -13.4, 12, 0.24, 1, 1, 1.5],
      ['crate', -18, 12.6, 0, 0.2, 1.4], ['crate', -18.2, 13.7, 0, 0.6, 1.4],
    ],
    glow: [[...MESS.pot, 0.7, 170, 7, FIRE, 1]],
  },
};
/** Which collapse takes which floors. */
const gone = (level: number) => (level === 11 ? 2 : level >= 9 ? 3 : level >= 7 ? 4 : level === 6 ? 5 : 6);

/** The whiteboard at each crossing: 1.85 m from the middle of it, facing back at the stairs. */
const BOARD = { x: 141.7, z: 64.99, yaw: 5.651 };
// On eight the board and the planks on it stand behind the desks.
const boardAt = (n: number) => n === 8 ? 10.35 : 4.35;
/** Wherever the pond half went: with four storeys of its own, and with the walls and lamps of the floor it leant on. */
export function swept(f: Frame, level: number, x: number, _y: number) {
  // And on eight whatever stood behind the boards: the room there has to be free for whoever comes over the gap, and for the eye behind him.
  // On nine and ten the floor is torn off three metres further in. Whoever climbs the slope looks down on it.
  return f.has('eight/goes') && ((level === 8 && x < 8 && _y > 0.3 && _y < 9.2) || (level >= 9 && level <= 10 && x < 3.4) || (level >= 7 && level <= 8 && x < HALF.crack + 0.4) || (level === 6 && x < -8.5));
}
const flicker = (t: number, k: number) => 0.84 + 0.1 * Math.sin(t * 11 + k * 3) + 0.06 * Math.sin(t * 27 + k * 5);

/** Everything swings the same way when a stone hits, and dies away. Otherwise the wind has it. */
export function swing(f: Frame, k: number) {
  const hit = Math.min(...['stone/hit', 'cloth/hit', 'stone/beside'].map((c) => (f.has(c) ? f.age(c) : 99)));
  return 0.42 * Math.sin(hit * 5.6) * Math.exp(-hit * 0.55) + 0.03 * Math.sin(f.t * 1.3 + k);
}

// The wheeled board belongs to the floor mesh (jc-kellam/offices.mjs).
// Leave air below the tray and above the frame. A little depth on either
// side keeps even an oblique camera ray from skipping the 4 cm sheet.
const boards = levels.map((y, i): Cover => {
  const span = [y + 0.84, y + 2.13] as const, divider = [y + 0.02, y + 1.69] as const;
  return (x, z) => {
    const [u, v] = inTower(x, z);
    // The sewing desks face the windows. In the narrow gap behind them
    // both the notice panel and its short return hide the whole player.
    if (i === 4 && v > 7.9 && v < 9.5) {
      const desk = Math.round((u + 10.25) / 4.83), dx = u + 10.25 - desk * 4.83;
      if (desk >= 0 && desk < 4 && ((Math.abs(dx) < 0.98 && Math.abs(v - 9.35) < 0.12) ||
        (Math.abs(dx - 0.92) < 0.12 && Math.abs(v - 8.7) < 0.69))) return divider;
    }
    return Math.abs(u + 3) <= 1.13 && Math.abs(v - boardAt(i + 1)) <= 0.13 ? span : null;
  };
});
let watching = 0, clearBoard: (() => void) | undefined;
function crossing(f: Frame) {
  if (!f.eye) return;
  const [x, y, z] = f.eye;
  let n = 0;
  if (Math.hypot(x - BOARD.x, z - BOARD.z) < 13) {
    // Offices on levels 2 through 10. Once a slab falls its board goes too.
    n = levels.findIndex((base, i) => i >= 1 && i <= 9 && y >= base && y < levels[i + 1]) + 1;
    if (n) {
      const at = spot(n, -3, boardAt(n));
      if ((n !== 5 && Math.hypot(x - at[0], z - at[2]) >= 7) || f.has('kellam/fall/' + gone(n)) || swept(f, n, -3, boardAt(n))) n = 0;
    }
  }
  if (watching === n) return;
  clearBoard?.();
  watching = n;
  clearBoard = n ? hides(boards[n - 1]) : undefined;
}

/** Dresses the floors that somebody is on, and nothing else. */
export function floors(f: Frame) {
  crossing(f);
  const near = new Set<number>();
  for (const p of f.s.players) for (let n = 1; n <= 11; n++) if (p.position[1] > levels[n - 1] - 1.2 && p.position[1] < levels[n - 1] + 4.4 + (n === 11 ? 0.2 : 0)) near.add(n);
  const from = f.notes.length;
  for (const n of near) dress(f, n);
  // A floor is 27 m across and nobody sees through its ceiling, so nothing here has to be drawn from far away.
  for (const q of f.notes.slice(from)) if (q.model !== 'light') q.far ??= SMALL.has(q.model) ? 13 : 24;
}
// The second pair in the corridor of ten belongs to 09-life.ts, because somebody has his eye on it.
const SMALL = new Set<Model>(['boot', 'led', 'flame', 'spool', 'ammo', 'aid', 'parcel', 'meal', 'bread', 'brick', 'battery', 'bucket', 'tools', 'flask', 'post', 'phone']);
function dress(f: Frame, n: number) {
  const look = looks[n], at = places[n], y = levels[n - 1], from = light[n];
  if (!look || f.has('kellam/fall/' + gone(n))) return;
  const away = (p: Vec3) => { const [a, b] = inTower(p[0], p[2]); return swept(f, n, a, b); };
  const blown = (n === 11 && f.has('kellam/fall/0')) || n === 6;
  for (const [i, [model, x, b, up = 0, turn = 0, size = 1, pitch = 0, roll = 0]] of (look.room ?? []).entries()) {
    // The pond corner of the eleventh floor leaves with the first stage, and the hill corner with the second.
    if (n >= 10 && ((x < -9 && b > 0.4 && f.has('kellam/fall/0')) || (x > 3 && b < -8 && f.has('kellam/fall/1')))) continue;
    if (!swept(f, n, x, b)) f.put(`room${n}/${i}`, model, spot(n, x, b, up), { yaw: TO.engines + turn, size, pitch, roll });
  }
  for (const [i, [x, b, up, cd, radius, color, wild = 0]] of (look.glow ?? []).entries())
    if (!swept(f, n, x, b)) f.light(`glow${n}/${i}`, spot(n, x, b, up), cd * (1 - wild + wild * flicker(f.t, i)), radius, color);
  if (at) {
    for (const [i, [x, h, z, yaw]] of at.spots.entries()) {
      if (!look.walls || away([x, h, z])) continue;
      // This corridor already has fitted drapes. Its generic wall spots would
      // add a second row through them and put a flag in the doorway.
      if (n === 5 && Math.abs(inTower(x, z)[1] - WALL) < 0.4) continue;
      const things = look.walls[i % look.walls.length], put = (side: number, up: number, out: number) => f.at([x, h, z], side, up, 0.42 - out, yaw);
      if (things.some(([, side, up, out]) => inShaft(n, put(side, up, out)))) continue;
      for (const [k, [model, side, up, out, turn = 0, size = 1, tilt = 0]] of things.entries()) {
        if (HUNG.has(model) && !WALLED[n]?.includes(i)) continue;
        // The spot is standing room. Its things go half a metre back, against the wall.
        f.put('floor' + n + '/' + i + '/' + k, model, put(side, up, out), { yaw: yaw + turn, size, pitch: tilt });
      }
    }
    // Once the floor above has gone there is nothing left to hang it on.
    if (look.hang && !f.has('kellam/fall/' + gone(n + 1)))
      for (const [i, [x, h, z, yaw]] of at.hang.entries()) {
        const q = look.hang[i % look.hang.length];
        if (away([x, h, z])) continue;
        const turned = yaw + (q.turn ?? 0) + (i % 2) * 1.57, roll = swing(f, i), at: Vec3 = [x, h + q.up, z];
        f.put('hang' + n + '/' + i, q.model, at, { yaw: turned, size: q.size, pitch: q.tilt, roll });
        // By two corners, and the cords go along when it swings.
        if (q.model === 'sheet') for (const s of [-0.9, 0.9]) cord(f, `hang${n}/${i}/${s}`, f.at(at, (s * Math.cos(roll) - 0.44 * Math.sin(roll)) * q.size!, (0.44 * Math.cos(roll) + s * Math.sin(roll)) * q.size!, 0, turned), h + CEILING);
      }
    if (look.cover)
      for (const [i, [x, h, z, yaw]] of at.windows.entries()) {
        if (away([x, h, z]) || (from !== undefined && Math.cos(Math.atan2(x - 143, z - 61) - from) > 0.86) || opened(f, [x, h, z])) continue;
        // Each bay has its own inward normal. A radial offset loses almost half
        // its depth at the end windows. Clear the 30 cm sill even at the deepest fold.
        if (look.cover.model === 'windowCloth') {
          f.put('cover' + n + '/' + i, 'windowCloth', [x + 0.4 * Math.sin(yaw), h - (look.cover.down ?? 0), z + 0.4 * Math.cos(yaw)], { yaw, size: look.cover.size });
          continue;
        }
        const inward = Math.atan2(x - 143, z - 61), p = f.at([x - 0.22 * Math.sin(inward), h - (look.cover.down ?? 0), z - 0.22 * Math.cos(inward)]);
        if (look.cover.model === 'plank') for (const k of [-0.7, 0.6]) f.put('cover' + n + '/' + i + k, 'plank', f.at(p, 0, 0.5 * k), { yaw: yaw + 1.57, size: look.cover.size, roll: 0.08 * Math.sin(i * 3 + k * 5) });
        else f.put('cover' + n + '/' + i, look.cover.model, p, { yaw, size: look.cover.size, pitch: look.cover.pitch });
      }
  }
  const board: Vec3 = n === 8 ? spot(n, -3, boardAt(n)) : [BOARD.x, y, BOARD.z];
  for (const [k, [model, side, up, out, turn = 0, size = 1, tilt = 0]] of (look.board ?? []).entries())
    if (!away(board)) f.put('board' + n + '/' + k, model, f.at(board, side, up, -out, BOARD.yaw), { yaw: BOARD.yaw + turn, size, pitch: tilt });
  // Paper goes with the wind: in at the front, out at the back.
  if (blown)
    for (let i = 0; i < 14; i++) {
      const t = (i * 0.83 + f.t * 0.6) % 6, x = -13 + ((i * 5.7) % 22);
      f.put(`blown${n}/${i}`, 'leaf', spot(n, x + 1.2 * Math.sin(i * 9 + t), 9.5 - 2.6 * t, Math.max(0.05, 2.5 - 0.42 * t)), { pitch: 2 * t + i, roll: t, yaw: i });
    }
  if (n === 11) banquet(f);
  if (n === 7) servers(f);
  if (n === 3) ward(f);
}
/** A cloth has been hung there, so nothing is over that window any more. */
let holes: Vec3[] = [];
export const openings = (list: Vec3[]) => void (holes = list);
const opened = (f: Frame, p: Vec3) => holes.some((h) => Math.hypot(h[0] - p[0], h[2] - p[2]) < 1.9 && Math.abs(h[1] - p[1]) < 1.8);

/** Candles, and tablecloths that stand straight out as soon as the wall is gone. */
function banquet(f: Frame) {
  const wind = f.has('kellam/fall/0'), [X, Y] = TABLES[3];
  for (let i = 0; i < 12; i++) {
    // Nine on the row, three on the one beside the wall.
    const at = i < 9 ? spot(11, -8.4 + 1.32 * i, 7.2 + 0.2 * (i % 2), 0.98) : spot(11, X + 0.2 * (i % 2), Y + 1.32 * (i - 10), 0.98);
    f.put('candle' + i, 'post', [at[0], at[1] - 0.17, at[2]], { size: 0.12 });
    if (!wind || i > 7) f.put('wick' + i, 'flame', at, { size: 0.3 * flicker(f.t, i) });
  }
  // The one that is served from has no cloth.
  for (let i = 0; i < 3; i++) {
    const x = TABLES[i][0], lift = wind ? 1.25 + 0.16 * Math.sin(f.t * 7 + i) : 0.06 * Math.sin(f.t * 2 + i);
    for (const s of [-1, 1]) f.put(`linen${i}${s}`, 'sheet', spot(11, x + 0.95 * s, 6.52 - 0.4 * Math.sin(lift), 0.8 - 0.4 * Math.cos(lift)), { yaw: TO.engines, pitch: lift, size: 0.95 });
  }
}
/** Most of the racks still have power. Leds in columns on both faces, and a cable that spits. */
function servers(f: Frame) {
  const racks: [number, number, number][] = [...[-12.5, -10.5, -8.5, -6.4, -4.4, -1.6, 0.4, 2.5, 4.5, 6.5].map((x): [number, number, number] => [x, 7, 0.53]), ...RACKS.map((x): [number, number, number] => [x, -12, -0.41])];
  for (const [i, [x, y, deep]] of racks.entries()) {
    if (i === 3 || i === 7 || i === 11 || swept(f, 7, x, y) || (f.has('kellam/warn/4') && Math.sin(f.t * 23 + i) > -0.4)) continue;
    // Seen from the stairs: the corridor side of each row.
    for (let k = 0; k < 3; k++) if (Math.sin(f.t * (2 + ((i * 3 + k) % 5)) + i * k) > -0.55) f.put(`led${i}/${k}`, 'led', spot(7, x - 0.28 + 0.28 * k, y - deep, 1.1 + 0.24 * ((i + k) % 4)), { yaw: deep > 0 ? TO.engines : TO.back, size: 1.3 });
  }
  for (const [i, [x, y]] of [[-9, 4.6], [-1, 4.6], [5, 4.6], [-5.6, -10.4]].entries()) f.light('rack' + i, spot(7, x, y, 1.6), 190 * (f.has('kellam/warn/4') ? clamp(Math.sin(f.t * 19 + i)) : 1), 8, COLD);
  const spit = (f.t * 0.7) % 2.6;
  if (spit < 0.35) {
    const at = spot(7, -1.6, -8.6, 0.8);
    f.put('spit', 'flash', at, { size: 0.35 + 0.3 * Math.sin(f.t * 60), yaw: f.t * 9 });
    f.light('spitLight', at, 500 * (0.5 + 0.5 * Math.sin(f.t * 80)), 7, 0xbfdcff);
  }
}
/** Bottles on their cords, all swinging the same way, and lamps between the beds. */
function ward(f: Frame) {
  for (const [i, x] of [...BETWEEN.filter((_, k) => k !== 2), ...DOORS.map((d) => d - 1.7)].entries()) {
    const roll = swing(f, i * 0.4) * 1.5, y = i < 3 ? WALL - 0.3 : 9.9;
    const long = 1.35, foot = (l: number) => spot(3, x + l * Math.sin(roll), y, CEILING - l * Math.cos(roll));
    f.put('dripCord' + i, 'masonCord', foot(long), { yaw: TO.engines, roll, size: long / 1.9 });
    f.put('drip' + i, 'bottle', foot(long), { yaw: TO.engines, roll: roll + Math.PI, size: 0.5 });
    if (i < 3) f.lamp('wardLamp' + i, spot(3, x - 1.2, WALL - 0.1, 0.02), true, 90);
  }
}
