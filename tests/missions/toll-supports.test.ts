import assert from 'node:assert/strict';
import test from 'node:test';
import { convoyWay, HOOK } from '../../content/missions/02-toll-road/places.ts';
import { Game } from '../../src/sim/index.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the convoy and the truck backing up to the chain have room for both sides below the overpass', async () => {
  const mission = '02-toll-road';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const h = g.world.ground!;
  // The road is clear at the centre even when one side of the car is in a pier.
  const check = (x: number, z: number, width: number) => {
    const y = g.world.groundHeight(x, z, -30);
    for (const sign of [-1, 0, 1]) {
      const side = z + sign * width;
      for (const j of h.nearby(x, side)) {
        if (h.solids[j + 13] !== 5) continue;
        const top = h.solidHeight(j, x, side);
        assert.ok(top < y + 0.45 || top - h.solids[j + 12] > y + 1.5, 'support through the body at ' + [x, side]);
      }
    }
  };
  for (const k of [4, 5]) {
    const a = convoyWay[k], b = convoyWay[k + 1];
    for (let x = a[0]; x <= b[0]; x += 0.25) {
      const z = a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]);
      check(x, z, handling.suburban.width);
    }
  }
  for (let x = HOOK[0] - 7; x < HOOK[0] + 3; x += 0.25) check(x, HOOK[2], handling.pickup.width);
});
