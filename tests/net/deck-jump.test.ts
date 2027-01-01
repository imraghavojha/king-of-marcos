import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type Vec3, type VehicleState } from '../../src/shared/types.ts';
import { movedWith } from '../../src/shared/vehicle.ts';
import { arena } from '../sim/arenas.ts';
import { Evening, type Friend, LINES } from './friends.ts';

// Whoever jumps on a boat a friend drives stays over the place he jumped from: in the room, on his own screen and on that of the friend.
type Place = Pick<VehicleState, 'position' | 'rotation'>;
const HOME: Place = { position: [0, 0, 0], rotation: [0, 0, 0, 1] };
const drawn = (f: Friend, blend: number): Place | null => {
  const a = f.previous?.vehicles[0], b = f.snapshot?.vehicles[0];
  return a && b ? { position: b.position.map((q, i) => a.position[i] + (q - a.position[i]) * blend) as Vec3, rotation: b.rotation.map((q, i) => a.rotation[i] + (q - a.rotation[i]) * blend) as Place['rotation'] } : null;
};
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
for (const ping of [80, 150] as const) test(`three jumps on a boat under way, ${ping} ms`, async () => {
  const e = new Evening(LINES[ping], 6, { mission: arena({ weapons: ['carbine'], setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw: 0 }] as never }) });
  await e.arrive('arena'); await e.arrive();
  const { s } = e.game, v = s.vehicles[0], [driver, rider] = s.players, [drives, rides] = e.friends;
  for (const f of e.friends) f.hand = () => ({});
  v.occupants = [driver.id];
  Object.assign(driver, { vehicle: v.id, stance: 'driving' });
  Object.assign(rider, { position: [0.4, v.position[1] + 0.45, 1], deck: v.id });
  const off = { room: 0, own: 0, driver: 0 }; let air = 0, high = 0, fastest = 0;
  try {
    await e.run(1.5);
    const from = movedWith(v, HOME, rider.position);
    drives.hand = (t) => ({ moveY: t > 20 ? 1 : 0, moveX: t > 200 ? 0.4 : 0 });
    rides.hand = (t) => ({ buttons: [150, 185, 230].some((k) => t >= k && t < k + 3) ? B.jump : 0 });
    rides.drawn = (at, blend) => {
      fastest = Math.max(fastest, Math.hypot(v.velocity[0], v.velocity[2]));
      off.room = Math.max(off.room, flat(movedWith(v, HOME, rider.position), from));
      if (rider.stance === 'air') air++;
      high = Math.max(high, rider.position[1] - v.position[1] - 0.45);
      const boat = drawn(rides, blend); if (boat) off.own = Math.max(off.own, flat(movedWith(boat, HOME, [...at]), from));
    };
    drives.drawn = (_, blend) => {
      const boat = drawn(drives, blend), a = drives.previous?.players[1], b = drives.snapshot?.players[1];
      if (boat && a && b) off.driver = Math.max(off.driver, flat(movedWith(boat, HOME, b.position.map((q, i) => a.position[i] + (q - a.position[i]) * blend) as Vec3), from));
    };
    await e.run(9);
  } finally { e.time.restore(); }
  if (process.env.SAY) console.log(ping, fastest, high, air, off);
  assert.ok(fastest > 12 && air > 40 && high > 0.6, `${fastest.toFixed(1)} m/s, ${air} pictures in the air, ${high.toFixed(2)} m high`);
  for (const who of ['room', 'own', 'driver'] as const) assert.ok(off[who] < 0.3, `${who}: ${off[who].toFixed(2)} m from where he jumped`);
});
