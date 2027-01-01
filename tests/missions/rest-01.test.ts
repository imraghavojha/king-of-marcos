import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { court, LANE, MOUTH } from '../../content/missions/01-quiet-hours/places.ts';
import { big, run } from '../../content/missions/01-quiet-hours/run.ts';

test('whoever stops under the falling house is not pulled along, and the ceiling of the passage waits for him', async () => {
  const level = await levelFor('01-quiet-hours');
  for (const step of ['slab', 'lot']) {
    const { game } = new Session({ mission: '01-quiet-hours', seed: 1, players: CHARACTERS.slice(0, 4).map((character, id) => ({ id, character, name: '' })), act: 'run' }, level());
    game.tick();
    const { s } = game;
    s.acts.big!.step = big.steps.findIndex(q => q.id === step);
    s.time = 180;
    s.counters['run/' + step] = 60;
    const inside = step === 'slab';
    s.players.forEach((p, i) => { p.position = court(LANE + i * 0.5, inside ? -6 : MOUTH - 2); });
    const last = s.players[3], at = court(LANE, inside ? 2 : -5);
    last.position = [...at];
    last.velocity = [0, 0, 0];
    const frame = s.kit[3].frame;
    for (let tick = 0; tick < 105; tick++) {
      frame.moveY = tick < 60 ? 1 : 0;
      run(game.runtime);
      assert.deepEqual(last.position, at, step + ' tick ' + tick);
      s.time++;
    }
    // Since 24b5dae9f nobody is put anywhere else, however long he stands there: the ceiling waits for him instead.
    for (let i = 0; i < 150; i++, s.time++) run(game.runtime);
    assert.deepEqual(last.position, at, step + ': he was moved');
    if (inside) assert.equal(s.counters['run/slab/shuts'], undefined, 'and the ceiling does not come down on him');
  }
});
