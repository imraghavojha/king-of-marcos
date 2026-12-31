import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { MECHANIC, areas, truckAt, truckYaw } from '../../content/missions/01-quiet-hours/places.ts';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { shift } from '../../src/client/stage/score.ts';

test('the mechanic works across the bonnet from the player holding the jumper cables', () => {
  const [x, , z] = shift(truckAt, MECHANIC.side, 0, -MECHANIC.ahead, truckYaw);
  const [px, , pz] = areas.hood.center;
  assert.ok(Math.hypot(x - px, z - pz) > 1);
  for (const id of ['armed', 'truck']) {
    const route = mission.acts!.find((a) => a.id === id)!.arrive!.find((a) => 'person' in a && a.person === 'mechanic');
    assert.ok(route && 'person' in route && 'to' in route && Array.isArray(route.to));
    assert.ok(Math.hypot(x - route.to[0], z - route.to[2]) < 0.01);
  }
});

test('charge lights on the pickup advance with the mechanic and the cable connection', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts');
  const { quietHours } = await import('../../src/client/stage/missions/01.ts');
  const { Stage } = await import('../../tools/lab/witness.ts');
  const mission = '01-quiet-hours';
  const s = new Session({ mission, seed: 1, act: 'truck', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(quietHours);
  const lit = (seconds: number, connected = false) => {
    const props = snapshot.props!.map(p => p.id === 'cables' ? { ...p, active: !connected } : p);
    const f = stage.read(s.game, { ...snapshot, tick: snapshot.tick + seconds * 30, props }, []);
    return f.notes.filter(n => n.key.startsWith('charge/lit')).length;
  };
  const early = lit(1), half = lit(18), clipped = lit(18, true);
  assert.ok(early > 0 && half > early && clipped > half, [early, half, clipped].join(', '));
});
