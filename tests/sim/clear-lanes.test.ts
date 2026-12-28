import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { PARKED_PATH, parkedAt, parkingBounds, type ParkedFile } from '../../src/shared/parked.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { parkedOn } from '../../src/sim/parking.ts';
import { areas, on } from '../../content/missions/01-quiet-hours/places.ts';
import { WAY } from '../../content/missions/09-top-down/drive.ts';
import { BOLT, spot } from '../../content/missions/11-last-mile/wagons.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';

const file = 'assets/built/' + PARKED_PATH;
const drive = Array.from({ length: 61 }, (_, k) => {
  const { at: [x, , z] } = on(860 + k);
  return [x, z];
});
for (const [mission, id, lane, half] of [
  ['01-quiet-hours', 2976, drive, 8.1],
  ['09-top-down', 580, WAY, 3.4],
  ['11-last-mile', 1167, roads.out, 3],
  ['11-last-mile', 1229, roads.home, 2.5],
  ['11-last-mile', 1229, roads.south, 2.5],
] as const) {
  test(mission + ' parked car ' + id + ' clears the ' + (lane === roads.south ? 'south' : lane === drive ? 'drive' : 'return') + ' lane and stands on clear ground', { skip: !existsSync(file) }, async () => {
    const layout: ParkedFile = JSON.parse(readFileSync(file, 'utf8'));
    const [kind, x, z, yaw, seed, mood] = parkedAt(layout, id);
    const game = new Session({ mission, seed: 1, players: [{ id: 0, name: 'A', character: CHARACTERS[0] }] }, (await levelFor(mission))()).game;
    const w = game.world, lot = w.lot!, car = lot.bodies.get(id)!;
    assert.deepEqual([car.home.x, car.home.z, car.home.yaw], [x, z, yaw]);
    assert.deepEqual([seed, mood], layout.cars[id].slice(4));
    const [wide, tall, nose, tail] = parkingBounds[layout.models[kind]];
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const routes = id === 1167 ? [lane, roads.straight, roads.round,
      BOLT.map(([x, , z]) => [x, z]),
      [spot(-3, 8.6), spot(-9, 20), spot(-10, 23)].map(([x, , z]) => [x, z]),
    ] : [lane];
    // Include the bumpers and mirrors. The rest of the car may be close to a
    // kerb, but the entire footprint must be clear of posts and other cars.
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 28; j++) {
      const u = wide * (i / 5 - 1), v = nose + (tail - nose) * j / 28;
      const a = x + c * u + s * v, b = z - s * u + c * v, y = parkedOn(w, a, b);
      assert.ok(Math.abs(y - car.home.y) < 0.15);
      assert.ok(!w.blocked(a, y + 0.15, b, 0.16, tall - 0.15, true), 'scenery at ' + [a,b]);
      const other = lot.overlap(a, y + 0.2, b, 0.16, tall);
      assert.ok(!other || other === car);
      if (id === 2976) {
        const { center, radius } = areas.camp;
        assert.ok(Math.hypot(a - center[0], b - center[2]) > radius, 'inside the road camp');
      }
      if (id === 1167) assert.equal(w.ground!.surfaceAt(a, b), 'asphalt');
      for (const route of routes) for (let k = 1; k < route.length; k++) {
        const [px, pz] = route[k - 1], dx = route[k][0] - px, dz = route[k][1] - pz;
        const t = Math.max(0, Math.min(1, ((a - px) * dx + (b - pz) * dz) / (dx * dx + dz * dz)));
        assert.ok(Math.hypot(a - px - dx * t, b - pz - dz * t) > half, 'lane at ' + [a,b]);
      }
    }
  });
}
