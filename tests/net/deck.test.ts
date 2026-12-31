import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anglesTo } from '../../src/client/core/aim.ts';
import { Button as B, type Vec3, type VehicleState } from '../../src/shared/types.ts';
import { movedWith } from '../../src/shared/vehicle.ts';
import { spawn } from '../../src/sim/army.ts';
import { arena } from '../sim/arenas.ts';
import { Evening, type Friend, LINES } from './friends.ts';

type Place = Pick<VehicleState, 'position' | 'rotation'>;
const HOME: Place = { position: [0, 0, 0], rotation: [0, 0, 0, 1] };
/** The vehicle as it is drawn in this friend's picture. */
const drawn = (f: Friend, blend: number): Place | null => {
  const a = f.previous?.vehicles[0], b = f.snapshot?.vehicles[0];
  return a && b ? { position: b.position.map((q, i) => a.position[i] + (q - a.position[i]) * blend) as Vec3, rotation: b.rotation.map((q, i) => a.rotation[i] + (q - a.rotation[i]) * blend) as Place['rotation'] } : null;
};
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** One friend drives, the other one stands on the deck or sits behind him. */
async function ride(ping: 80 | 150, kind: 'glassBoat' | 'pickup', deck: boolean) {
  const e = new Evening(LINES[ping], 6, { mission: arena({ weapons: ['carbine'], setup: [{ vehicle: kind, at: [0, 0, 0], yaw: 0 }] as never }) });
  await e.arrive('arena'); await e.arrive();
  const { s } = e.game, v = s.vehicles[0], [driver, rider] = s.players;
  for (const f of e.friends) f.hand = () => ({});
  v.occupants = deck ? [driver.id] : [driver.id, rider.id];
  Object.assign(driver, { vehicle: v.id, stance: 'driving' });
  if (deck) Object.assign(rider, { position: [0.4, v.position[1] + 0.45, 1], deck: v.id }); else Object.assign(rider, { vehicle: v.id, stance: 'driving' });
  return { e, v, rider, drives: e.friends[0], rides: e.friends[1] };
}

test('who stands on a boat under way stands in the same place on it in the room, on his own screen and on the screen of who drives it', async () => {
  for (const ping of [80, 150] as const) {
    const { e, v, rider, drives, rides } = await ride(ping, 'glassBoat', true), off = { own: 0, driver: 0 }, seen = { own: 0, driver: 0 };
    let fastest = 0;
    try {
      await e.run(1.5);
      drives.hand = (t) => ({ moveY: t > 20 ? 1 : 0, moveX: t > 90 ? 0.5 : 0 });
      const place = () => { fastest = Math.max(fastest, Math.hypot(v.velocity[0], v.velocity[2])); return movedWith(v, HOME, rider.position); };
      rides.drawn = (at, blend) => { const boat = drawn(rides, blend); if (boat && rider.deck !== undefined) { off.own = Math.max(off.own, flat(movedWith(boat, HOME, [...at]), place())); seen.own++; } };
      drives.drawn = (_, blend) => {
        const boat = drawn(drives, blend), a = drives.previous?.players[1], b = drives.snapshot?.players[1];
        if (!boat || !a || !b || rider.deck === undefined) return;
        off.driver = Math.max(off.driver, flat(movedWith(boat, HOME, b.position.map((q, i) => a.position[i] + (q - a.position[i]) * blend) as Vec3), place())); seen.driver++;
      };
      await e.run(6);
    } finally { e.time.restore(); }
    if (process.env.SAY) console.log(ping, fastest, off, seen);
    assert.ok(fastest > 12 && seen.own > 250 && seen.driver > 250, `${JSON.stringify(seen)} pictures at up to ${fastest} m/s`);
    for (const who of ['own', 'driver'] as const) assert.ok(off[who] < 0.2, `${who} screen, ${ping} ms: ${off[who].toFixed(2)} m off his place on the deck`);
  }
});

test('a round of somebody who rides along strikes the man it struck on his screen', async () => {
  for (const [kind, deck] of [['pickup', false], ['glassBoat', false], ['glassBoat', true]] as const) {
    const { e, v, rider, drives, rides } = await ride(80, kind, deck);
    let shots = 0, hits = 0, was: Place | null = null, seat: Vec3 = [0, 0, 0];
    try {
      const { view, passive, hp } = e.game.s.army;
      for (let z = -20; z > -150; z -= 4) spawn(e.game, { unit: 'levy', at: [14, 0, z], fixed: true, pose: 'guard' });
      for (let i = 0; i < view.count; i++) { passive[i] = 1; hp[i] = 1e6; }
      await e.run(1.5);
      drives.hand = (t) => ({ moveY: t > 20 ? 1 : 0 });
      rides.drawn = (at, blend) => { was = drawn(rides, blend); seat = [...at]; };
      // He looks from where he is drawn at the nearest man as he is drawn.
      rides.hand = (t) => {
        const men = rides.snapshot?.soldiers, now = drawn(rides, rides.net.blend());
        if (!men || !was || !now || t < 60) return {};
        const [x, y, z] = movedWith(was, now, seat), far = (i: number) => Math.hypot(men.x[i] - x, men.z[i] - z);
        let best = 0;
        for (let i = 1; i < men.count; i++) if (far(i) < far(best)) best = i;
        const [yaw, pitch] = anglesTo([x, y + 1.4, z], [men.x[best], men.y[best] + 1.1, men.z[best]]);
        return { yaw, pitch, buttons: B.aim | (t % 10 ? 0 : B.fire) };
      };
      const tick = e.game.tick.bind(e.game);
      e.game.tick = () => { const r = tick(); for (const x of e.game.events) if (x.type === 'shot' && x.shooter === rider.id) shots++; else if (x.type === 'soldierHit') hits++; return r; };
      await e.run(7);
    } finally { e.time.restore(); }
    if (process.env.SAY) console.log(kind, deck, shots, hits, Math.hypot(v.velocity[0], v.velocity[2]));
    assert.ok(shots > 15 && hits > shots * 0.8, `${kind}${deck ? ', on deck' : ''}: ${hits} of ${shots} strike at ${Math.hypot(v.velocity[0], v.velocity[2]).toFixed(0)} m/s`);
  }
});
