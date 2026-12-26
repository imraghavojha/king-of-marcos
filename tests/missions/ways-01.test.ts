import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { blockedOn, on } from '../../src/sim/mover.ts';

// Every way on which mission 1 leads a rider has room for the whole horse and whoever sits on it, along its whole length, with the cars that people have left there.
const built = existsSync('assets/built/' + INDEX_PATH);
test('the ways of the riders in mission 1 go through no wall and no car', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { levelFor } = await import('../../tools/lab/level.ts'), { Session } = await import('../../src/lab/session.ts');
  const { WAYS, RIDES } = await import('../../content/missions/01-quiet-hours/places.ts'), { dress } = await import('../../content/missions/01-quiet-hours/dropped.ts');
  const level = await levelFor('01-quiet-hours'), { game } = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'run' }, level());
  dress(game.runtime as unknown as Parameters<typeof dress>[0]);
  for (let i = 0; i < 5; i++) game.tick();
  const found = Object.entries(WAYS).map(([name, w]) => [name, blockedOn(game, w, -32.2)] as const).filter(([, at]) => at);
  assert.deepEqual(found, []);
  // And nobody who comes out of building 3, or stands before the shutter, sees where they begin and end.
  for (const [, , name] of RIDES)
    for (const s of [0, WAYS[name].length])
      for (const [x, z] of [[3588.5, -321.5], [3588.8, -326]]) {
        const p = on(WAYS[name], s), y = -30.6, d = Math.hypot(p.x - x, p.z - z), up = [0.2, 1.4].map((h) => Math.min(d, game.world.ray(x, y, z, (p.x - x) / d, (-32.2 + h - y) / d, (p.z - z) / d, d) >= 0 ? 0 : d));
        assert.ok(Math.max(...up) === 0, `${name} at ${s.toFixed(0)} m can be seen from ${x} ${z}`);
      }
});
