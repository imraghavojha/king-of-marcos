import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { groups } from '../../content/missions/13-bus-loop/places.ts';
import { along } from '../../content/missions/13-bus-loop/crowd.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';

test('the whole Jackson group clears the barrier and canopy posts on the way to the bus', async () => {
  const level = await levelFor('13-bus-loop');
  const g = new Game({ seed: 2, mission: '13-bus-loop', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const s = structuredClone(g.tick().snapshot), leader = s.people!.find((p) => p.id === 'jackson')!;
  const cues = new Map([['found/jackson', 1]]);
  for (let tick = 1; tick <= 900; tick++) {
    const { at, end } = along(groups.jackson.way, tick * 3.3 / 30);
    leader.position = at;
    if (end && !cues.has('queue/jackson')) cues.set('queue/jackson', tick);
    s.tick = tick;
    const f = new Frame(g.mission, s, cues, 'queue', tick / 30);
    busLoop(f);
    const students = f.notes.filter((n) => /^jackson\d+$/.test(n.key));
    assert.equal(students.length, groups.jackson.people - 1);
    for (const { key, position: [x, , z] } of [...students, { key: 'lead', position: at }]) {
      if (z < -60) continue; // Below the outside stair.
      const ground = g.world.groundHeight(x, z, 14.5);
      assert.ok(!g.world.blocked(x, ground + 0.12, z, 0.27, 1.57, true), `${key} blocked at ${x}, ${z} on tick ${tick}`);
    }
    if (f.age('queue/jackson') > 4) return;
  }
  assert.fail('the group did not reach the queue');
});
