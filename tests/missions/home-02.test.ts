import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import { areas } from '../../content/missions/02-toll-road/places.ts';
import { ines } from '../../content/missions/02-toll-road/ines.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('Ines gets out beside the sedan and walks to the table instead of crossing the dining room in one frame', async () => {
  const mission = '02-toll-road', stage = new Stage(tollRoad);
  const s = new Session({ mission, act: 'ines', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const g = s.game, c = g.runtime, car = c.vehicle('ines')!;
  const [x, y, z] = areas.bar.center;
  // Nobody gets this far without having lifted the bar across the door, which is solid now. Begun in the middle, the game leaves it down.
  c.act({ setProp: 'bar', active: false });
  for (let t = 0; t < 30; t++) s.step([]);
  car.position = [x + 3, g.world.groundHeight(x + 3, z, y + 1), z];
  car.speed = 0;
  g.s.players[0].position = [x + 1, y, z + 2];
  Object.assign(c.counters, { 'ines/open': c.tick, 'ines/in': car.id + 1 });
  let previous: Vec3 = [...car.position];
  ines(c);
  assert.ok(c.person('ines'));
  for (let t = 0; t < 450; t++) {
    const { snapshot, events } = s.step([]);
    const note = stage.read(g, snapshot, events).notes.find(n => n.key === 'person:ines')!;
    const at = note.position;
    assert.ok(Math.hypot(previous[0] - at[0], previous[2] - at[2]) < (t ? 0.4 : 2), 'jump at tick ' + t);
    previous = [...at];
  }
  assert.ok(previous[0] < x - 6, 'never reached the dining room');
});
