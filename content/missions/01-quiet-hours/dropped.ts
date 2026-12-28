import type { Block, Piece } from '../../../src/shared/course.ts';
import type { Vec3, VehicleId } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { anim } from '../../../src/sim/state.ts';
import { lines } from './lines.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { gone, IN, OUT } from './crowd.ts';
import { court, front4, LANE, MOUTH, WAYS } from './places.ts';
import { begin, crossings, galloping, search } from './riders.ts';

// What lies on the way of the run and after it. Every few metres something that tells what has just happened, and people have to
// go around it. It is put there when the big moment begins: until then everybody is in the court and nobody can see the car park.
// The small things come from the kit of Arba (tools/city/heroes/arba-run, written by tools/missions/m1/dropped.ts from THINGS).
type C = MissionContext;

/** Cars that wanted to leave. They are locked and stay where they are. */
export const CARS: Record<'pole' | 'stone' | 'hazard' | 'outA' | 'outB' | 'far' | 'police', { kind: VehicleId; at: [x: number, z: number]; yaw: number; health?: number; /** Height of the ground it stands on. The car park falls: with one number for all of them the lamps, the stone and the arrows hung up to 0.4 m beside their car. */ y: number }> = {
  // Across the lane, with its nose in a post of the carport and its horn stuck. The way goes round behind it.
  pole: { kind: 'sedan', at: [3589.1, -339.6], y: -32.087, yaw: -Math.PI / 2, health: 90 },
  // A stone has come through the windscreen.
  stone: { kind: 'suburban', at: [3582.6, -331.4], y: -31.76, yaw: 0.4, health: 60 },
  // Engine and lamps on, hazard lights on, nobody in it.
  hazard: { kind: 'sedan', at: [3583.6, -349.2], y: -32.328, yaw: -0.95 },
  // Half out of their spaces.
  outA: { kind: 'pickup', at: [3599, -349.6], y: -32.412, yaw: 1.26 },
  outB: { kind: 'suburban', at: [3597.4, -358.2], y: -32.428, yaw: 2.2 },
  // It came too late for anybody. Beside the shutter: whoever runs there has red and blue on the wet ground before him all the way, and it stands clear of the way in.
  police: { kind: 'sedan', at: [3578.4, -357.7], y: -32.328, yaw: 2.33 },
  far: { kind: 'sedan', at: [3615.4, -351.6], y: -32.609, yaw: 0.5 },
};
/** A place on a car: metres to its right, up, and towards its nose. */
export function onCar(id: keyof typeof CARS, right: number, up: number, fore: number): Vec3 {
  const { at, yaw, y } = CARS[id];
  return [at[0] - Math.sin(yaw) * fore + Math.cos(yaw) * right, y + up, at[1] - Math.cos(yaw) * fore - Math.sin(yaw) * right];
}
/** The car park, roughly. It falls 0.6 m over its length. */
export const GROUND = -32.2;
/** Where somebody tries to start the car with the hazard lights: beside its door. */
export const STARTER: Vec3 = onCar('hazard', -1.3, 0, 0.4);
/** The foot of the cold lamp: x and z. */
export const CONE: [number, number] = [3589.8, -345.4];
/** Two who hammer on the shutter, at its two ends: whoever runs there never covers them with their own back. */
export const BANG: Vec3[] = [front4(-1, -5), front4(-1.05, 0.9)];
/** Somebody who got theirs to run drives off without looking back, and as far as the torches at the edge. */
// Pull out between the coupe and the pole, then turn up the empty aisle.
// The old start put the front corner of the car through the coupe's bonnet.
export const DEPARTURE: Vec3 = [3604.5, GROUND, -370.95];
export const GETAWAY: Vec3[] = [[3625, GROUND, -365.5], [3627, GROUND, -352], [3624, GROUND, -336]];
export const DEPARTURE_YAW = Math.atan2(DEPARTURE[0] - GETAWAY[0][0], DEPARTURE[2] - GETAWAY[0][2]);
/** Where the water comes out of the ground when the wing has fallen. */
export const PIPE: Vec3 = court(6.5, MOUTH - 3.2, -0.6);

