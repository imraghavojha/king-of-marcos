import type { Vec3 } from '../../../../shared/types.ts';
import { stagePoint } from '../../../../../content/missions/08-command-performance/machines.ts';
import { BILL } from '../../missions/08.ts';
import type { Place } from '../actor.ts';
import type { Scene, SetPiece } from '../film.ts';
import { aboard, bus } from '../compose.ts';
import { carriage } from '../../missions/08.ts';
import { vehicles } from '../../../vehicles/api.ts';
import type { Car } from '../../../vehicles/car.ts';

const world: Place = { origin: [0, 0, 0], yaw: 0 };
const HOUSE: Vec3 = [147, -30.5, 258];

/** January 4. A bill on a bridge with your faces on it, and what it advertises. */
export const playbill: Scene = {
  place: world, name: 'Command Performance', control: 12, home: [10.3, 12], facing: [-1.42, 0.03],
  shots: [
    // Four painted faces in torchlight. Then what stands behind them, on the water, every window lit.
    { at: 0, eye: [[0, [92.4, -33.45, 268.85]], [3.2, [92.1, -33.36, 268.75]]], look: [[0, BILL], [0.9, BILL], [3.2, [97, -33.05, 268.6]]], lens: [[0, 38], [3.2, 34]], focus: [[0, BILL], [0.9, BILL], [1.7, HOUSE]], range: 1.2, spread: 2.2, hand: 1.1 },
    // From behind: four people in your clothes run down to the footlights and kneel, and sixty men laugh at them.
    // It ends on a candle in a hole in the floor, and somebody who turns a page too early.
    { at: 3.2, eye: [[3.2, stagePoint(2.5, -0.9, 1.15)], [8.2, stagePoint(2.2, -0.2, 1.0)]], look: [[3.2, stagePoint(-0.9, 5, 0.9)], [5.8, stagePoint(-0.2, 5.4, 0.7)], [8.2, stagePoint(0, 4.5, 0.2)]], lens: [[3.2, 40], [8.2, 33]], hand: 1.3 },
    // And you, on the bank, hearing it.
    { at: 8.2, eye: [[8.2, [79.8, -33.1, 271.4]], [12, [80.8, -33, 270.6]]], look: [[8.2, [100, -33, 266.6]], [12, [100, -33.2, 266.8]]], lens: [[8.2, 40], [12, 50]], hand: 1.4 },
  ],
  grade: { stops: -0.15, contrast: 1.26, vignette: 0.44 },
};

/** The buses whose lamps are held off. */
const dark = new Set<Car>();
/** Somebody has left a bag on that seat. It stands on her knees now, and she reads over it: under her chin, and clear of the seat in front. */
const onTheBag = (): SetPiece => ({
  // The bars of the emergency windows are of the same glass as the tail lights and glow with them, across the whole picture. So the bus drives without its own lamps
  // here; what shines on the road is the stage's. `engine` is what its lamps ask, and it is worked out anew for every picture, so it is held.
  update() { for (const car of vehicles.cars.values()) if (car.kind === 'bus' && !dark.has(car)) { dark.add(car); Object.defineProperty(car, 'engine', { get: () => false, set() {}, configurable: true, enumerable: true }); } },
  end() { for (const car of dark) Object.defineProperty(car, 'engine', { value: false, writable: true, configurable: true, enumerable: true }); dark.clear(); },
  staged(f) {
    const on = carriage(f), note = (key: string) => f.notes.find((n) => n.key === key), leaf = note('page'), reader = note('person:cast1'); if (!on || !leaf) return;
    leaf.position = on.at(0.985, 1.6, -1.99); leaf.pitch = -0.7;
    if (reader) { reader.leftHand = on.at(0.825, 1.545, -1.93); reader.rightHand = on.at(1.145, 1.545, -1.93); }
  },
});

/** On the way home, in one take: the fire in the window, whoever has the script, and its last page. All of it in the frame of the bus. */
export const page: Scene = {
  place: (ctx) => aboard(ctx, bus, { origin: [142, -36, 324], yaw: 1.6 }),
  // It goes dark on the page while the bus still rolls, and stays dark.
  // Whoever plays sits in front of her, with everything he has on his back. The lens is where he is.
  unseen: true, control: Infinity, home: [Infinity, Infinity], black: 13, facing: [1.6, 0],
  shots: [
    { at: 0,
      // In the middle of the aisle: the grab rail of the seat across it ends at x -0.34, and the lens stood in it.
      eye: [[0, [-0.2, 1.72, -2.24]], [5, [-0.2, 1.68, -2.19]], [8, [0.1, 2.11, -1.95]], [14, [0.18, 2.08, -1.93]]],
      look: [[0, [6, 1.9, -1.2]], [3.2, [6, 1.85, -0.9]], [5.4, [1, 1.73, -1.79]], [7.6, [0.985, 1.61, -1.97]], [14, [0.985, 1.61, -1.97]]],
      lens: [[0, 36], [5, 30], [8, 27], [14, 24]], hand: 1.5 },
  ],
  dress: onTheBag,
  grade: { stops: -0.1, contrast: 1.2, saturation: 0.86, vignette: 0.42 },
};
