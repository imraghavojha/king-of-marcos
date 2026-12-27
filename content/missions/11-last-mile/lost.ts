import type { MissionContext } from '../../../src/sim/mission.ts';
import { withinVehicle } from '../../../src/shared/vehicle.ts';
import { host } from '../06-home-court/host.ts';
import type { Car } from './bed.ts';

// A car that is no use to anybody any more, though it is whole: no door of it opens because something stands in it, or it is wedged and does
// not move. The mark led back to such a one for ever, she got in and out of it, and nobody left another car because one stood there.
type C = MissionContext;
const KEY = 'lost/', /** Ticks beside it without being offered a seat, and at its wheel with the foot down on one spot. */ DOOR = 8 * 30, GAS = 14 * 30, /** Metres that count as driving. */ MOVES = 4;
/** 1: nobody gets in. 2: it does not come away from there. */
export const lost = (c: C, car: Car) => c.counters[KEY + car.id] !== undefined;
/** Every tick. Whoever is let in after all, or gets away with it, has it back. */
export function doors(c: C) {
  const { counters } = c, g = host(c);
  for (const car of g.s.vehicles) {
    if (car.kind === 'horse' || !(car.health > 0) || car.held !== undefined) continue;
    const k = KEY + car.id, tries = k + '/door', gas = k + '/gas', x = k + '/x', z = k + '/z', wheel = c.players.find((p) => p.id === car.occupants[0]);
    if (wheel) {
      if (counters[k] === 1) delete counters[k];
      delete counters[tries];
      if (counters[x] === undefined || Math.hypot(car.position[0] - counters[x], car.position[2] - counters[z]) > MOVES) {
        [counters[x], counters[z], counters[gas]] = [car.position[0], car.position[2], 0];
        delete counters[k];
      } else if (Math.abs(g.s.kit[g.playerIndex(wheel.id)].frame.moveY) > 0.3 && ++counters[gas] === GAS) counters[k] = 2;
      continue;
    }
    if (car.occupants.length || Math.abs(car.speed) > 1) continue;
    const by = c.players.filter((p) => p.health > 0 && p.vehicle === null && Math.abs(p.position[1] - car.position[1]) < 1.5 && withinVehicle(car, p.position[0], p.position[2], 1.4));
    if (!by.length) continue;
    // What the key does for him there. Any seat will do.
    if (by.some((p) => p.use === 'drive')) {
      delete counters[tries];
      if (counters[k] === 1) delete counters[k];
    } else if ((counters[tries] = (counters[tries] ?? 0) + 1) === DOOR) counters[k] ??= 1;
  }
}