/** From the kit of Arba: name, x, z, turn. `up` lifts it, `size` scales it, `lie` and `side` tip it over. */
export interface Thing { name: string; at: [x: number, z: number]; turn: number; up?: number; /** Its height in the world, for what hangs. */ y?: number; size?: number; /** Tips it onto its back. */ lie?: number; /** Lays it on its side, for what is long and narrow. */ side?: number; /** For what is white in the kit and takes a colour: bags, bedding, towels. */ tint?: string; depth: 0 | 1 | 2 }
const thing = (name: string, x: number, z: number, turn: number, depth: 0 | 1 | 2, rest: Partial<Thing> = {}): Thing => ({ name, at: [x, z], turn, depth, ...rest });
const inside = (name: string, a: number, c: number, turn: number, depth: 0 | 1 | 2, rest: Partial<Thing> = {}): Thing => { const [x, , z] = court(a, c); return thing(name, x, z, turn, depth, rest); };
export const THINGS: Thing[] = [
  // The passage: they came through here a minute ago.
  inside('exit_sign', LANE, MOUTH + 0.35, -0.8, 1, { y: -28.92 }),
  inside('exit_sign', LANE + 0.2, -0.75, -0.8, 1, { y: -28.82, lie: 0.35 }),
  inside('sneakers_a', LANE + 0.7, -4.2, 1.1, 2), inside('shirt_dropped', LANE - 0.7, -6.4, 0.3, 1), inside('papers_floor', LANE + 0.2, -9.8, 1.9, 1), inside('backpack_slump', LANE + 0.85, -11.6, 2.4, 1, { tint: '#6e3b2f' }),
  // Out of the door, under the windows: glass, and what came off the house with the first stones.
  inside('glass_floor', LANE - 3.4, MOUTH - 0.9, -0.8, 1), inside('glass_floor', LANE + 4.6, MOUTH - 1, -0.8, 1), inside('glass_few', LANE - 6.2, MOUTH - 1.4, 0.4, 1),
  inside('basket_full', LANE - 1.9, MOUTH - 1.7, 0.6, 1, { lie: 1.2 }), inside('clothes_a', LANE - 2.7, MOUTH - 2.6, 1.7, 1), inside('towel_dropped', LANE - 1.6, MOUTH - 3.2, 0.2, 1, { tint: '#7d5c58' }), inside('sneakers_b', LANE + 1.7, MOUTH - 2.2, 2.5, 2),
  inside('rubble_shingles', LANE + 2.4, MOUTH - 2.6, 0.5, 0), thing('rubble_timber', 3592.8, -327.1, 1.2, 0), inside('rubble_drywall', LANE + 3.2, MOUTH - 7.2, 2.6, 0), inside('leaves_patch', LANE - 0.4, MOUTH - 5.6, 0.2, 1),
  // Thrown from a balcony: what one lands on, or what one could not leave.
  inside('mattress_flat', LANE + 5.2, MOUTH - 4.1, 0.9, 0), inside('clothes_b', LANE + 4.2, MOUTH - 6, 2.2, 1), inside('pillow_head', LANE + 3.4, MOUTH - 3.4, 0.5, 1), inside('pillow_full', LANE + 6.6, MOUTH - 5.4, 1.4, 1),
  // Along the way, left and right of it, every two or three metres. Left of the car on its post one gets through.
  thing('suitcase_burst', 3584.4, -326.4, 1.5, 1), thing('clothes_b', 3585.4, -328.2, 2.1, 1), thing('folded_stack', 3586.9, -328.6, 1.2, 2), thing('rubble_joist', 3590.8, -328.6, 0.9, 0), thing('rubble_insulation', 3592, -330.4, 1.1, 1),
  thing('pushchair', 3586.6, -334.4, 2.2, 0, { side: 1.5 }), thing('cereal_1', 3587.4, -335.2, 0.4, 2), thing('can_2', 3587.9, -334.1, 0, 2), thing('bottle_water', 3585.8, -335.6, 1, 2), thing('carton_eggs', 3587, -336, 2, 2), thing('leaves_patch', 3588.6, -333.4, 1.4, 1), thing('glass_car', 3584.2, -333.2, 0.3, 1),
  thing('pizza_box_shut', 3583.9, -340.6, 0.4, 1), thing('pizza_box_shut', 3584.4, -341.2, 1.3, 1), thing('pizza_box_shut', 3585.1, -340.4, 2.4, 1), thing('glass_car', 3590.9, -338.7, 1.1, 1), thing('rubble_timber', 3583, -339.2, 2.3, 0),
  // In the cone of the cold lamp.
  thing('bike_blue', 3581, -343.8, 0.6, 0, { side: 1.45 }), thing('headset', 3585.4, -344.8, 0.3, 2), thing('parcel_big', 3586, -343.2, 0.9, 1), thing('papers_floor', 3588.4, -344.2, 0.8, 1), thing('sneakers_c', 3587.8, -346.6, 0.9, 2), thing('laptop', 3589.6, -348.2, 2.6, 2), thing('backpack_slump', 3590.4, -347.4, 0.4, 1, { tint: '#39506b' }), thing('papers_floor', 3591.2, -349.6, 0.8, 1), thing('binder_notebook', 3589, -349.4, 1.7, 2), thing('umbrella', 3591.8, -345.2, 2.2, 1), thing('suitcase_modern', 3592.4, -342.6, 1.1, 1),
  // The last fifteen metres before the shutter, where one looks at nothing but the wall.
  thing('suitcase_burst', 3583, -353.5, 0.5, 1), thing('rubber_duck_toy', 3586.6, -351.4, 0.5, 2, { size: 0.4 }), thing('leaves_patch', 3587.2, -354.6, 2.7, 1), thing('clothes_a', 3591.7, -356.8, 0.2, 1), thing('rubble_shingles', 3583.2, -355.2, 1.9, 0, { size: 0.6 }),
  thing('hand_truck', 3591.6, -360.2, 0.5, 0, { lie: 1.4 }), thing('parcel_small', 3592.3, -361.2, 0.2, 1), thing('parcel_big', 3593, -359.8, 1.8, 1), thing('basket_full', 3585.6, -358.6, 1.1, 1), thing('towel_dropped', 3586.3, -358, 0.6, 1, { tint: '#5f7378' }),
  thing('cardboard_box_01', 3582.2, -361.8, 0.5, 1), thing('cardboard_box_01', 3581.6, -362.4, 1.2, 1), thing('books_pile', 3582.8, -362.6, 0.4, 2), thing('potted_plant_02', 3580.9, -361.6, 0, 1), thing('sneakers_a', 3588.2, -360.6, 2, 2), thing('mattress_kerb', 3593.8, -366.6, 0.8, 0),
  // Where the main has burst.
  inside('pipe_burst', 6.5, MOUTH - 3.2, 0.4, 0),
  // On to the truck. Somebody has let themselves down from the first floor.
  thing('bedsheet_hung', 3593.15, -374.75, 3.93, 0, { y: -27.67 }),
  thing('shopping_cart', 3597.2, -365.2, 0.7, 0), thing('metal_toolbox', 3611.8, -376.8, 0.6, 1), thing('adjustable_wrench', 3612.5, -376.1, 1.2, 2), thing('trashbag', 3603.7, -375.3, 0.4, 1), thing('trashbag', 3604.5, -376, 2, 1), thing('leaves_patch', 3601.2, -369.6, 0.7, 1),
];
/** What is large enough to run into: half sizes along x, up and z before turning, and how high the floor is there over GROUND: the yard
 * falls by a metre from the houses to the street. Without that number half of it lay under the floor and the rest hung up to 54 cm over it. */
