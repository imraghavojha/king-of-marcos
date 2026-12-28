import assert from 'node:assert/strict';
import test from 'node:test';
import { common } from '../../src/client/stage/common.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';
import { firstDay } from '../../content/missions/16-first-day/index.ts';

test('both roof ladders stay within reach from their first rung to their last', () => {
  const mission = firstDay();
  const g = new Game({ seed: 1, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 2400 });
  g.s.next = 'king';
  for (let t = 0; t < 5; t++) g.tick();
  const { snapshot } = g.tick(), f = new Timeline().read(g.mission, snapshot);
  common(f, null, 1);
  for (const [i, { foot, height }] of mission.ladders!.entries()) {
    const ladder = f.notes.find((n) => n.key === 'ladder' + i)!;
    assert.equal(ladder.height, height);
    for (const y of [0, height / 2, height]) {
      const rung = f.at(ladder.position, 0, y * Math.cos(ladder.pitch!), y * Math.sin(ladder.pitch!), ladder.yaw);
      const reach = Math.hypot(rung[0] - foot[0], rung[2] - foot[2]);
      assert.ok(reach > 0.23 && reach < 0.48, `ladder ${i} at ${y} m: ${reach} m from the climber`);
    }
  }
});
