import assert from 'node:assert/strict';
import test from 'node:test';
import { pull } from '../../content/missions/07-high-water/dam.ts';
import { next } from '../../content/missions/07-high-water/pins.ts';
import { wedges } from '../../content/missions/07-high-water/places.ts';
import { TOW } from '../../content/missions/07-high-water/posts.ts';
import { Session } from '../../src/lab/session.ts';
import { Button } from '../../src/shared/types.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
for (const crew of [1, 4]) test(`after falling back to the east wall, finish the brace by hand (crew of ${crew})`, () => {
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'dam', seed: 1, players }, level()).game;
  const c = g.runtime, bus = g.s.vehicles.find(v => v.tag === 'gate')!;
  pull(c, 'wedge0');
  pull(c, 'wedge2');
  for (const p of g.s.players) p.position = [472.8, -42.9, 57.2 + p.id];
  const approach = next(c);
  assert.ok(approach && approach[0] > 474);
  // A stray press while passing does not change the plan.
  c.counters['work/wedge1'] = 1;
  assert.deepEqual(next(c), approach);
  // The crew had worked the oak 37% loose when the column came up the bed.
  c.counters['work/wedge1'] = 311;
  assert.deepEqual(next(c), wedges[TOW]);
  const driver = g.s.players[crew - 1];
  driver.vehicle = bus.id;
  bus.occupants = [driver.id];
  assert.ok(next(c)![0] > bus.position[0], 'the driver still pulls the chain');
  driver.vehicle = null;
  bus.occupants = [];
  assert.deepEqual(next(c), wedges[TOW]);
  delete c.counters['work/wedge1'];
  assert.deepEqual(next(c), approach, 'a repaired brace resets the choice');
});

const still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
test('whoever has fallen into the river behind the dam is led to an end of it where he can climb out, and is out in half a minute', () => {
  for (const [x, z] of [[457, 36], [464, 38], [463, 43], [470, 35]]) {
    const s = new Session({ mission, act: 'dam', seed: 1, players: [{ character: 'raghav', id: 0, name: '' }] }, level()), g = s.game, p = g.s.players[0];
    s.step([{ ...still }]);
    p.position = [x, g.world.groundHeight(x, z, -41.6), z];
    assert.ok(p.position[1] < -42.5, 'he does not stand in the river');
    let t = 0;
    for (; t < 30 * 30 && p.position[1] < -41.9; t++) {
      const to = next(g.runtime)!;
      p.health = 100;
      // Straight at the arrow, and a jump when he comes no further.
      s.step([{ ...still, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), moveY: 1, buttons: t % 20 === 10 ? Button.jump : 0 }]);
    }
    assert.ok(p.position[1] >= -41.9, `from ${x},${z} he is still at ${p.position.map((q) => q.toFixed(1))}`);
  }
});