const SOLID: [x: number, z: number, turn: number, half: Vec3, floor: number][] = [
  [3586.6, -334.4, 2.2, [0.5, 0.26, 0.45], 0.17],
  [3597.2, -365.2, 0.7, [0.3, 0.5, 0.5], -0.42],
  // Two low boxes, at 3581 -343.8 and 3582 -362.1, are not in this list: soldiers do not step over anything lower than 39 cm, and half of the first line stood at them for ever.
  [3592.2, -360.3, 0.6, [0.7, 0.18, 0.5], -0.34],
  // Measured on the models. None is higher than a step (0.39 m), so nobody is held up by it: he goes over it and not through it.
  [3592.75, -320.91, 0.5, [0.55, 0.13, 0.42], 0.56],
  [3592.81, -327.11, 1.2, [0.95, 0.18, 0.55], 0.27],
  [3583, -339.21, 2.3, [0.95, 0.18, 0.55], 0.11],
  [3595.68, -319.86, 0.9, [0.52, 0.12, 0.98], 0.53],
  [3593.8, -366.6, 0.8, [0.52, 0.19, 0.98], -0.41],
  [3584.42, -326.4, 1.5, [0.6, 0.18, 0.5], 0.62],
  [3592.33, -342.47, 1.1, [0.47, 0.1, 0.18], 0],
  [3586, -343.2, 0.9, [0.27, 0.18, 0.2], 0.08],
  [3590.3, -347.64, 0.4, [0.15, 0.18, 0.14], 0.07],
  [3589.1, -323.21, 0.6, [0.25, 0.18, 0.22], 0.62],
  [3585.43, -358.69, 1.1, [0.25, 0.18, 0.19], -0.27],
  [3580.86, -361.68, 0, [0.18, 0.19, 0.18], -0.05],
  [3604.1, -375.65, 0.4, [0.5, 0.19, 0.3], -0.5],
  [3611.8, -376.8, 0.6, [0.2, 0.15, 0.13], -0.54],
];
const DEEP = 60;
/** They wait under the ground until somebody needs them, and are there within two ticks. */
export const things: Piece = {
  id: 'things',
  at: [3586, GROUND - DEEP, -345],
  yaw: 0,
  blocks: SOLID.map(([x, z, yaw, half, floor]): Block => ({ at: [x - 3586, floor + half[1], z + 345], half, yaw, look: 'none' })),
  keys: [{ t: 0.05, move: [0, DEEP, 0], ease: 'linear' }],
  cues: [],
};

