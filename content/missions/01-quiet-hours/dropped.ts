import type { Block, Piece } from '../../../src/shared/course.ts';
import type { Vec3, VehicleId } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { court, front4, LANE, MOUTH } from './places.ts';

// What lies on the way of the run and after it. Every few metres something that tells what has just happened, and people have to
// go around it. It is put there when the big moment begins: until then everybody is in the court and nobody can see the car park.
// The small things come from the kit of Arba (tools/city/heroes/arba-run, written by tools/missions/m1/dropped.ts from THINGS).
type C = MissionContext;

/** Cars that wanted to leave. They are locked and stay where they are. */
export const CARS: Record<'pole' | 'stone' | 'hazard' | 'outA' | 'outB' | 'far', { kind: VehicleId; at: [x: number, z: number]; yaw: number; health?: number }> = {
  // Across the lane, with its nose in a post of the carport and its horn stuck. The way goes round behind it.
  pole: { kind: 'sedan', at: [3589.1, -339.6], yaw: -Math.PI / 2, health: 90 },
  // A stone has come through the windscreen.
  stone: { kind: 'suburban', at: [3582.6, -331.4], yaw: 0.4, health: 60 },
  // Engine and lamps on, hazard lights on, nobody in it.
  hazard: { kind: 'sedan', at: [3581.4, -349.4], yaw: -0.95 },
  // Half out of their spaces.
  outA: { kind: 'pickup', at: [3599, -349.6], yaw: 1.26 },
  outB: { kind: 'suburban', at: [3597.4, -358.2], yaw: 2.2 },
  far: { kind: 'sedan', at: [3603.4, -364.6], yaw: 0.5 },
};
/** A place on a car: metres to its right, up, and towards its nose. */
export function onCar(id: keyof typeof CARS, right: number, up: number, fore: number): Vec3 {
  const { at, yaw } = CARS[id];
  return [at[0] - Math.sin(yaw) * fore + Math.cos(yaw) * right, GROUND + up, at[1] - Math.cos(yaw) * fore - Math.sin(yaw) * right];
}
/** The car park, roughly. It falls 0.6 m over its length. */
export const GROUND = -32.2;
/** Where somebody tries to start the pickup: beside its door. */
export const STARTER: Vec3 = onCar('outA', -1.35, 0, 0.5);
/** Where the water comes out of the ground when the wing has fallen. */
export const PIPE: Vec3 = court(6.5, MOUTH - 3.2, -0.6);

