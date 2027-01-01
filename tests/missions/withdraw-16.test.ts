import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';

test('the fourteen at the gate leave around Derrick even when everyone turns away', {
  skip: existsSync('assets/built/city') ? false : 'the city is not built here',
}, async () => {
  const level = await levelFor('16-first-day');
  const g = new Game({ seed: 1, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  startAt(g, 'quad');
  // They go through the gap in the wall: it has been blown, and the kegs, which are solid now, went with it.
  g.runtime.act({ signal: 'wall/goes' });
  const { snapshot } = g.tick(), p = snapshot.players[0];
  const cues = new Map([['breach/meet', 1], ['breach/hold', 60], ['breach/look', 80]]);
  const last = new Map<string, [number, number]>();
  p.position = [-310, -5.4, 43];
  for (let tick = 300; tick < 720; tick++) {
    p.yaw = tick % 90 < 45 ? -Math.PI / 2 : Math.PI / 2;
    const f = new Frame(g.mission, { ...snapshot, tick }, cues, tick === 300 ? 'breach' : 'quad', (tick - 300) / 30);
    firstDay(f);
    const people = f.notes.filter(n => n.key.startsWith('ours/'));
    assert.equal(people.length, 14, 'tick ' + tick);
    for (const { key, position: [x, y, z] } of people) {
      const h = g.world.groundHeight(x, z, y + 0.9);
      assert.ok(Math.abs(y - h) < 0.95, key + ' off the ground at ' + tick);
      assert.ok(!g.world.blocked(x, h + 0.35, z, 0.2, 1.2), key + ' in the wreckage at ' + tick);
      const old = last.get(key);
      if (old) assert.ok(Math.hypot(x - old[0], z - old[1]) <= 0.241, key + ' jumped at ' + tick);
      last.set(key, [x, z]);
    }
  }
  for (const [key, [x, z]] of last) assert.ok(x < -336 && z < 36, key + ' stayed in the open');
});
