import assert from 'node:assert/strict';
import test from 'node:test';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('on the bench and unattended paths all eight helpers hold the rope and have boards underfoot', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  const { snapshot } = g.tick();
  for (const path of [['bench', 'sky/arrows-rise'], [], ['sky/arrows-rise', 'rope/with/cook']]) {
    const told = ['rope/out', ...path].map((id) => ({ id, at: 0 }));
    const f = new Timeline().read(g.mission, { ...snapshot, tick: 150, objective: { ...snapshot.objective!, progress: 5 / 26 }, told });
    firstDay(f);
    const helpers = f.notes.filter((n) => n.key.startsWith('friend/'));
    assert.equal(helpers.length, 8);
    const line = f.notes.find((n) => n.key === 'hold')!;
    assert.equal(helpers.filter((n) => n.pose === 'pull').length, path.includes('rope/with/cook') ? 1 : 8);
    for (const n of helpers) {
      const [x, y, z] = n.position;
      assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.2, true) - y) < 0.05, n.key);
      for (const other of helpers) if (n !== other) assert.ok(Math.hypot(x - other.position[0], z - other.position[2]) > 0.66);
      if (n.pose !== 'pull') continue;
      for (const hand of [n.leftHand, n.rightHand]) {
        assert.ok(hand);
        const d = line.position[0] - hand[0];
        assert.ok(d > 0.6 && d < 4.3);
        assert.ok(Math.hypot(x - hand[0], z - hand[2]) < 0.55);
        assert.ok(hand[1] - y > 0.93 && hand[1] - y < 1.03);
      }
    }
  }
});

test('the loose end drops to the boards as the sky closes, but stays up if the crew holds on', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  const { snapshot } = g.tick();
  const height = (id: string, tick: number) => {
    const f = new Timeline().read(g.mission, { ...snapshot, tick, told: [{ id: 'rope/out', at: 0 }, { id, at: 30 }] });
    firstDay(f);
    const line = f.notes.find(n => n.key === 'skyLine')!;
    return line.position[1] + Math.sin(line.roll!) * 23 * line.size!;
  };
  const start = height('sky/closes', 30);
  assert.ok(start > 28);
  assert.ok(Math.abs(height('sky/closes', 45) - start + 1.22625) < 0.01);
  assert.ok(Math.abs(height('sky/closes', 70) - 23.27) < 0.02);
  assert.equal(height('sky/thread', 70), start);
});
