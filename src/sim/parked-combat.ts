import type { Game } from './index.ts';
import type { ParkedBody } from './parking.ts';
import { explode, ignite } from './combat.ts';
import type { Vec3 } from '../shared/types.ts';

export function strikeParked(g: Game, body: ParkedBody, damage: number, fire = false) {
  if (body.state.health <= 0) return;
  const b = g.world.lot!.edit(body, g.s.parked);
  b.health = Math.max(1, b.health - Math.ceil(damage));
  // Leave time to get out of cover. Wrecks keep their collision after detonation.
  if (fire || b.health < 15) b.burn ||= 75;
}
export function bumpParked(g: Game, id: number, vx: number, vz: number, speed: number) {
  const body = g.world.lot!.bodies.get(id)!;
  g.world.lot!.edit(body, g.s.parked);
  const old = g.s.shoves.get(id);
  if (old && old[0] ** 2 + old[2] ** 2 > vx * vx + vz * vz) return;
  strikeParked(g, body, speed * 1.75);
  g.s.shoves.set(id, [vx, Math.min(1.3, Math.max(-1.3, (vx * body.s + vz * body.c) * 0.18)), vz]);
}
export function blastParked(g: Game, origin: Vec3, r: number, damage: number, fire: boolean, source: number) {
  const lot = g.world.lot!;
  const [x, y, z] = origin;
  // Blasts can be wider than a grid cell. Iterate the mission roster once,
  // including neighbouring rows only when the blast has an unobstructed path.
  for (const car of lot.bodies.values()) {
    const b = car.state,
      dx = b.x - x,
      dz = b.z - z,
      dy = b.y + 0.7 - y;
    if (b.id === source || dx * dx + dy * dy + dz * dz > (r + 1.5) ** 2) continue;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz),
      force = 1 - Math.max(0, d - 1.5) / r;
    if (force <= 0 || g.world.covered(x, y, z, b.x, b.y + 0.7, b.z, -1, b.id, source)) continue;
    strikeParked(g, car, damage * 0.68 * force, fire && force > 0.35);
    if (force > 0.35 && d > 0.1) bumpParked(g, b.id, (dx * force * 6) / d, (dz * force * 6) / d, 0);
  }
}
export function parkingTick(g: Game) {
  const w = g.world,
    lot = w.lot!,
    s = g.s;
  for (const [id, velocity] of s.shoves) {
    const body = lot.bodies.get(id)!,
      b = body.state;
    const x = b.x + velocity[0] / 30,
      z = b.z + velocity[2] / 30,
      y = w.groundHeight(x, z, b.y + 0.42, true);
    let stopped = y > b.y + 0.42 || Math.abs(y - b.y) > 1.5;
    const hull = body.hulls[0];
    for (let j = -1; j <= 1 && !stopped; j++) {
      const t = j < 0 ? hull.front + hull.width : j > 0 ? hull.back - hull.width : 0;
      const X = x + body.s * t,
        Z = z + body.c * t;
      stopped = w.blocked(X, y, Z, hull.width, 1.3, true) || !!lot.overlap(X, y, Z, hull.width, 1.3, id);
    }
    if (!stopped) {
      b.x = x;
      b.y = y;
      b.z = z;
      b.yaw += velocity[1] / 30;
      lot.index(body);
      velocity[0] *= 0.91;
      velocity[1] *= 0.91;
      velocity[2] *= 0.91;
    }
    if (stopped || velocity[0] ** 2 + velocity[2] ** 2 < 0.04) {
      s.shoves.delete(id);
      w.revision++;
      for (const at of [body.home, b]) w.stale.push([at.x - 3, at.z - 3, at.x + 3, at.z + 3]);
    }
  }
  if (s.time % 10 === 0)
    for (const f of s.fires) {
      const [x, y, z] = f.position;
      for (const car of lot.near(x, z)) {
        const b = car.state;
        if (b.burn || b.health <= 0 || (b.x - x) ** 2 + (b.z - z) ** 2 + (b.y - y) ** 2 > (f.radius + 1) ** 2) continue;
        if (!w.covered(x, y + 0.25, z, b.x, b.y + 0.6, b.z, -1, b.id)) strikeParked(g, car, 6, true);
      }
    }
  for (let i = s.parked.length - 1; i >= 0; i--) {
    const b = s.parked[i];
    if (!b.burn || --b.burn) continue;
    b.health = 0;
    const pos: Vec3 = [b.x, b.y + 0.72, b.z];
    explode(g, pos, 6, 'propane', 155, false, b.id);
    ignite(g, pos, 2.8);
  }
}
