import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import { deck } from '../../content/missions/02-toll-road/places.ts';

test('the burger sign is lit from the toll beam through the bank turn until its battery goes', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '02-toll-road';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const stage = new Stage(tollRoad);
  const sign = () => {
    const { snapshot, events } = g.tick();
    return stage.read(g, snapshot, events).notes.find(n => n.key === 'sign');
  };
  const p = g.s.players[0];
  p.vehicle = null;
  p.stance = "stand";
  for (const along of [0, -22, -64]) {
    p.position = deck(0, along);
    const light = sign();
    assert.ok(light?.far && light.cd);
    const [x, y, z] = light.position;
    assert.ok(Math.hypot(p.position[0] - x, p.position[1] - y, p.position[2] - z) + 5 < light.far);
  }
  g.runtime.act({ signal: 'sign/dark' });
  assert.equal(sign(), undefined);
});
