import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Arrivals } from '../../src/client/stage/arrivals.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';
import { SEATS } from '../../content/missions/12-quiet-floor/fire.ts';

test('a player looking at the rescued group sees exactly one person in every occupied seat through the reading', async () => {
  const mission = '12-quiet-floor', level = await levelFor(mission);
  const session = new Session({ mission, players: [{ id: 0, character: 'raghav', name: '' }], seed: 1, act: 'names' }, level());
  const g = session.game, timeline = new Timeline(), arrivals = new Arrivals();
  const expected = new Set<number>();
  let transferred = 0;
  for (let t = 0; t < 40; t++) {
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
    for (const n of f.notes) if (/^fire\/(seat\d+|blind)$/.test(n.key)) {
      const k = SEATS.findIndex(([x, , z]) => Math.hypot(x - n.position[0], z - n.position[2]) < 0.1);
      occupied.push(k);
      transferred++;
    }
    if (expected.size) assert.deepEqual(occupied.sort(), [...expected].sort(), 'tick ' + t);
  }
  assert.ok(expected.size >= 9 && transferred > 0);
});
