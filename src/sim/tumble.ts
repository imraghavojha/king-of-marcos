import type { Vec3 } from '../shared/types.ts';
import { hurt, wound } from './combat.ts';
import { fell } from './felled.ts';
import type { Game } from './index.ts';
import { strike } from '../shared/movement.ts';
import { counter, type Car } from './state.ts';
import { exit } from './vehicles.ts';

// Two horses that run into each other. At a gallop into a rider of the enemy his own stood still within a step, and nobody fell. Half a ton that meets half a ton goes down, both of them,
// and who sat on them flies on. The engine says what the blow has given the other one (physics/driver.ts). Here it is told what that means.

/** Whom his horse has run into, by the number of that man, and what the engine gave him: metres a second. */
export interface Ram { soldier: number; x: number; z: number }
/** What the engine has a horse weigh, and a horse with its rider (physics/driver.ts). */
const OWN = 500, RIDER = 560;
/** Metres a second at which they meet, from which a horse loses its legs: 29 km/h. A canter into another one is a shove. */
const FALLS = 8;
/** Ticks it lies, and ticks it needs to come up again, in which nobody gets on. */
export const LAIN = 66, COMES_UP = 48;

/** `was`: how fast his own went before. */
export function tumbles(g: Game, v: Car, { soldier, x, z }: Ram, was: Vec3) {
  const s = g.s, a = s.army, b = a.view, i = b.id.indexOf(soldier), gave = Math.hypot(x, z);
  if (i < 0 || i >= b.count || !(a.hp[i] > 0) || v.fell || !v.occupants.length) return;
  const nx = x / gave, nz = z / gave, rides = s.time - a.goAt[i] <= 2 ? a.goX[i] * nx + a.goZ[i] * nz : 0;
  // For the engine the other one stood. Whoever rides away from him is met by less, and whoever comes at him by more.
  const meets = (gave * (OWN + RIDER)) / OWN - rides;
  if (meets < FALLS) return;
  // A commander is the affair of his own rules: his horse holds.
  if (!a.boss[i]) wound(g, i, 999, [nx * meets * 0.6, 3.2, nz * meets * 0.6], 'vehicle', { at: [b.x[i] - nx * 0.5, b.y[i] + 1.1, b.z[i] - nz * 0.5] });
  const from: Vec3 = [...v.position];
  v.fell = true;
  for (const id of [...v.occupants]) {
    const p = s.players[g.playerIndex(id)];
    if (!p) continue;
    exit(g, p);
    // Over its neck, the way it went.
    const away = { x: was[0] * 0.7, z: was[2] * 0.7, up: Math.min(4, 2.4 + meets * 0.08) };
    if (!fell(g, p, { ...away, cause: 'vehicle', at: from }, 'car')) strike(p, away.x * 0.4, away.z * 0.4);
    hurt(g, p, Math.min(p.health - 1, 6 + meets * 0.9), from);
  }
  s.counters['lies/' + v.id] = s.time + LAIN;
  s.counters['shut/' + v.id] = s.time + LAIN + COMES_UP;
  counter(s, 'horse/falls');
}
/** It lies, and then it gets up by itself. */
export function rises(g: Game, v: Car) {
  const key = 'lies/' + v.id;
  if (!v.health || g.s.time < (g.s.counters[key] ?? 0)) return;
  delete v.fell;
  delete g.s.counters[key];
}
