import type { Panic } from '../../../src/client/stage/panic.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { court } from '../../../content/missions/01-quiet-hours/places.ts';
import { WAYS } from '../../../content/missions/01-quiet-hours/crowd.ts';
// panic.ts in a real place: the car park of mission 1, on the ways its author keeps clear. For panic-walls.ts only, no mission shows it.
const up = (w: readonly (readonly number[])[]): Vec3[] => w.map(([x, z]) => [x, -32.2, z]), ways = [up(WAYS.main), up(WAYS.left)];
export const plan: Panic = {
  seed: 3, from: court(9, 3, 0), wide: 1.2, ways, end: { at: [3611, -32.2, -366.9], radius: 3.4 },
  people: Array.from({ length: 24 }, (_, i) => { const w = ways[i % 2], [a, b] = [w[0], w[1]], k = ((i * 5) % 8) / 8; return { id: 'c' + i, at: [a[0] + (b[0] - a[0]) * k, a[1], a[2] + (b[2] - a[2]) * k] as Vec3, as: i % 8 === 3 ? 'old' as const : i % 11 === 5 ? 'child' as const : undefined }; }),
};
