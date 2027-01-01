import type { Block, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { court, HALL } from './places.ts';

// The two gates one shuts oneself: two steel leaves each, which hang on a rail and stand beside the opening until somebody pushes them to. Until 1 January there were none. The chain
// hung in the air six metres before a hole as wide as a lorry, the weights lay in a row one steps over, and the blind player walked out through the gate he had just chained.
export type Gate = 'rack' | 'chain';
interface Hole { /** The middle of it, and half its width. */ x: number; half: number; z: number; high: number }
/** Measured in the compiled building. Both gates are on the side of the court, so whoever pushes from outside pushes against what stands before them. */
export const HOLES: Record<Gate, Hole> = { chain: { x: 2.4, half: 2.4, z: -39.56, high: 4.28 }, /** Clear of the steel handles of the folded stand, which reach to 25.87. */ rack: { x: 0.05, half: 1.16, z: 25.79, high: 2.62 } };
/** Seconds until the leaves are shut, and until they are open again when they are forced. */
export const SHUTS = 1.4, FORCED = 1.1;
const SKIN = 0.03, names = Object.keys(HOLES) as Gate[], ends = [-1, 1] as const;
const along = (d: number): Vec3 => { const a = court(0, 0, 0), b = court(d, 0, 0); return [b[0] - a[0], 0, b[2] - a[2]]; };
export const leaf = (g: Gate, side: number) => `${g}Leaf${side < 0 ? 'West' : 'East'}`;
function one(g: Gate, side: -1 | 1): Piece {
  const { x, half, z, high } = HOLES[g], w = half / 2, way = along(-side * half), part = (k: number) => way.map((v) => v * k) as Vec3;
  const bar = (at: Vec3, halfs: Vec3): Block => ({ at, half: halfs, surface: 'metal', look: 'steel' });
  return {
    id: leaf(g, side), at: court(x + side * (half + w), -0.05, z), yaw: HALL, whole: true, gentle: true,
    blocks: [
      { at: [0, high / 2 + 0.02, 0], half: [w - 0.01, high / 2 - 0.02, SKIN / 2], surface: 'metal', look: 'plate' },
      ...[0.1, high * 0.36, high * 0.68, high - 0.08].map((y) => bar([0, y, 0], [w - 0.01, 0.055, SKIN])), ...ends.map((s) => bar([s * (w - 0.06), high / 2 + 0.02, 0], [0.05, high / 2 - 0.02, SKIN])),
    ],
    // It sticks, runs, and knocks against the other one.
    keys: [{ t: 0.15 }, { t: 0.4, move: part(0.08), ease: 'fall' }, { t: SHUTS, move: way, ease: 'stop' }],
    cues: [{ t: 0.15, what: 'creak', at: [0, 1.2, 0], energy: 0.3, dust: 0 }, { t: SHUTS, what: 'hit', at: [-side * w, 1.2, 0], energy: 0.3, dust: 0.08 }],
    then: {
      keys: [{ t: 0.1, move: part(0.96), ease: 'slam' }, { t: 0.45, move: part(0.97) }, { t: FORCED, move: [0, 0, 0], ease: 'slam' }],
      cues: [{ t: 0.1, what: 'hit', at: [-side * w, 1.2, 0], energy: 0.7, dust: 0.25 }, { t: FORCED, what: 'hit', at: [side * w, 1.2, 0], energy: 0.5, dust: 0.15 }],
    },
  };
}
/** The rails they hang on. */
const rails: Piece = {
  id: 'gateRails', at: court(0, 0, 0), yaw: HALL, keys: [],
  blocks: names.map((g) => { const { x, half, z, high } = HOLES[g]; return { at: [x, high + 0.02, z], half: [half * 2 + 0.12, 0.05, 0.045], surface: 'metal', look: 'steel' } satisfies Block; }),
};
export const SHUTTERS: Piece[] = [rails, ...names.flatMap((g) => ends.map((s) => one(g, s)))];
export const leaves = (g: Gate) => ends.map((s) => leaf(g, s));
