import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { anim, counter } from './state.ts';

// Only a short step into cover on the shooter's side of the vehicle.
// Draw a line to the target from each candidate to verify the actual hull
// screens a kneeling soldier. Leave before the next wind-up.
export function hideByCar(g: Game, i: number, q: Vec3) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world,
    lot = w.lot!;
  const x = b.x[i],
    z = b.z[i],
    y = b.y[i];
  if (a.carUntil[i] > s.time) {
    const car = lot.bodies.get(a.shelter[i]);
    if (!car || car.state.burn || s.shoves.has(car.home.id) || a.jam[i] > 4 || a.delay[i] < 8) {
      a.carUntil[i] = 0;
      return false;
    }
  } else {
    if (a.delay[i] < 26 || (s.time + i) % 12 !== 0) return false;
    let best = 25;
    for (const car of lot.near(x, z)) {
      const h = car.hulls[0],
        p = car.state,
        dx = p.x - q[0],
        dz = p.z - q[2];
      if (p.burn || s.shoves.has(p.id) || Math.abs(p.y - y) > 1 || (p.x - x) ** 2 + (p.z - z) ** 2 > 49) continue;
      const side = dx * car.c - dz * car.s,
        end = dx * car.s + dz * car.c;
      for (let j = 0; j < 2; j++) {
        const u = j ? 0 : Math.sign(side) * (h.width + 0.48),
          v = j ? (end > 0 ? h.back + 0.48 : h.front - 0.48) : 0;
        const X = p.x + u * car.c + v * car.s,
          Z = p.z - u * car.s + v * car.c,
          score = (X - x) ** 2 + (Z - z) ** 2;
        if (score >= best || w.blocked(X, y, Z, 0.3, 1.66) || w.covered(x, y + 0.8, z, X, y + 0.8, Z)) continue;
        const d = Math.hypot(q[0] - X, q[1] - y + 0.6, q[2] - Z);
        if (!d || lot.ray(X, y + 0.78, Z, (q[0] - X) / d, (q[1] - y + 0.6) / d, (q[2] - Z) / d, d) !== car) continue;
        best = score;
        a.hideX[i] = X;
        a.hideZ[i] = Z;
        a.shelter[i] = p.id;
      }
    }
    if (best === 25) return false;
    a.carUntil[i] = s.time + a.delay[i] - 7;
    counter(s, 'sim/carCover');
  }
  if ((x - a.hideX[i]) ** 2 + (z - a.hideZ[i]) ** 2 < 0.055) {
    b.anim[i] = anim.kneel;
    b.phase[i] = 0.5;
    b.yaw[i] = Math.atan2(x - q[0], z - q[2]);
  }
  return true;
}
