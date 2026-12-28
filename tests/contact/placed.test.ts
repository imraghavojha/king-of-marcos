import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import type { InputFrame } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/index.ts';
import { nowhere, placed } from './placed.ts';

const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const mission = (): Mission => ({ id: 'lab-placed', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
/** Thirty steps with two soldiers and a car. `spoil` is called after the tenth. */
const game = (spoil: (s: Session) => void) => {
  const s = new Session({ mission: 'lab-placed', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() });
  s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -6], fixed: true, count: 2, passive: true, group: 'one' } }); s.game.runtime.act({ vehicle: 'sedan', at: [12, 0, 0] });
  return () => { for (let t = 1; t <= 30; t++) { s.step([still]); if (t === 10) spoil(s); } return Promise.resolve(s.tick); };
};

test('a game in which everybody is somewhere runs to its end', async () => {
  assert.equal(await placed(game(() => {})), 30);
});
test('one soldier without a place ends the game at once, with his name and the act', async () => {
  // The game puts him back in the same step now (src/sim/finite.ts), so it is the putting back that ends it.
  await assert.rejects(placed(game((s) => { s.game.s.army.view.x[1] = NaN; })), /act one, step 11: one\/levy, soldier \d+, was nowhere and has been put back/);
  await assert.rejects(placed(game((s) => { s.game.s.army.view.yaw[1] = NaN; })), /act one, step 11: one\/levy, soldier \d+, is at .*NaN/);
});
test('height, direction and endless numbers count too, and so do players and cars', () => {
  const s = new Session({ mission: 'lab-placed', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), g = s.game.s, v = g.army.view;
  s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -6], fixed: true, count: 1, passive: true, group: 'one' } }); s.game.runtime.act({ vehicle: 'sedan', at: [12, 0, 0] }); s.step([still]);
  assert.equal(nowhere(g), undefined);
  for (const list of [v.x, v.y, v.z, v.yaw]) for (const bad of [NaN, Infinity]) { const was = list[0]; list[0] = bad; assert.match(nowhere(g) ?? '', /levy/); list[0] = was; }
  const y = g.players[0].position[1]; g.players[0].position[1] = NaN; assert.match(nowhere(g) ?? '', /player raghav/); g.players[0].position[1] = y;
  g.vehicles[0].position[2] = NaN; assert.match(nowhere(g) ?? '', /sedan/);
});
test('the dead may lie nowhere, and afterwards a step is an ordinary step again', async () => {
  const step = Session.prototype.step;
  assert.equal(await placed(game((s) => { s.game.s.army.hp[1] = 0; s.game.s.army.view.x[1] = NaN; })), 30);
  assert.equal(Session.prototype.step, step);
});
