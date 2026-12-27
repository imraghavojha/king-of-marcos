import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Gaze } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, since } from '../06-home-court/host.ts';
import type { Car } from './bed.ts';
import { GAP } from './garage.ts';
import { HALVES } from './places.ts';

// What the lens thinks of the ride. Lower and closer when a rider is level with you, wider when the road ahead is the danger, and once a
// look back at the garage. It turns nobody's view but that once, and the mouse always wins: whoever has the wheel keeps it.
type C = MissionContext;
type Shot = '' | 'level' | 'road' | 'back';
/** Ticks between two changes, at the least. A lens that changes its mind is worse than one that has none. */
const HOLDS = 125,
  /** Metres ahead at which a danger on the road is one. */
  AHEAD = 105;
const shots: Record<Exclude<Shot, ''>, Omit<Gaze, 'at'>> = {
  level: { pull: 0, wider: -4, back: -1.7, low: 0.3 },
  road: { pull: 0, wider: 8, back: 1.3 },
  back: { pull: 0.9, wider: -5, back: 0.3, low: 0.2 },
};
const NAMES: Shot[] = ['', 'level', 'road', 'back'];
/** Somebody rides beside this car. */
function beside(c: C, car: Car) {
  const { counters } = c, a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && (counters['ride/' + v.id[i]] ?? 0) > 1 && counters[`ride/${v.id[i]}/car`] === car.id) return true;
  return false;
}
/** Something stands across his way: half a wagon, or men who wait for him. */
function blocked(c: C, car: Car) {
  const s = -Math.sin(car.yaw), k = -Math.cos(car.yaw), a = host(c).s.army, v = a.view;
  const ahead = (x: number, z: number) => { const dx = x - car.position[0], dz = z - car.position[2], f = dx * s + dz * k; return f > 6 && f < AHEAD && Math.abs(dx * k - dz * s) < 7 + f * 0.12; };
  if (HALVES.some(([x, , z]) => ahead(x, z))) return true;
  let men = 0;
  for (let i = 0; i < v.count && men < 3; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === 'street' && ahead(v.x[i], v.z[i])) men++;
  return men > 2;
}
export function lens(c: C) {
  const { counters } = c, g = host(c), course = g.world.course;
  if (!course || (c.big && c.big !== 'over')) return;
  const now = NAMES[counters['lens/is'] ?? 0], set = (shot: Shot, at: Vec3 = [0, 0, 0]) => {
    if (shot === now) return;
    counters['lens/is'] = NAMES.indexOf(shot);
    counters['lens/at'] = c.tick;
    c.act({ gaze: shot ? { at, ...shots[shot] } : null });
  };
  const car = g.s.vehicles.find((v) => v.health > 0 && c.players.some((p) => p.health > 0 && p.vehicle === v.id));
  // On his feet it is his own view, at once.
  if (!car) return set('');
  const held = c.tick - (counters['lens/at'] ?? -999), away = Math.hypot(car.position[0] - GAP[0], car.position[2] - GAP[2]);
  if (now === 'back' ? held < 75 : held < HOLDS) return;
  // Only from where the house still fills a part of the picture, and only while the road does not need him.
  if (now !== 'back' && counters['lens/back'] === undefined && since(c, 'garage/back') > 1.5 && car.speed > 7 && away > 45 && away < 130 && !blocked(c, car)) {
    counters['lens/back'] = c.tick;
    return set('back', GAP);
  }
  if (Math.abs(car.speed) < 5) return set('');
  set(beside(c, car) ? 'level' : blocked(c, car) ? 'road' : '');
}
