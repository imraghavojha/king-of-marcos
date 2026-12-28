import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { downpour } from '../../src/client/stage/missions/13-rain.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the alarm sweeps across the landing, rain stays at the windows and doors', async () => {
  const mission = '13-bus-loop', level = await levelFor(mission);
  const s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const { snapshot } = s.step([]), g = s.game;
  const read = (tick: number) => {
    snapshot.tick = tick;
    const f = new Frame(g.mission, snapshot, new Map(), 'rain', tick / 30);
    downpour(f);
    return f.notes;
  };
  const first = read(100), next = read(118);
  for (const stand of first.filter(n => n.key.startsWith('stormStand'))) {
    const [x, y, z] = stand.position;
    assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.42) - y) < 0.08, 'pole on floor at ' + stand.position);
  }
  const beam = first.find(n => n.key === 'stormBeam0')!, later = next.find(n => n.key === beam.key)!;
  assert.ok(beam.dir && later.dir && beam.dir[1] < 0 && Math.hypot(beam.dir[0] - later.dir[0], beam.dir[2] - later.dir[2]) > 1);
  assert.equal(first.filter(n => n.model === 'rainGlass').length, 22);
  for (const n of first.filter(n => n.model.startsWith('rain'))) {
    assert.ok(Math.hypot(n.position[0] + 544, n.position[2] - 6.5) > 10);
  }
  snapshot.lightsOut = 1;
  assert.ok(!read(150).some(n => n.model === 'light'));
});
