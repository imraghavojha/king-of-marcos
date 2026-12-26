import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { ParkedFile } from '../../src/shared/parked.ts';
import { parkedOn } from '../../src/sim/parking.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

const floor = (center: Vec3, half: Vec3) => wall(center, half, { kind: 'floor' });

// A parked car stands on the paving of a house, not in it (docs/CONTACT.md: missions 1 to 3 had twelve cars 13 to 36 cm in the ground).
const file: ParkedFile = { models: ['midsize00'], cars: [[0, 0, 0, 0.4, 372, 0]] };
for (const top of [0.17, 0.36]) test(`on a slab ${top} m high it stands on its top`, () => {
  const g = new Game(config(), { mission: arena(), parked: file, buildings: [building(floor([0, top - 0.1, 0], [8, 0.1, 8]))] }), car = [...g.world.lot!.bodies.values()][0];
  assert.ok(Math.abs(car.state.y - top) < 0.02, `${car.state.y}`); assert.ok(Math.abs(parkedOn(g.world, 1, 1) - top) < 0.02);
});
test('under a deck and without a house it stands on the ground', () => {
  for (const buildings of [[], [building(floor([0, 3, 0], [8, 0.1, 8]))]]) { const g = new Game(config(), { mission: arena(), parked: file, buildings }); assert.ok(Math.abs([...g.world.lot!.bodies.values()][0].state.y) < 0.02); }
});
