import assert from 'node:assert/strict';
import test from 'node:test';
import mission, { wayOutside } from '../../content/missions/09-top-down/index.ts';
import { areas, spot, levels } from '../../content/missions/09-top-down/places.ts';
import { clothGoal, rolls } from '../../content/missions/09-top-down/cloth.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';

function at(...positions: Vec3[]) {
  const counters = {}, objective = { id: 'cloth', goal: '' };
  return { players: positions.map((position, id) => ({ id, position, health: 100, stance: 'stand', velocity: [0, 0, 0] })),
    counters, tick: 40, g: { s: { counters, objective } },
    prop: (id: string) => ({ position: rolls[Number(id.slice(-1))], active: id !== 'roll0' }),
  } as unknown as MissionContext;
}

test('a player still inside gets the exit on their side of the building', () => {
  assert.deepEqual(wayOutside(at(areas.van.center, spot(1, -3, 6))), spot(1, -3.3, 20));
  assert.deepEqual(wayOutside(at(spot(1, -20, 5))), spot(1, -54, 5, -1));
  assert.deepEqual(wayOutside(at(spot(3, 4, 4.6))), spot(3, 8, 4.6));
  assert.deepEqual(wayOutside(at(spot(3, 8, 4.6))), spot(3, 8, -0.6));
  assert.equal(wayOutside(at(areas.van.center)), null);
});

test('the roll target is a real available pickup and the automatic breach never asks for work', () => {
  assert.deepEqual(clothGoal(at(spot(5, -7, 3))), rolls[1]);
  assert.ok(!mission.props.some(p => p.id === 'planks'));
});

test('the red floor route uses the unblocked flight on eight and six', () => {
  for (const [floor, stair] of [[8, 1.1], [6, -7.1]]) {
    const door = spot(floor, stair + 0.95, 0.6);
    const turn = spot(floor - 1, stair + 0.95, -7.4, (levels[floor - 1] - levels[floor - 2]) / 2);
    assert.deepEqual(clothGoal(at(spot(floor, -3, 4))), door);
    assert.deepEqual(clothGoal(at(door)), turn);
    assert.deepEqual(clothGoal(at(turn)), spot(floor - 1, stair - 0.95, 1.5));
  }
});
