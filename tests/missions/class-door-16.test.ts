import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { areas, corridorStarts } from '../../content/missions/16-first-day/places.ts';

test('room 201 is lit through the arch, with a clear turn through the door to the aisle', async () => {
  const mission = '16-first-day', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'class', seed: 1, players }, (await levelFor(mission))());
  const { game } = s;
  const { snapshot } = s.step([]);
  assert.deepEqual(snapshot.objective!.target, areas.turn201.center);
  const view = new Stage(firstDay).read(game, snapshot, []);
  const lamp = view.notes.find(n => n.key === 'hallway0')!;
  assert.ok(lamp.cd! > view.notes.find(n => n.key === 'hallway1')!.cd!);
  const [x, y, z] = corridorStarts[0];
  assert.ok(!game.world.covered(x, y + 1.55, z, ...lamp.position));
  const route = [areas.turn201, areas.door, areas.inside201, areas.board201, areas.aisle201, areas.seat];
  for (const area of route) {
    const [a, b, c] = area.center;
    assert.ok(!game.world.blocked(a, b + 0.03, c, 0.31, 1.66), 'blocked at ' + area.center);
  }
  for (const [i, point] of route.slice(1).entries()) {
    const [x, y, z] = route[i].center, [u, , v] = point.center;
    for (let j = 0; j <= 80; j++)
      assert.ok(!game.world.blocked(x + (u - x) * j / 80, y + 0.03, z + (v - z) * j / 80, 0.31, 1.66), 'blocked on leg ' + i + ' at ' + j);
  }
  for (const [at, next] of [[areas.turn201, areas.inside201], [areas.door, areas.inside201], [areas.inside201, areas.board201], [areas.board201, areas.aisle201], [areas.aisle201, areas.seat]]) {
    game.s.players[0].position = [...at.center];
    game.s.players[0].velocity = [0, 0, 0];
    assert.deepEqual(s.step([]).snapshot.objective!.target, next.center);
  }
});

test('all six walkers stay on the classroom floor from end to end of the corridor', async () => {
  const mission = '16-first-day', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'class', seed: 1, players }, (await levelFor(mission))());
  const { game } = s, { snapshot } = s.step([]), stage = new Stage(firstDay);
  for (let tick = 0; tick < 34 * 30; tick += 3) {
    const view = stage.read(game, { ...snapshot, tick }, []);
    const walkers = view.notes.filter(n => /^walker\d+$/.test(n.key));
    assert.equal(walkers.length, 6);
    for (const n of walkers) {
      const [x, y, z] = n.position;
      const floor = game.world.groundHeight(x, z, y + 0.4);
      assert.ok(Math.abs(floor - y) < 0.1, n.key + ' at ' + n.position + ', floor ' + floor);
      assert.ok(!game.world.blocked(x, y + 0.03, z, 0.28, 1.64), n.key + ' in wall at ' + n.position);
    }
  }
});