/** From the kit of Arba: name, x, z, turn. `up` lifts it, `size` scales it, `lie` tips it over. */
export interface Thing { name: string; at: [x: number, z: number]; turn: number; up?: number; /** Its height in the world, for what hangs. */ y?: number; size?: number; lie?: number; depth: 0 | 1 | 2 }
const thing = (name: string, x: number, z: number, turn: number, depth: 0 | 1 | 2, rest: Partial<Thing> = {}): Thing => ({ name, at: [x, z], turn, depth, ...rest });
const inside = (name: string, a: number, c: number, turn: number, depth: 0 | 1 | 2, rest: Partial<Thing> = {}): Thing => { const [x, , z] = court(a, c); return thing(name, x, z, turn, depth, rest); };
export const THINGS: Thing[] = [
  // The passage: they came through here a minute ago.
  inside('exit_sign', LANE, MOUTH + 0.35, -0.8, 1, { up: 2.55 }),
  inside('exit_sign', LANE + 0.2, -0.75, -0.8, 1, { up: 2.45, lie: 0.35 }),
  inside('sneakers_a', LANE + 0.7, -4.2, 1.1, 2), inside('shirt_dropped', LANE - 0.7, -6.4, 0.3, 1), inside('papers_floor', LANE + 0.2, -9.8, 1.9, 1), inside('backpack_slump', LANE + 0.85, -11.6, 2.4, 1),
  // Out of the door, under the windows.
  inside('glass_floor', LANE - 3.4, MOUTH - 0.9, -0.8, 1), inside('glass_floor', LANE + 4.6, MOUTH - 1, -0.8, 1), inside('glass_few', LANE - 6.2, MOUTH - 1.4, 0.4, 1),
  inside('basket_full', LANE - 1.9, MOUTH - 1.7, 0.6, 1, { lie: 1.2, up: 0.2 }), inside('clothes_a', LANE - 2.7, MOUTH - 2.6, 1.7, 1), inside('towel_dropped', LANE - 1.6, MOUTH - 3.2, 0.2, 1), inside('sneakers_b', LANE + 1.7, MOUTH - 2.2, 2.5, 2),
  // Thrown from a balcony: what one lands on, or what one could not leave.
  inside('mattress_flat', LANE + 5.2, MOUTH - 4.1, 0.9, 0), inside('duvet_thrown', LANE + 4.4, MOUTH - 4.9, 2.2, 1, { up: -0.06 }), inside('pillow_head', LANE + 3.4, MOUTH - 3.4, 0.5, 1), inside('pillow_full', LANE + 6.6, MOUTH - 5.4, 1.4, 1),
  // Along the way. Left of the car on its post one gets through.
  thing('vintage_suitcase', 3586.2, -327.4, 0.7, 1), thing('clothes_b', 3585.4, -328.2, 2.1, 1), thing('folded_stack', 3586.9, -328.6, 1.2, 2),
  // A pushchair on its side, and the shopping that was in it. Nobody is in it: the child is further on, in somebody's arms.
  thing('pushchair', 3586.6, -334.4, 2.2, 0, { lie: 1.45, up: 0.25 }), thing('shopping_cart', 3595.2, -363.2, 0.7, 0), thing('cereal_1', 3587.4, -335.2, 0.4, 2), thing('can_2', 3587.9, -334.1, 0, 2), thing('bottle_water', 3585.8, -335.6, 1, 2), thing('carton_eggs', 3587, -336, 2, 2),
  thing('pizza_box', 3583.9, -340.6, 0.4, 1), thing('pizza_box', 3584.4, -341.2, 1.3, 1), thing('pizza_box', 3583.6, -341.8, 2.4, 1, { lie: 0.5, up: 0.08 }), thing('parcel_big', 3585.6, -342.6, 0.9, 1),
  thing('bike_blue', 3580.8, -344.2, 0.6, 0, { lie: 1.42, up: 0.18 }), thing('headset', 3582.2, -345, 0.3, 2),
  thing('sneakers_c', 3587.8, -346.6, 0.9, 2), thing('laptop', 3589.6, -348.2, 2.6, 2), thing('backpack_slump', 3590.4, -348.7, 0.4, 1), thing('papers_floor', 3591.2, -349.6, 0.8, 1), thing('binder_notebook', 3589, -349.4, 1.7, 2),
  thing('blanket_sofa', 3584.6, -353.2, 2, 1), thing('rubber_duck_toy', 3585.7, -352.6, 0.5, 2), thing('vintage_suitcase', 3590.8, -355.4, 2.3, 1, { lie: 1.5, up: 0.16 }), thing('clothes_a', 3591.7, -356.4, 0.2, 1),
  // Before the shutter: what they carried as far as this.
  thing('cardboard_box_01', 3582.2, -361.8, 0.5, 1), thing('cardboard_box_01', 3581.6, -362.4, 1.2, 1), thing('books_pile', 3582.8, -362.6, 0.4, 2), thing('potted_plant_02', 3580.9, -361.6, 0, 1), thing('sneakers_a', 3588.2, -360.6, 2, 2),
  // On to the truck. Somebody has let themselves down from the first floor.
  thing('bedsheet_hung', 3593.15, -374.75, 3.93, 0, { y: -27.67 }),
  thing('hand_truck', 3596.4, -367.8, 1.1, 0, { lie: 1.4, up: 0.3 }), thing('parcel_small', 3597.4, -368.7, 0.2, 1), thing('parcel_big', 3598.1, -367.4, 1.8, 1), thing('metal_toolbox', 3611.8, -376.8, 0.6, 1), thing('adjustable_wrench', 3612.5, -376.1, 1.2, 2), thing('trashbag', 3604.4, -374.6, 0.4, 1), thing('trashbag', 3605.2, -375.3, 2, 1),
];
/** What is large enough to run into: half sizes along x, up and z before turning. One can jump all of it. */
const SOLID: [x: number, z: number, turn: number, half: Vec3][] = [
  [3586.6, -334.4, 2.2, [0.5, 0.26, 0.45]],
  [3595.2, -363.2, 0.7, [0.3, 0.5, 0.5]],
  [3580.8, -344.2, 0.6, [0.5, 0.2, 0.85]],
  [3582, -362.1, 0.8, [0.5, 0.17, 0.45]],
  [3597.2, -368, 1.1, [0.7, 0.18, 0.4]],
];
const DEEP = 60;
/** They wait under the ground until somebody needs them, and are there within two ticks. */
export const things: Piece = {
  id: 'things',
  at: [3586, GROUND - DEEP, -345],
  yaw: 0,
  blocks: SOLID.map(([x, z, yaw, half]): Block => ({ at: [x - 3586, half[1], z + 345], half, yaw, look: 'none' })),
  keys: [{ t: 0.05, move: [0, DEEP, 0], ease: 'linear' }],
  cues: [],
};

