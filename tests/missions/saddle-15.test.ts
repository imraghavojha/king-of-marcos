import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

// He got off the horse he was on, and sat on another one 3.91 m away in the same tick. Now the ride keeps him in his own saddle, and the key does not offer what would be taken back.
const level = await levelFor('15-open-gym');
const start = (act: string) => { const g = new Game({ seed: 1, mission: '15-open-gym', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, act); return g; };
const tick = (g: Game, buttons = 0) => { const p = g.s.players[0]; g.input(0, { seq: g.s.time + 1, yaw: p.yaw, pitch: 0, moveX: 0, moveY: 0, weaponSlot: 0, buttons }); g.tick(); return p; };

test('whoever has got on for the ride keeps the horse he chose, and the key offers nothing else', () => {
  const g = start('ride'), p = g.s.players[0];
  for (let i = 0; i < 5; i++) tick(g);
  const mine = g.s.vehicles.find((v) => v.tag === 'ride1')!;
  if (p.vehicle !== null) g.s.vehicles[p.vehicle].occupants = [];
  p.vehicle = g.s.vehicles.indexOf(mine); p.stance = 'driving'; p.position = [...mine.position]; mine.occupants = [0];
  // Until the ride begins he may get off again.
  for (let i = 0; i < 300 && !(g.s.counters['stays/' + mine.id] >= g.s.time); i++) tick(g);
  assert.ok(g.s.counters['stays/' + mine.id] >= g.s.time, 'the ride has begun'); tick(g);
  let was = [...p.position];
  for (let i = 0; i < 90; i++) {
    tick(g, i % 12 < 2 ? Button.use : 0);
    assert.equal(p.vehicle === null ? undefined : g.s.vehicles[p.vehicle].tag, 'ride1', `tick ${i}`);
    assert.notEqual(p.use, 'drive', `tick ${i}: it offers to get off`);
    assert.ok(Math.hypot(p.position[0] - was[0], p.position[2] - was[2]) < 1.5, `tick ${i}: he is somewhere else`);
    was = [...p.position];
  }
});
test('out on the field he may get off', () => {
  const g = start('field'); let p = g.s.players[0];
  for (let i = 0; i < 40; i++) p = tick(g);
  assert.ok(p.vehicle !== null); assert.equal(p.use, 'drive');
  tick(g, Button.use); for (let i = 0; i < 20; i++) tick(g);
  assert.equal(p.vehicle, null);
});
