import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Arrivals } from '../../src/client/stage/arrivals.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';
import { SEATS } from '../../content/missions/12-quiet-floor/fire.ts';

test('a player looking at the rescued group sees exactly one person in every occupied seat through the reading, alive and on the grass', async () => {
  const mission = '12-quiet-floor', level = await levelFor(mission);
  const session = new Session({ mission, players: [{ id: 0, character: 'raghav', name: '' }], seed: 1, act: 'names' }, level());
  const g = session.game, timeline = new Timeline(), arrivals = new Arrivals();
  const expected = new Set<number>();
  let over = 0;
  // The whole act, and five seconds after its end: they still sit there when the last picture comes.
  for (let t = 0; t < 1500 && over < 150; t++) {
    if (!g.s.objective || g.s.objective.id !== 'names') over++;
    const { snapshot, events } = session.step([{ seq: t + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }]);
    if (t === 1) {
      const p = g.s.players[0], [x, , z] = g.runtime.prop('names')!.position;
      assert.ok(g.runtime.interact(p.position, 'use', false), 'the reader can use the page from the path');
      assert.equal(g.world.course!.overlap(...p.position, 0.3, 1.7), 0);
      assert.ok(g.world.course!.overlap(x, p.position[1], z, 0.3, 1.7) > 0.05, 'the boards hold the reader clear of the page');
    }
    const f = timeline.read(g.mission, snapshot, events);
    quietFloor(f);
    arrivals.apply(f, () => true, [[-339, -2, 43]], g.world);
    const a = g.s.army, v = a.view;
    const occupied: number[] = [];
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) {
      const k = g.s.counters['fire/seat/' + v.id[i]];
      if (k === undefined) continue;
      expected.add(k);
      occupied.push(k);
    }
    // No second one of them on the stage, in the air over the first.
    assert.deepEqual(f.notes.filter((n) => n.model === 'actor' && SEATS.some(([x, , z]) => Math.hypot(x - n.position[0], z - n.position[2]) < 0.6)).map((n) => n.key), [], 'tick ' + t);
    for (let i = 0; i < v.count; i++) for (const [k, [x, , z]] of SEATS.entries()) if (v.y[i] > -20 && Math.hypot(x - v.x[i], z - v.z[i]) < 0.6) {
      const ground = g.world.groundHeight(x, z, -2);
      // The two with the chest go past on their way out.
      if (a.hp[i] > 0 && g.s.counters['fire/seat/' + v.id[i]] === undefined) { if (process.env.NEAR) console.log('## near', t, k, Math.hypot(x - v.x[i], z - v.z[i]).toFixed(2)); continue; }
      assert.ok(a.hp[i] > 0, `tick ${t}: somebody lies dead at seat ${k}`);
      assert.ok(Math.abs(v.y[i] - ground) < 0.06, `tick ${t}: seat ${k} is ${(v.y[i] - ground).toFixed(2)} m above the grass`);
      assert.ok(v.pose[i] === 1 || a.groups[a.group[i]] === 'blind', `tick ${t}: nobody sits at seat ${k}`);
    }
    if (expected.size) assert.deepEqual(occupied.sort(), [...expected].sort(), 'tick ' + t);
  }
  assert.ok(expected.size >= 9 && over > 100, `${expected.size} of them, ${over} ticks after the end`);
});
