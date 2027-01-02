import assert from 'node:assert/strict';
import test from 'node:test';
import { TERRACE } from '../../content/missions/12-quiet-floor/door.ts';
import { leaves } from '../../content/missions/12-quiet-floor/places.ts';
import { life } from '../../src/client/stage/missions/12-life.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { Session } from '../../src/lab/session.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { forgetEngine } from '../../src/sim/authority.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the lookout and the four readers clear the door and gather beside the steps', async () => {
  const mission = '12-quiet-floor', level = await levelFor(mission);
  const g = new Session({ mission, seed: 1, act: 'door', players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
  const c = g.runtime, { snapshot } = g.tick();
  g.s.players[0].position = [-410, 3.18, 70];
  // As it opens in the game: nothing shut any more, and the two leaves out on the steps.
  c.act({ setProp: 'exitShut', active: false });
  for (const { id } of leaves) c.act({ piece: id, do: 'start' });
  c.counters['door/open'] = c.tick;
  // At the foot of the stairs after the fire. The lookout is closest.
  const starts: Vec3[] = [[-407.5, 3.18, 62.5], [-406.2, 3.18, 63.4], [-407, 3.18, 64.4], [-405.4, 3.18, 62.2], [-409.2, 3.18, 61.6]];
  const group = ['reader/0', 'reader/1', 'reader/2', 'reader/3', 'tally'].map((id, i) => {
    if (!c.person(id)) c.act({ person: id, kind: 'student', at: starts[i] });
    const h = c.person(id)!;
    h.position = [...starts[i]];
    h.mode = 'wait';
    delete g.s.errands[id];
    return h;
  });
  // The fixture moves the group to the lobby. Rebuild the solver at those positions.
  forgetEngine(g);
  let least = Infinity;
  for (let i = 0; i < 840; i++) {
    // The whole game, without anybody of theirs: whoever sets off before the door stands open goes the long way round through the house.
    g.s.army.hp.fill(0); g.s.players[0].health = 100; g.tick();
    for (const [j, p] of group.entries()) for (const q of group.slice(j + 1)) {
      least = Math.min(least, Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]));
    }
    if (i === 360) {
      const f = new Frame(g.mission, snapshot, new Map(), 'door', i / 30);
      f.actor('person:tally', 'student', group[4].position, 'run', 1.2);
      life(f, false);
      const boy = f.notes.find((n) => n.key === 'person:tally')!;
      assert.equal(boy.pose, 'run');
      assert.equal(boy.yaw, 1.2);
    }
  }
  assert.ok(least > 0.6, 'closest pair ' + least);
  for (const h of group) assert.ok(TERRACE.some(([x, y, z]) =>
    Math.hypot(h.position[0] - x, h.position[1] - y, h.position[2] - z) < 1), h.id + ' at ' + h.position);
});
