import test from 'node:test';
import assert from 'node:assert/strict';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { firstDay as mission } from '../../content/missions/16-first-day/index.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';

test('the forward keeps her landing clear of the shield and the groundsman runs to kneel beside her', () => {
  const m = mission(), game = new Game({ seed: 1, mission: m.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: m, capacity: 2400 });
  const { snapshot } = game.tick(), line = new Timeline();
  let helped = 0;
  for (let t = 0; t < 165; t++) {
    const f = line.read(m, { ...snapshot, tick: 30 + t, objective: { ...snapshot.objective!, id: 'breach' }, told: [{ id: 'wall/blown', at: 30 }] }, []);
    firstDay(f);
    const fallen = f.notes.find(n => n.key === 'friend/forward')!, helper = f.notes.find(n => n.key === 'friend/groundsman')!;
    assert.ok(fallen && helper);
    if (t >= 30) {
      const [x, , z] = fallen.position;
      assert.equal(fallen.pose, 'lie');
      assert.ok(Math.hypot(x + 327.1, z - 45.2) > 2);
      if (helper.pose === 'tend') {
        const d = Math.hypot(x - helper.position[0], z - helper.position[2]);
        assert.ok(d > 0.65 && d < 1.3, String(d));
        helped++;
      }
    }
  }
  assert.ok(helped >= 20);
});

test('fire still lights the broken edges behind the first attackers after the powder burns away', () => {
  const m = mission(), game = new Game({ seed: 1, mission: m.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: m, capacity: 2400 });
  const { snapshot } = game.tick(), line = new Timeline();
  for (const seconds of [6, 8, 10, 14, 18]) {
    const f = line.read(m, { ...snapshot, tick: 30 + seconds * 30, objective: { ...snapshot.objective!, id: 'breach' }, told: [{ id: 'wall/blown', at: 30 }] }, []);
    firstDay(f);
    const flames = f.notes.filter(n => n.model === 'blaze' && Math.abs(n.position[0] + 312) < 1 && n.position[1] >= -5.5);
    assert.ok(flames.some(n => n.position[2] < 39) && flames.some(n => n.position[2] > 46.5));
    assert.ok(f.notes.some(n => n.key === 'far/splinters' && (n.cd ?? 0) > 200));
  }
});
