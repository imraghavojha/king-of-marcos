import assert from 'node:assert/strict';
import test from 'node:test';
import { afterwards, big, moment } from '../../content/missions/02-toll-road/moment.ts';
import { LIP, TOP, Z } from '../../content/missions/02-toll-road/flyover.ts';
import { Game } from '../../src/sim/index.ts';
import { HANG, OFF, stepStunt } from '../../src/shared/stunts.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('an old catch does not pull a player up from another handhold before the arms settle', async () => {
  const mission = '02-toll-road';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const p = g.s.players[0], c = g.runtime;
  c.counters['lip/' + p.id] = c.tick - 180;
  p.position = [LIP - OFF, TOP - 0.6, Z + 0.6];
  p.stunt = { kind: 'hang', on: 2, u: 1, t: 1, n: 0, face: -Math.PI / 2 };
  const state = () => p.stunt?.kind;
  afterwards(c);
  assert.equal(state(), 'hang');
  p.position[1] = TOP - HANG;
  afterwards(c);
  assert.equal(state(), 'hang');
  p.position[2] = Z - 3.1;
  afterwards(c);
  assert.equal(state(), 'pull');
});

test('a player already jumping to the next handhold completes the arc before the late rescue', async () => {
  const mission = '02-toll-road';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const p = g.s.players[0], c = g.runtime;
  c.counters['lip/' + p.id] = c.tick - 180;
  p.position = [LIP - 2.3, TOP - 3.35, Z + 0.5];
  p.stunt = { kind: 'leap', on: 1, u: 1, t: 3, n: 18, face: -Math.PI / 2 };
  afterwards(c);
  assert.equal(p.stunt?.kind, 'leap');
  assert.equal(p.stunt?.t, 3);
  assert.equal(p.stunt?.on, 1);
});

test('spring from the falling slab to the lip without snapping up or flying over the deck', async () => {
  const mission = '02-toll-road';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const p = g.s.players[0], c = g.runtime;
  c.act({ goto: 'out' });
  g.tick();
  g.s.acts.big = { step: big.steps.findIndex((s) => s.id === 'truck'), since: c.tick, faced: 0, over: false, save: false, director: false, reaching: {}, play: null };
  c.counters['deck/car'] = 0;
  g.s.vehicles[0].held = 1;
  c.counters['deck/held'] = c.tick;
  p.position = [LIP - 2.3, TOP - 3.35, Z - 0.5];
  p.stance = 'air';
  delete p.stunt;
  moment(c);
  const state = () => g.s.players[0].stunt?.kind;
  assert.equal(state(), 'leap');
  const input = { seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
  for (let i = 0; i < 30; i++) {
    const prev = [...p.position];
    stepStunt(p, input, 0, { x: 0, z: 0, strength: 0 }, g.world.course!, () => true);
    assert.ok(Math.hypot(...p.position.map((q, k) => q - prev[k])) < 0.32, 'snapped onto the lip at ' + i);
    assert.ok(p.position[1] < TOP);
  }
  assert.equal(state(), 'hang');
  assert.ok(Math.abs(p.position[1] - TOP + HANG) < 0.02);
});
