import type { ClientContext } from '../../../core/context.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import { stagePoint } from '../../../../../content/missions/08-command-performance/machines.ts';
import { BILL } from '../../missions/08.ts';
import type { Place } from '../actor.ts';
import type { Scene } from '../film.ts';

const world: Place = { origin: [0, 0, 0], yaw: 0 };
const HOUSE: Vec3 = [147, -30.5, 258];

/** January 4. A bill on a bridge with your faces on it, and what it advertises. */
export const playbill: Scene = {
  place: world, name: 'Command Performance', control: 13.4, home: [11.7, 13.4], facing: [-1.42, 0.03],
  shots: [
    // Four painted faces in torchlight. Then what stands behind them, on the water, every window lit.
    { at: 0, eye: [[0, [92.4, -33.45, 268.85]], [4.6, [92.1, -33.36, 268.75]]], look: [[0, BILL], [2.2, BILL], [4.6, [97, -33.05, 268.6]]], lens: [[0, 38], [4.6, 34]], focus: [[0, BILL], [2.2, BILL], [3.3, HOUSE]], range: 1.2, spread: 2.2, hand: 1.1 },
    // From behind: four people in your clothes run down to the footlights and kneel, and sixty men laugh at them.
    { at: 4.6, eye: [[4.6, stagePoint(2.5, -0.9, 1.15)], [9.6, stagePoint(2.2, -0.2, 1.0)]], look: [[4.6, stagePoint(-0.9, 5, 0.9)], [9.6, stagePoint(0.2, 6, 0.85)]], lens: [[4.6, 40], [9.6, 33]], hand: 1.3 },
    // And you, on the bank, hearing it.
    { at: 9.6, eye: [[9.6, [79.8, -33.1, 271.4]], [13.4, [80.8, -33, 270.6]]], look: [[9.6, [100, -33, 266.6]], [13.4, [100, -33.2, 266.8]]], lens: [[9.6, 40], [13.4, 50]], hand: 1.4 },
  ],
  grade: { stops: -0.15, contrast: 1.26, vignette: 0.44 },
};

let riding: ClientContext | null = null;
/** The bus as it is drawn in this frame, between two ticks, so that nothing in it shakes. */
function aboard(): Place {
  const now = riding?.snapshot?.vehicles.filter((v) => v.kind === 'bus' && v.health > 0).at(-1);
  if (!riding || !now) return { origin: [142, -36, 324], yaw: 1.6 };
  const was = riding.previous?.vehicles.find((v) => v.id === now.id) ?? now, k = riding.alpha;
  const turn = ([x, y, z, w]: readonly number[]) => Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x)), a = turn(was.rotation), b = turn(now.rotation);
  return { origin: [0, 1, 2].map((i) => was.position[i] + (now.position[i] - was.position[i]) * k) as Vec3, yaw: a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k };
}

/** On the way home, in one take: the fire in the window, whoever has the script, and its last page. All of it in the frame of the bus. */
export const page: Scene = {
  // The film asks for the place once. This one is read again in every frame, because the bus moves.
  place: (ctx) => { riding = ctx; return { get origin() { return aboard().origin; }, get yaw() { return aboard().yaw; } }; },
  // It goes dark on the page while the bus still rolls, and stays dark.
  control: Infinity, home: [Infinity, Infinity], black: 13, facing: [1.6, 0],
  shots: [
    { at: 0,
      eye: [[0, [-0.42, 1.72, -2.75]], [5, [-0.3, 1.66, -2.7]], [8, [0.1, 1.95, -2.57]], [14, [0.16, 1.92, -2.54]]],
      look: [[0, [6, 1.9, -1.2]], [3.2, [6, 1.85, -0.9]], [5.4, [0.95, 1.5, -2.3]], [7.6, [0.93, 1.27, -2.7]], [14, [0.93, 1.27, -2.7]]],
      lens: [[0, 36], [5, 30], [8, 27], [14, 24]], hand: 1.5 },
  ],
  grade: { stops: -0.1, contrast: 1.2, saturation: 0.86, vignette: 0.42 },
  dress(_root, ctx) { riding = ctx; return { update() {}, dispose() { riding = null; } }; },
};