/** These are parked outside the flat before the first look through a window.
 * Starting the scene only wakes the neighbours and starts the action. */
export function parked(): Action[] {
  return [
    ...Object.entries(CARS).map(([id, { kind, at, yaw, health }]): Action => ({
      vehicle: kind, at: [at[0], GROUND, at[1]], yaw, tag: 'left/' + id,
      parked: health ? { held: 0, health } : { held: 0 },
    })),
    { vehicle: 'horse', at: HORSE[0], yaw: -1.2, tag: 'loose', parked: {} },
    { vehicle: 'suburban', at: DEPARTURE, yaw: DEPARTURE_YAW, tag: 'left/away', parked: {} },
  ];
}

/** Once. For whoever begins in a later act as well. */
export function dress(c: C) {
  if (!mark(c, 'dressed')) return;
  c.act({ piece: 'things', do: 'start', in: 0 });
  BANG.forEach((at, i) => c.act({ person: 'bang' + i, kind: 'neighbour', at, hideAt: IN['bang' + i] }));
  c.act({ person: 'drags', kind: 'neighbour', at: [3590.8, GROUND, -355.4], hideAt: OUT.drags });
  c.act({ person: 'starter', kind: 'neighbour', at: STARTER, hideAt: OUT.starter });
  c.act({ signal: 'run/dressed' });
}
/** One who gets away, when the players are out in the open and can see it. */
export function getaway(c: C) {
  const car = c.vehicle('left/away');
  if (!car) return;
  if (mark(c, 'left/goes')) {
    car.route = GETAWAY.map((p) => [...p]);
    car.waypoint = 0;
    car.cruise = 10;
  }
  if (car.route && (Math.hypot(car.position[0] - GETAWAY[2][0], car.position[2] - GETAWAY[2][2]) < 9 || since(c, 'left/goes') > 14)) {
    delete car.route;
    car.held = 0;
  }
}
/** Along the wall of building 4, none of them closer than nine metres to a fire: no horse stands beside one. */
const GATE: Vec3 = [3562, GROUND, -338], HORSE: Vec3[] = [[3570, GROUND, -349], [3574.5, GROUND, -351.5], GATE, [3584, GROUND, -356]];
/** The loose horse goes to the next of its places when somebody comes within eight metres, or when something blows up. */
export function shy(c: C) {
  const horse = c.vehicle('loose');
  if (!horse || !(horse.health > 0) || horse.occupants.length) {
    if (horse?.route) delete horse.route;
    return;
  }
  const { counters } = c,
    far = (p: readonly number[]) => Math.hypot(p[0] - horse.position[0], p[2] - horse.position[2]),
    // By eye, not by the way there: c.nearest() knows nobody when no way leads to the horse.
    close = c.players.filter((p) => p.health > 0 && p.vehicle === null && p.stance !== 'crouch' && far(p.position) < 8).sort((a, b) => far(a.position) - far(b.position))[0];
  const { army } = host(c).s, men = army?.view, [hx, , hz] = horse.position;
  /** A man on his feet beside the line from the horse to there. */
  const inWay = (to: readonly number[], reach: number) => {
    const u = to[0] - hx, v = to[2] - hz, d = Math.hypot(u, v) || 1;
    if (men) for (let i = 0; i < men.count; i++) {
      const x = men.x[i] - hx, z = men.z[i] - hz, on = (x * u + z * v) / d;
      if (army.hp[i] > 0 && on > -1 && on < Math.min(reach, d) && Math.abs(x * v - z * u) / d < 1.7 && Math.abs(men.y[i] - horse.position[1]) < 2) return true;
    }
    return false;
  };
  if (horse.route && far(horse.route[0]) < 5) {
    delete horse.route;
    counters['horse/rests'] = c.tick;
  }
  // Nobody holds it, but it does not run into a man it sees: it ran down one of the two who come out of the dust, and the first fight had one man less.
  if (horse.route) horse.cruise = inWay(horse.route[0], 6) ? 1.2 : 7.5;
  // While houses fall it never stands: a horse beside a fire is a horse that runs.
  const wild = c.id === 'run' && !!c.big && c.big !== 'corner' && c.big !== 'front',
    from = close ?? (wild ? c.players.find((q) => q.health > 0) : undefined);
  if (!horse.route && from && c.tick - (counters['horse/rests'] ?? -999) > (wild ? 12 : 45)) {
    // Away from whoever is nearest, and never through them.
    const p = from,
      // In the run the pairs gallop through the gate of the garden: not to that side of their way, and never across it.
      to = HORSE.filter((q) => far(q) > 6 && !(c.id === 'run' && q === GATE)).sort((a, b) => Number(inWay(a, 40)) - Number(inWay(b, 40)) || Math.hypot(b[0] - p.position[0], b[2] - p.position[2]) - Math.hypot(a[0] - p.position[0], a[2] - p.position[2]))[0];
    horse.route = [to];
    horse.waypoint = 0;
    horse.cruise = 7.5;
    if (since(c, 'horse/said') < 0 || c.tick - counters['horse/said'] > 150) {
      counters['horse/said'] = c.tick;
      c.act({ signal: 'run/horse' });
    }
  }
}

