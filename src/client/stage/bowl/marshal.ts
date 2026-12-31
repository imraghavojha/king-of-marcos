import { onRing, RING } from '../../../../content/missions/04-new-year/camp.ts';
import { bowl, yaw } from '../../../../content/missions/04-new-year/places.ts';

type Threat = readonly [x: number, y: number, z: number, radius: number, vx: number, vz: number];
const half = Math.PI / 2;

/** The path follows the barrier. On the north side the stakes leave less room for a turn. */
export function patrol(post: number, t: number, flight: number, threats: readonly Threat[], shy: Float32Array, i: number, dt: number) {
  const a = post * 0.5712 + 0.2, narrow = post === 7, inset = narrow ? 2.88 : 3.2,
    rx = RING.rx - inset, rz = RING.rz - inset,
    // Start the flight from the exact step where the marshal saw the fire.
    phase = ((t - flight / 5) * 0.11 + post * 0.37) * Math.PI,
    arc = narrow ? -2 - 2.5 * Math.cos(phase) : -3.5 * Math.cos(phase),
    u = a + arc / Math.hypot(rx * Math.sin(a), rz * Math.cos(a)),
    normal = yaw + Math.atan2(rz * Math.cos(u), rx * Math.sin(u)),
    [x, , z] = bowl(...onRing(u, -inset)),
    // Slow on the last step and face the ring between directions.
    turn = half * Math.max(-1, Math.min(1, Math.sin(phase) * 4)),
    sx = Math.sin(normal), sz = Math.cos(normal);
  let dx = shy[2 * i], dz = shy[2 * i + 1];
  if (flight > 0) {
    const target = turn < 0 ? -Math.PI : Math.PI;
    return [x + dx + sx * flight, z + dz + sz * flight, normal + turn + (target - turn) * Math.min(1, flight / 3)] as const;
  }
  // Yield from his current position. Projecting straight out of a moving circle could
  // send him five metres across the player as the player crossed his walking line.
  const back = Math.exp(-dt * 1.8);
  let X = dx * back, Z = dz * back;
  for (const [tx, , tz, reach, vx, vz] of threats) {
    const rx = x + X - tx, rz = z + Z - tz, speed = vx * vx + vz * vz;
    if (rx * rx + rz * rz > 225) continue;
    // A runner can catch him if he only backs away. Step clear of the approaching line.
    const ahead = speed > 4 ? Math.max(0, Math.min(0.6, (rx * vx + rz * vz) / speed)) : 0;
    const ox = rx - ahead * vx, oz = rz - ahead * vz, d = Math.hypot(ox, oz), room = reach + 0.6;
    if (d >= room) continue;
    X += (d > 0.01 ? ox / d : sz) * (room - d);
    Z += (d > 0.01 ? oz / d : -sx) * (room - d);
  }
  const out = Math.max(0, X * sx + Z * sz - 0.4);
  X -= out * sx;
  Z -= out * sz;
  const step = Math.min(1, (4.5 * dt) / Math.max(0.001, Math.hypot(X - dx, Z - dz)));
  dx = shy[2 * i] = dx + (X - dx) * step;
  dz = shy[2 * i + 1] = dz + (Z - dz) * step;
  return [x + dx, z + dz, normal + turn] as const;
}
