import type { Frame, Model } from '../score.ts';
import { floors as light } from '../../../../content/missions/09-top-down/floors.ts';
import { levels } from '../../../../content/missions/09-top-down/places.ts';
import data from './09-floors.json' with { type: 'json' };

/** Spots beside walls, open places to hang things over, and every window, from tests/missions/b-floors.ts. */
const places = data as unknown as Record<string, { spots: number[][]; hang: number[][]; windows: number[][] }>;
type Item = [model: Model, side: number, up: number, out: number, turn?: number, size?: number, tilt?: number];
interface Look {
  /** One entry per spot, used in turn. Side and out are measured from the wall behind it. */
  walls: Item[][];
  /** Hung over the open floor, at this height. */
  hang?: { model: Model; up: number; size?: number; turn?: number; tilt?: number }[];
  /** Put up over the office whiteboard that the model has at every crossing. Same measures, from the middle of its foot. */
  board?: Item[];
  /** What covers the windows that do not face the light. */
  cover?: { model: Model; size: number; pitch?: number; down?: number };
}
/**
 * What each floor was used for by the time the party comes down through it. One use, one kind of damage and one direction
 * for the daylight, so that nobody has to count stairs to know where they are.
 */
const looks: Record<number, Look> = {
  // Where the Guild slept. Cots, boots and coats, and sheets over the windows.
  10: {
    walls: [[['litter', 0, 0.12, 0.1, 1.57], ['boot', 0.75, 0, 0.3, 0.6]], [['coats', 0, 0, 0, 0, 0.8]], [['litter', 0, 0.12, 0.1, 1.57], ['boot', -0.7, 0, 0.35, 2], ['boot', -0.5, 0, 0.4, 1.4]], [['litter', 0, 0.12, 0.1, 1.57]]],
    board: [['coats', 0, 0, 0.45], ['sheet', -0.75, 1.75, 0.14, 0, 0.8], ['litter', -0.1, 0.12, 0.7, 0], ['boot', 1, 0, 0.6, 2]],
    hang: [{ model: 'sheet', up: 2.2, size: 0.62 }],
    cover: { model: 'sheet', size: 2.3 },
  },
  // Nobody ever used this one. The post is still on its trolleys and the windows are clean.
  9: {
    walls: [[['trolley', 0, 0, 0.1], ['parcel', 0, 0.86, 0.1, 0.4]], [['news', 0, 0.02, 0, 0.3], ['news', 0.05, 0.14, 0.02, 0.1], ['news', -0.02, 0.26, 0, 0.5]], [['parcel', -0.2, 0.1, 0, 0.2, 1.4], ['parcel', 0.25, 0.1, 0.05, 0.9, 1.2], ['parcel', 0, 0.36, 0.02, 0.5, 1.3]], [['cooler', 0, 0, 0]]],
    hang: [{ model: 'pendant', up: 2.5 }],
  },
  // The crossing they barricaded. Doors off their hinges and planks across every window but the eastern ones.
  8: {
    walls: [[['chair', 0.1, 0, 0.1, 1]], [['door', -0.4, 0, 0.22, 0, 1, -0.2]], [['crate', -0.3, 0, 0, 0.2, 1.3], ['crate', 0.4, 0, 0.05, 0.7, 1.1], ['crate', 0, 0.62, 0, 0.4, 1.1]], [['chair', 0, 0.55, 0, 0.4, 1, 3], ['chair', 0.5, 0, 0.1, 2]], [['door', -0.6, 0, 0.3, 0.1, 1, -0.3], ['plank', 0, 0.9, 0.36, 1.57, 1.2]]],
    board: [['door', -1.3, 0, 0.35, 0.1, 1.05, 0.1], ['door', -0.1, 0, 0.3, -0.1, 1.05, 0.1], ['plank', 0, 1, 0.42, 1.62, 1.5], ['plank', 0.1, 1.6, 0.4, 1.47, 1.5], ['crate', -0.9, 0, 0.8, 0.4, 1.3], ['crate', 0.6, 0, 0.8, 0.1, 1.3]],
    cover: { model: 'plank', size: 1.4 },
  },
  // Server racks, with their cables pulled out and hanging. No daylight at all.
  7: {
    walls: [[['spool', 0, 0.3, 0, 0, 1.3]], [['battery', -0.2, 0, 0], ['battery', 0.2, 0, 0.1, 0.3], ['tools', 0, 0.2, 0]], [['spool', 0, 0.3, 0, 1.2, 1.2], ['wire', 0.3, 0.05, 0.5, 0.8, 1.5]]],
    hang: [{ model: 'wire', up: 2.45, size: 2.4 }, { model: 'wire', up: 2.2, size: 1.9, turn: 1.1 }],
    board: [['shutter', 0, 0, 0.12, 0, 0.92], ['spool', -0.7, 0.35, 0.6, 1.2, 1.5], ['spool', 0.5, 0.35, 0.6, 0.6, 1.5]],
    cover: { model: 'shutter', size: 1 },
  },
  // The side the stones hit. The west windows are gone and the paper of the whole office is still settling.
  6: {
    walls: [[['scree', 0, -0.1, 0.1, 0.4, 0.42]], [['sheet', 0, 0.02, 0.3, 0.5], ['sheet', 0.4, 0.03, 0.5, 1.3], ['paper', -0.3, 0.02, 0.6, 0.2]], [['brick', 0, 0.05, 0.2, 0.3, 1.6], ['brick', 0.3, 0.05, 0.4, 1.3, 1.6], ['plaster', -0.3, 0.04, 0.3, 0.7, 1.7]], [['scree', 0.1, -0.12, 0, 2, 0.36], ['chair', 0.5, 0.2, 0.4, 1.2, 1, 1.5]]],
    board: [['door', -1.1, 0.9, 0.2, 0, 1.05, 0.5], ['plaster', 0.4, 1.2, 0.2, 0.3, 4], ['scree', 0, -0.1, 0.9, 0, 0.5]],
  },
  // Where the standards are sewn. The cloth hangs from the ceiling and over the glass, so the whole floor is red.
  5: {
    walls: [[['table', 0, 0, 0.1], ['shawl', 0, 0.86, 0.1, 0.4, 1.1]], [['flag', 0, 0, 0]], [['spool', -0.2, 0.25, 0, 1.2], ['spool', 0.4, 0.25, 0.1, 0.8]]],
    hang: [{ model: 'flag', up: 0, size: 0.8 }],
    board: [['curtain', 0, 1.32, 0.16, 0, 0.36], ['spool', -0.8, 0.3, 0.7, 0.4, 1.4], ['table', 0.6, 0, 0.8, 0]],
    cover: { model: 'curtain', size: 0.34, down: 0.2 },
  },
  // Stores. Sacks and cases to shoulder height along every wall.
  4: {
    walls: [[['crate', -0.4, 0, 0, 0.1, 1.4], ['crate', 0.4, 0, 0, 0.2, 1.4], ['crate', 0, 0.7, 0, 0.15, 1.4]], [['bag', -0.3, 0, 0, 0.2, 1.5], ['bag', 0.25, 0, 0.05, 0.6, 1.5], ['bag', 0, 0.6, 0, 0.4, 1.4]], [['cooler', 0, 0, 0, 0.1], ['can', 0.5, 0, 0], ['can', 0.7, 0, 0.1]], [['cart', 0, 0, 0.2, 1.57, 0.8]]],
    board: [-0.9, 0, 0.9].flatMap((x, i) => [0, 1, 2].map((k): Item => ['crate', x + 0.06 * k, 0.72 * k, 0.45, 0.08 * (i - k), 1.65])),
    cover: { model: 'crate', size: 1.7, down: 1 },
  },
  // Their hospital, next to the way out. Low beds, a wheelchair, and sheets hung as screens.
  3: {
    walls: [[['litter', 0, 0.3, 0.1, 1.57], ['aid', 0.8, 0, 0], ['sheet', -0.8, 1.1, 0.2, 1.57, 0.9]], [['wheelchair', 0, 0, 0.1]], [['litter', 0, 0.3, 0.1, 1.57], ['bucket', -0.8, 0, 0.1]], [['table', 0, 0, 0], ['tray', 0, 0.86, 0], ['bottle', 0.3, 0.86, 0.05]]],
    board: [['sheet', -0.05, 1.35, 0.14, 0, 1.35], ['litter', 0, 0.3, 0.8, 0], ['aid', 1.1, 0, 0.7, 0.3], ['wheelchair', -1.5, 0, 0.7, 0.4]],
  },
  // The Guild's own work: shores against the ceiling, saws, and the dust of the columns.
  2: {
    walls: [[['pole', 0, 0, 0.2, 0, 1.1], ['plank', 0, 0.05, 0.5, 0.3, 1.2]], [['tools', 0, 0, 0.2], ['bucket', 0.4, 0, 0.1], ['broom', -0.4, 0, 0]], [['pole', -0.3, 0, 0.2, 0, 1.1], ['pole', 0.5, 0, 0.3, 0, 1.1]], [['plank', 0, 0.08, 0.2, 1.4, 1.3], ['plank', 0.1, 0.16, 0.2, 1.5, 1.3], ['plank', 0, 0.24, 0.2, 1.3, 1.3]]],
    board: [['pole', -1.2, 0, 0.3, 0, 1.15], ['pole', -0.4, 0, 0.35, 0, 1.15], ['pole', 0.4, 0, 0.3, 0, 1.15], ['pole', 1.2, 0, 0.35, 0, 1.15], ['plank', 0, 1.2, 0.4, 1.57, 1.7], ['plank', 0, 1.9, 0.4, 1.61, 1.7], ['tools', 0.2, 0, 0.8]],
  },
};
/** Which collapse takes which floors. */
const gone = (level: number) => (level >= 9 ? 3 : level >= 7 ? 4 : level === 6 ? 5 : 6);