/** After the shutter nobody is safe behind a car. A rider comes at a gallop round the corner of building 4, with a torch, and rides down whoever he sees. Only for somebody who hides does he slow down and look along the rows (riders.ts).
 * While he gallops he sees from this far whoever does not crouch. */
const SEES = 24;
/** Under the open sky between the two buildings. */
const inTheOpen = (p: { position: readonly number[]; health: number }) => p.health > 0 && p.position[0] > 3573 && p.position[0] < 3622 && p.position[2] > -365.5 && p.position[2] < -324;
/** Where a neighbour runs who comes past somebody: over his shoulder and on, beside whoever has got there before. Nothing when there is no more room. `ground`: the place where he comes to stand when he is sent there. */
export function past(at: readonly number[], yaw: number, others: readonly (readonly number[])[], ground: (at: Vec3) => Vec3 = (to) => to): Vec3 | undefined {
  const x = Math.sin(yaw), z = Math.cos(yaw);
  for (const side of [1.1, 2.6, -1.1, -2.6, 4.1, -4.1]) {
    const to = ground([at[0] - x * 14.4 + z * side, at[1], at[2] - z * 14.4 - x * side]);
    if (others.every((o) => Math.hypot(o[0] - to[0], o[2] - to[2]) > 0.95)) return to;
  }
  return;
}
/** Whoever stands still under the open sky for four seconds, with nobody fighting near, gets a reason to go. In turn: a bolt into the car beside them, a neighbour who pulls at their sleeve. */
function idle(c: C) {
  const { counters } = c,
    g = host(c),
    { army } = g.s,
    v = army.view;
  c.players.forEach((p, n) => {
    const key = 'idle/' + p.id,
      still = p.health > 0 && p.vehicle === null && Math.hypot(p.velocity[0], p.velocity[2]) < 0.6 && g.world.ray(p.position[0], p.position[1] + 1.9, p.position[2], 0, 1, 0, 8) < 0;
    counters[key] = still ? (counters[key] ?? 0) + 1 : 0;
    if (counters[key] < 120 || c.tick - (counters['idle/last'] ?? -999) < 105) return;
    for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 14) return;
    counters['idle/last'] = c.tick;
    const turn = (counters['idle/turn'] = (counters['idle/turn'] ?? n) + 1);
    if (turn % 2) {
      // Out of the dark, a hand's breadth past them. It does no harm. The next one might.
      const a = p.yaw + (turn % 4 === 1 ? 0.7 : -0.7),
        to: Vec3 = [p.position[0] - Math.sin(p.yaw) * 1.3 + Math.cos(p.yaw) * 0.7, p.position[1] + 1.05, p.position[2] - Math.cos(p.yaw) * 1.3 - Math.sin(p.yaw) * 0.7],
        from: Vec3 = [to[0] - Math.sin(a) * 26, to[1] + 2.4, to[2] - Math.cos(a) * 26],
        s = 0.5;
      launch(g, 'bolt', from, [(to[0] - from[0]) / s, (to[1] - from[1]) / s + (9.81 * s) / 2, (to[2] - from[2]) / s], true, 0, 9.81);
      c.act({ signal: 'lot/shot' });
    } else {
      const who = 'pulls' + (turn >> 1),
        back = Math.sin(p.yaw) * 9,
        side = Math.cos(p.yaw) * 9,
        // Where everybody stands, and where whoever is still running will.
        to = past(p.position, p.yaw, [...g.s.people.map((h) => h.position), ...Object.values(g.s.errands).map((e) => e.way.slice(-3))], (at) => { const k = g.land?.near(at, 10, g.land.part[Math.max(0, g.land.near(p.position, 6))]) ?? -1; return k < 0 ? at : g.land.point(k); });
      if (to) c.act({ person: who, kind: 'neighbour', at: [p.position[0] + back, p.position[1], p.position[2] + side] });
      if (to) c.act({ person: who, to, pace: 'run' });
      c.act({ signal: 'lot/pull' });
      c.act(lines.move);
    }
  });
}
/** The two who run out of the dust, those who come behind them, and the rider who has seen somebody do not wait in the loose line with the others. For these seconds they keep on until they have struck, and after that the line sends its men as ever. */
const PRESS = 2;
export function charging(c: C) {
  if (c.tick % 10) return;
  const { army } = host(c).s;
  const code = army.groups.indexOf('searcher'), found = since(c, 'lot/found'), v = army.view, runs = since(c, 'line/runs');
  if (code >= 0 && found >= 0 && found <= 9) for (let i = 0; i < v.count; i++) if (army.group[i] === code && army.hp[i] > 0 && !v.pose[i]) army.rage[i] = Math.max(army.rage[i], 30);
  // Of the line two at a time go straight at each of them, the nearest. The others keep their distance and four metres between them until it is their turn. Six at once stood inside each other.
  if (runs < 0 || runs > 80) return;
  const mine = ['line/charge', 'line/left', 'line/right'].map((group) => army.groups.indexOf(group)), men: { i: number; d: number; p: number }[] = [];
  for (let i = 0; i < v.count; i++) {
    if (!(army.hp[i] > 0) || v.pose[i] || !mine.includes(army.group[i])) continue;
    let d = Infinity, p = -1;
    c.players.forEach((q, n) => { const e = Math.hypot(q.position[0] - v.x[i], q.position[2] - v.z[i]); if (q.health > 0 && e < d) [d, p] = [e, n]; });
    men.push({ i, d, p });
  }
  const sent = new Map<number, number>();
  for (const { i, p } of men.sort((a, b) => a.d - b.d)) {
    const n = sent.get(p) ?? 0;
    sent.set(p, n + 1);
    army.rage[i] = n < PRESS ? Math.max(army.rage[i], 30) : 0;
  }
}
/** What lies about is low, and a soldier neither steps nor climbs over anything between a hand and 39 cm: he runs against it for ever. Whoever of the first line has got no further for a second and a half goes three metres to the side, where it is free, and comes on from there. */
export function unstick(c: C) {
  if (c.tick % 10) return;
  const g = host(c), { army } = g.s, v = army.view, { counters } = c;
  for (const group of ['line/charge', 'line/left', 'line/right']) {
    const code = army.groups.indexOf(group);
    if (code < 0) continue;
    for (let i = 0; i < v.count; i++) {
      if (army.group[i] !== code || !(army.hp[i] > 0) || v.pose[i] || army.panic[i] || army.orders[i] || army.wind[i] || army.climb[i]) continue;
      const x = v.x[i], y = v.y[i], z = v.z[i], key = 'held/' + v.id[i], here = Math.round(x) * 10000 + Math.round(z);
      let to: Vec3 | null = null, d = Infinity;
      for (const p of c.players) if (p.health > 0 && Math.hypot(p.position[0] - x, p.position[2] - z) < d) { d = Math.hypot(p.position[0] - x, p.position[2] - z); to = p.position; }
      // Near enough to him they stand on purpose and wait for their turn.
      if (!to || d < (group === 'line/charge' ? 3 : 16) || counters[key] !== here) { counters[key] = here; counters[key + '/n'] = 0; continue; }
      if ((counters[key + '/n'] = (counters[key + '/n'] ?? 0) + 1) < 5) continue;
      const turn = counters[key + '/side'] = (counters[key + '/side'] ?? v.id[i]) + 1, ahead = Math.atan2(to[0] - x, to[2] - z);
      counters[key + '/n'] = 0;
      for (const a of turn % 2 ? [1.4, -1.4, 2.3, -2.3] : [-1.4, 1.4, -2.3, 2.3]) {
        const free = [1, 2, 3].every((m) => { const X = x + Math.sin(ahead + a) * m, Z = z + Math.cos(ahead + a) * m, h = g.world.groundHeight(X, Z, y + 0.4); return Math.abs(h - y) < 0.5 && !g.world.blocked(X, h, Z, 0.3, 1.66); });
        if (!free) continue;
        army.turnX[i] = x + Math.sin(ahead + a) * 3;
        army.turnZ[i] = z + Math.cos(ahead + a) * 3;
        army.orders[i] = 2;
        army.jam[i] = 0;
        break;
      }
    }
  }
}
/** What makes them move on, every tick of the errand, for as long as somebody stands about in the car park. Not more men: a reason. */
export function press(c: C) {
  const { counters } = c,
    g = host(c),
    { army } = g.s,
    v = army.view,
    code = army.groups.indexOf('searcher');
  // Whoever of the run is still on his way rides on.
  crossings(c);
  idle(c);
  mark(c, 'line/comes');
  charging(c);
  unstick(c);
  gone(c);
  if (counters['lot/search'] === undefined) {
    // Alone not into the first fight: a rider in the middle of it cost ten seconds and half his blood. Then only for whoever still stands about when it is long over.
    if (c.elapsed < 0.6 || !c.players.some(inTheOpen) || (c.players.length < 2 && since(c, 'flow/breaks') < 14)) return;
    if (!begin(c, 'searcher', WAYS.search)) return;
    mark(c, 'lot/search');
    c.act({ signal: 'lot/search' });
    return;
  }
  const t = since(c, 'lot/search');
  if (counters['lot/found'] === undefined && code >= 0)
    for (let i = 0; i < v.count; i++) {
      if (army.group[i] !== code || !(army.hp[i] > 0)) continue;
      search(c, i);
      const at = [v.x[i], v.y[i], v.z[i]], fast = galloping(c),
        near = c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < (p.stance === 'crouch' ? 3.5 : fast ? SEES : 9));
      // Never in his first second: one sees him come.
      if (t > 0.9 && (near || t > 15 || c.noise > 30)) {
        mark(c, 'lot/found');
        c.act({ signal: 'lot/found' });
        c.act({ group: 'searcher', pose: 'join' });
      }
    }
  // The fire jumps to the car somebody stands beside. Three and a half seconds in which one sees it coming.
  for (const id of FIRES) {
    const lit = since(c, 'fire/' + id),
      car = c.vehicle('left/' + id);
    if (!car) continue;
    if (lit > 3.5 && mark(c, 'burnt/' + id)) {
      car.health = 0;
      c.act({ blast: onCar(id, 0, 0.6, 0), radius: 3.4, kind: 'grenade', damage: 16 });
    }
    if (lit >= 0 || c.elapsed < 7 || c.tick - (counters['fire/last'] ?? -999) < 360) continue;
    if (!c.players.some((p) => inTheOpen(p) && p.vehicle === null && Math.hypot(p.position[0] - car.position[0], p.position[2] - car.position[2]) < 6.5)) continue;
    counters['fire/last'] = c.tick;
    mark(c, 'fire/' + id);
    c.act({ signal: 'fire/' + id });
  }
}
export const FIRES = ['outA', 'outB', 'hazard', 'pole', 'far'] as const;
/** Where the smoke of the burning rooms has gone up the wall: a, c and up in the metres of building 3, how large, and the way out of the wall. */
export const SOOT: [a: number, c: number, up: number, size: number, out: 'lot' | 'court'][] = [
  [11.7, -12.75, 6.2, 3.2, 'lot'], [11.7, -12.75, 9.5, 3.8, 'lot'], [11.7, -12.75, 12.4, 2.6, 'lot'], [15.1, -12.75, 9.3, 2.6, 'lot'], [15.1, -12.75, 12.5, 3, 'lot'], [10.4, -12.75, 7.6, 1.5, 'lot'], [10.3, -12.75, 11, 1.4, 'lot'],
  [-12.3, -13.15, 6, 3.4, 'lot'], [-12.3, -13.15, 9.3, 4, 'lot'], [-12.3, -13.15, 12.4, 2.8, 'lot'], [-16.7, -12.25, 9.4, 2.7, 'lot'], [-16.7, -12.25, 12.6, 3, 'lot'],
  [-8.3, -12.75, 2.9, 1.6, 'lot'], [1.6, -12.75, 2.9, 1.9, 'lot'], [8.3, -12.75, 2.9, 1.6, 'lot'],
  [13.35, 5, 9.5, 3, 'court'], [13.35, 5, 12.6, 3.4, 'court'], [13.35, 8.3, 9.4, 2.4, 'court'],
];