/** Once. For whoever begins in a later act as well. */
export function dress(c: C) {
  if (!mark(c, 'dressed')) return;
  const { world, s } = host(c);
  for (const [id, { kind, at, yaw, health }] of Object.entries(CARS)) {
    c.act({ vehicle: kind, at: [at[0], world.groundHeight(at[0], at[1], GROUND + 0.7), at[1]], yaw, tag: 'left/' + id });
    const car = s.vehicles[s.vehicles.length - 1];
    car.held = 0;
    if (health) car.health = health;
  }
  // Its rider lies somewhere. It lets nobody come close, unless somebody is patient or quick.
  c.act({ vehicle: 'horse', at: [HORSE[0][0], world.groundHeight(HORSE[0][0], HORSE[0][2], GROUND + 0.7), HORSE[0][2]], yaw: 0.3, tag: 'loose' });
  c.act({ piece: 'things', do: 'start', in: 0 });
  c.act({ person: 'starter', kind: 'neighbour', at: STARTER, hideAt: front4(3, -6) });
  c.act({ signal: 'run/dressed' });
}
const HORSE: Vec3[] = [[3575.4, GROUND, -346], [3578.6, GROUND, -356.2], [3573.4, GROUND, -333.6], [3584.4, GROUND, -357.4]];
/** The loose horse goes to the next of its places when somebody comes within eight metres, or when something blows up. */
export function shy(c: C) {
  const horse = c.vehicle('loose');
  if (!horse || !(horse.health > 0) || horse.occupants.length) {
    if (horse?.route) delete horse.route;
    return;
  }
  const { counters } = c,
    far = (p: readonly number[]) => Math.hypot(p[0] - horse.position[0], p[2] - horse.position[2]),
    close = c.players.some((p) => p.health > 0 && p.vehicle === null && p.stance !== 'crouch' && far(p.position) < 8);
  if (horse.route && far(horse.route[0]) < 5) {
    delete horse.route;
    counters['horse/rests'] = c.tick;
  }
  if (!horse.route && close && c.tick - (counters['horse/rests'] ?? -999) > 45) {
    // Away from whoever is nearest, and never through them.
    const p = c.nearest([...horse.position])!,
      to = HORSE.filter((q) => far(q) > 6).sort((a, b) => Math.hypot(b[0] - p.position[0], b[2] - p.position[2]) - Math.hypot(a[0] - p.position[0], a[2] - p.position[2]))[0];
    horse.route = [to];
    horse.waypoint = 0;
    horse.cruise = 7.5;
    if (since(c, 'horse/said') < 0 || c.tick - counters['horse/said'] > 150) {
      counters['horse/said'] = c.tick;
      c.act({ signal: 'run/horse' });
    }
  }
}
