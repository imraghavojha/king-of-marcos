import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Contact, Tracer } from '../../tools/lab/contact.ts';

test('a man beside the gallery window is on the pavement, a man below the pavement still clips', async () => {
  const mission = '13-bus-loop';
  const { game } = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  const w = game.world, x = -572.03, y = 14.27, z = -9.11;
  assert.equal(w.blocked(x, y + 0.03, z, 0.27, 1.66, true), false);
  assert.ok(w.groundHeight(x, z, y + 1, true) > y + 0.85, 'the leading foot can rest on the sill');
  const find = new Contact(game, null, {}, new Tracer(game));
  for (let t = 1; t <= 32; t++) {
    const { snapshot, events } = game.tick();
    snapshot.players[0].position = [x, t < 18 ? y : y - 0.25, z];
    snapshot.players[0].velocity = [0, 0, 0];
    find.after(t, snapshot, events, [[0, 0]]);
  }
  find.end(32);
  const sunk = find.cases.filter(c => c.key === 'p0' && c.kind === 'sunk');
  assert.equal(sunk.length, 1);
  assert.equal(sunk[0].from, 19, "the first stationary sample after the drop");
  assert.ok(sunk[0].severe && Math.abs(sunk[0].deep - 0.25) < 0.01);
});
