import type { Vec3 } from '../../../src/shared/types.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { wound } from '../../../src/sim/combat.ts';
import { anim } from '../../../src/sim/state.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { away, done } from './away.ts';
import { aboard, forget, own, thrown, type Car } from './bed.ts';
import { at, garage, moment, RIDE, ridden } from './garage.ts';
import { roads } from './places.ts';
import { nearest, track, type Road } from './wheel.ts';

// How the chase gets into the garage, and how you get your truck back out of it. The thieves drive, whoever climbs on rides along,
// and from the river road they cut across the grass to the car park at the student centre. What happens in there is in garage.ts.
type C = MissionContext;
const FROM = RIDE.from, YAW = RIDE.keys[0].turn![0], AHEAD = [-Math.sin(YAW), -Math.cos(YAW)];
/** So many metres in front of the start, on its line. */
const before = (metres: number): [number, number] => [FROM[0] - AHEAD[0] * metres, FROM[2] - AHEAD[1] * metres];
/** The river road as far as the last wagon on it, and then straight over the grass. */
export const IN: Road = [...roads.river.slice(0, roads.river.findIndex(([x, z]) => x === roads.grass[0][0] && z === roads.grass[0][1])), ...roads.grass, [FROM[0], FROM[2]]];
/** Where they leave the street. From there on there are trees, and he keeps to his line. */
export const OFF = nearest(track(IN), roads.grass[2][0], roads.grass[2][1]);
/** Whoever of yours sits in it. */
export const real = (c: C, car: Car) => car.occupants.filter((id) => c.players.some((p) => p.id === id));
/** They have stopped in front of the entrance. One moment, and it is the last one in which somebody can still get on. */
export const arrived = (c: C, car: Car) => (c.counters['truck/at'] ?? 0) > track(IN).x.length - 9 && Math.abs(car.speed) < 2.5;
/** Seconds after the theft at which nobody has to catch them any more, if nobody is anywhere near them, and at which it is over in any case. The chase takes two minutes. Once
 *  the only one behind them fell a hundred metres before the garage, the truck stood there and waited for three on foot, and four people never got further. */
const LATE = 300, OVER = 480;
export const lost = (c: C, car: Car) => { const t = since(c, 'stolen'); return t > OVER || (t > LATE && !c.near([...car.position], 60)); };
/** Health of the one at the wheel, more than anybody can shoot in a tick. */
export const TOUGH = 5000;
/** For whoever rides along: the road ahead of them, and in the end the garage. */
export const coming = (c: C, car: Car): Vec3 => { const t = track(IN), n = Math.min(t.x.length - 1, (c.counters['truck/at'] ?? 0) + 30); return [t.x[n], car.position[1], t.z[n]]; };
const CAR = 'ride';
const pieceOf = (c: C, id: string) => host(c).world.course!.piece(id);

/** While the act runs. The truck has another name in there: the piece of the course has it, and no other rule of this mission. */
export function into(c: C) {
  const g = host(c), { counters } = c, a = g.s.army, v = a.view;
  if (mark(c, 'garage')) {
    const car = c.vehicle('truck');
    if (car) {
      // Whoever begins here has skipped the way: the truck and everybody with it. Or they have lost it on the way, see `lost`.
      if (Math.hypot(car.position[0] - FROM[0], car.position[2] - FROM[2]) > 60 || !c.near([...car.position], 60)) {
        [car.position, car.yaw, car.health] = [[...FROM], YAW, Math.max(car.health, 300)];
        car.rotation = [0, Math.sin(YAW / 2), 0, Math.cos(YAW / 2)];
        c.players.forEach((p, n) => {
          if (p.vehicle !== null) exit(g, p);
          const [x, z] = before(7 + n * 1.4);
          p.position = [x, g.world.groundHeight(x, z, FROM[1] + 1), z];
        });
      }
      // Whoever stood on the bed goes over the side as they pull away. It is yours now.
      aboard(c, car).forEach((i, slot) => { if (slot) thrown(c, i, car, slot % 2 ? 1 : -1); });
      const wheel = aboard(c, car)[0];
      if (wheel !== undefined) { counters.thief = v.id[wheel]; forget(c, v.id[wheel]); }
      car.tag = CAR;
      delete car.route;
      delete car.cruise;
      car.speed = 0;
    }
    // Nobody follows them in there. Whoever is still here stays outside.
    done(c, counters.thief);
  }
  away(c, false, { from: FROM, ahead: AHEAD, wide: 2.4 });
  const t = ridden(c), i = v.id.indexOf(counters.thief ?? -1);
  if (i >= 0 && i < v.count && a.hp[i] > 0) {
    const car = g.s.vehicles.find((o) => o.tag === CAR);
    own(g, i);
    if (car && t < at.stands) {
      a.hp[i] = TOUGH;
      const pose = t > 0 ? g.world.course!.pose(pieceOf(c, 'truck'), c.tick) : undefined, seat: Vec3 = pose ? toWorld(pose, [-0.46, 0.2, -0.4]) : [car.position[0], car.position[1] + 0.2, car.position[2]];
      [v.x[i], v.y[i], v.z[i]] = seat;
      a.vy[i] = 0;
      a.deck[i] = car.id + 1;
      v.yaw[i] = car.yaw;
      v.anim[i] = anim.operate;
    } else if (car && mark(c, 'thief/out')) {
      // The door has come off, and so has he.
      a.deck[i] = 0;
      a.hp[i] = 1;
      wound(g, i, 400, [Math.cos(car.yaw) * -4, 3.2, Math.sin(car.yaw) * 4], 'vehicle');
      c.act({ signal: 'bed/falls' });
    }
  }
  moment(c);
}
/** It stands where it stopped, and from now on it is a car like any other. The same one: everything that has happened to it is still to be seen on it. */
export function back(c: C) {
  const g = host(c), k = g.world.course!, piece = pieceOf(c, 'truck'), car = g.s.vehicles.find((o) => o.held === piece);
  if (k.state.starts[piece] && mark(c, 'garage/back')) {
    c.act({ piece: 'truck', do: 'remove' });
    c.act({ piece: 'bed', do: 'remove' });
    if (mark(c, 'garage/open')) c.act({ piece: 'sides', do: 'remove' });
    if (car) car.tag = 'truck';
  }
  // The floor and the boards of its bed go a moment after they are told to. A car that is let go inside of them is thrown across the town.
  if (!car || c.counters['garage/back'] === undefined || ['truck', 'bed', 'sides'].some((id) => k.here(pieceOf(c, id)))) return;
  const { p, r } = k.pose(piece, c.tick);
  delete car.held;
  // Tyres and springs begin anew where it stands now, not where the course took hold of it.
  delete car.chassis;
  [car.position, car.velocity, car.yaw, car.speed, car.steer, car.health, car.occupants] = [[...p] as Vec3, [0, 0, 0], Math.atan2(r[6], r[8]), 0, 0, handling.pickup.hp, []];
  car.rotation = [0, Math.sin(car.yaw / 2), 0, Math.cos(car.yaw / 2)];
  // Whoever begins in the car park has skipped the theft, and with it the key.
  c.act({ throttle: 'truck', enabled: true });
}
export { garage };
