import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { loadScore } from '../../src/client/stage/missions.ts';

for (const [mission, keys] of [
  ['10-epiphany', ['alleyTurnfire', 'alleyDoorfire', 'basketLight0']],
  ['13-bus-loop', ['floor0fire', 'floor1fire', 'floor2fire', 'upperWalkfire', 'porchFire']],
] as const) test(mission + ' can see around the corner in stages from the opening', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]), { world } = s.game;
  const frame = new Stage((await loadScore(mission))!).read(s.game, snapshot, events);
  let from = snapshot.players[0].position;
  if (mission === '10-epiphany') {
    const [x, y, z] = frame.notes.find(n => n.key === 'alleyTurnfire')!.position;
    const next = frame.notes.find(n => n.key === 'alleyDoorfire')!.position;
    const distance = Math.hypot(from[0] - x, from[2] - z);
    for (const left of [0.5, 1, 1.5, 2]) {
      const a = x + left * (from[0] - x) / distance;
      const b = z + left * (from[2] - z) / distance;
      assert.ok(!world.covered(a, y - 0.18 + 1.55, b, ...next), 'second lantern hidden with ' + left + ' m to go');
    }
  }
  for (const key of keys) {
    const light = frame.notes.find(n => n.key === key)!;
    assert.ok(light, key);
    assert.ok(!world.covered(from[0], from[1] + 1.55, from[2], ...light.position), key);
    if (key === keys.at(-1)) break;
    const [x, y, z] = light.position;
    const floor = world.groundHeight(x, z, y + 0.4);
    assert.ok(Math.abs(y - 0.18 - floor) < 0.05, key);
    assert.ok(!world.blocked(x, floor + 0.04, z, 0.25, 1.6), key);
    from = [x, floor, z];
  }
});