/** The whiteboard at each crossing: 1.85 m from the middle of it, facing back at the stairs. */
const BOARD = { x: 141.7, z: 64.99, yaw: 5.651 };

/** Dresses the floors that somebody is on, and nothing else. */
export function floors(f: Frame) {
  const near = new Set<number>();
  for (const p of f.s.players) for (let n = 2; n <= 10; n++) if (p.position[1] > levels[n - 1] - 1.2 && p.position[1] < levels[n - 1] + 4.4) near.add(n);
  for (const n of near) {
    const look = looks[n],
      at = places[n];
    if (!look || !at || f.has('kellam/fall/' + gone(n))) continue;
    for (const [i, [x, y, z, yaw]] of at.spots.entries())
      for (const [k, [model, side, up, out, turn = 0, size = 1, tilt = 0]] of look.walls[i % look.walls.length].entries())
        // The spot is standing room. Its things go half a metre back, against the wall.
        f.put('floor' + n + '/' + i + '/' + k, model, f.at([x, y, z], side, up, 0.42 - out, yaw), { yaw: yaw + turn, size, pitch: tilt });
    for (const [k, [model, side, up, out, turn = 0, size = 1, tilt = 0]] of (look.board ?? []).entries())
      f.put('board' + n + '/' + k, model, f.at([BOARD.x, levels[n - 1], BOARD.z], side, up, -out, BOARD.yaw), { yaw: BOARD.yaw + turn, size, pitch: tilt });
    if (look.hang)
      for (const [i, [x, y, z, yaw]] of at.hang.entries()) {
        const h = look.hang[i % look.hang.length];
        f.put('hang' + n + '/' + i, h.model, [x, y + h.up, z], { yaw: yaw + (h.turn ?? 0) + (i % 2) * 1.57, size: h.size, pitch: h.tilt, roll: 0.03 * Math.sin(f.t * 1.3 + i) });
      }
    const from = light[n];
    if (look.cover)
      for (const [i, [x, y, z, yaw]] of at.windows.entries()) {
        if (from !== undefined && Math.cos(Math.atan2(x - 143, z - 61) - from) > 0.86) continue;
        const inward = Math.atan2(x - 143, z - 61),
          p = f.at([x - 0.22 * Math.sin(inward), y - (look.cover.down ?? 0), z - 0.22 * Math.cos(inward)]);
        if (look.cover.model === 'plank') for (const k of [-1, 0, 1]) f.put('cover' + n + '/' + i + k, 'plank', f.at(p, 0, 0.5 * k), { yaw: yaw + 1.57, size: look.cover.size, roll: 0.08 * Math.sin(i * 3 + k * 5) });
        else f.put('cover' + n + '/' + i, look.cover.model, p, { yaw, size: look.cover.size, pitch: look.cover.pitch });
      }
    if (n === 6)
      for (let i = 0; i < 10; i++) {
        const t = (i * 0.83 + f.t * 0.6) % 6,
          [x, y, z] = at.hang[i % at.hang.length];
        f.put('blown' + i, 'leaf', [x + 1.2 * Math.sin(i * 9 + t), y + 2.3 - 0.38 * t, z + 0.9 * t - 2], { pitch: 2 * t + i, roll: t, yaw: i });
      }
  }
}
