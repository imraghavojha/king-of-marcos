import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';

const built = existsSync('assets/built/' + INDEX_PATH);
for (const crew of [1, 4]) test('both neighbours cross the first lot in sight, crew ' + crew, { skip: !built }, async () => {
  const { levelFor } = await import('../../tools/lab/level.ts'), { Session } = await import('../../src/lab/session.ts');
  const { Stage } = await import('../../tools/lab/witness.ts'), { quietHours } = await import('../../src/client/stage/missions/01.ts');
  const mission = '01-quiet-hours', players = CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' }));
  const s = new Session({ mission, players, seed: 1, act: crew === 1 ? 'home' : 'run' }, (await levelFor(mission))());
  const stage = new Stage(quietHours), { game } = s, p = game.s.players[0];
  const pair = ['runner4', 'runner2'].map(id => ({ id, seen: 0, entered: 0 }));
  // First the foot of the stairs, then the door from inside and out.
  // In the solo game the horn sounds halfway between the two starts.
  function stand(x: number, z: number, ticks: number) {
    for (let i = 0; i < ticks; i++) {
      p.position = [x, -31.86, z];
      p.velocity = [0, 0, 0];
      const { snapshot, events } = s.step([]);
      if (s.tick % 3) continue;
      const frame = stage.read(game, snapshot, events);
      for (const r of pair) {
        const actor = frame.notes.find(n => n.key === 'person:' + r.id);
        assert.ok(actor, r.id + ' disappeared at ' + s.tick);
        assert.equal(actor.role, 'resident');
        const [a, b, c] = actor.position;
        assert.ok(!game.world.blocked(a, b + 0.05, c, 0.22, 1.55), r.id + ' in a wall at ' + actor.position);
        if (a > 3547 && a < 3564 && actor.pose === 'run' && !game.world.covered(x, -30.31, z, a, b + 1.25, c)) r.seen += 3;
        if (!r.entered && a > 3564) r.entered = s.tick;
      }
    }
  }
  stand(3537.5, -275.5, 45);
  assert.equal(game.s.told.some(m => m.id === 'home/crossLot'), false);
  stand(3543.5, -281.5, 40);
  const first = game.s.told.find(m => m.id === 'home/crossLot')?.at;
  assert.ok(first && !game.s.told.some(m => m.id === 'home/nextAcross'));
  if (crew === 1) game.runtime.act({ goto: 'run' });
  stand(3546.5, -284.5, 55);
  stand(3551.5, -287.5, 60);
  stand(3555.5, -288.5, 150);
  assert.equal(game.s.told.find(m => m.id === 'home/crossLot')?.at, first);
  for (const r of pair) assert.ok(r.seen >= 90 && r.entered, JSON.stringify(r));
  assert.ok(pair[1].entered - pair[0].entered >= 30);
});
