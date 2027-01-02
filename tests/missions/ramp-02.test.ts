import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { LIP, onSpan, rampAt } from '../../content/missions/02-toll-road/flyover.ts';

// "Block the new ramp": the blind player of 2 January manoeuvred at its lower end. Up there the car died twenty metres before the mark, and goal and mark stayed as they were: they did not know whether
// they had done it or failed.
const level = await levelFor('02-toll-road');
test('the ramp: the goal says where, and where the car dies it is done and no mark is left ahead', () => {
  const g = new Game({ seed: 5, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], c = g.runtime;
  c.act({ goto: 'out' });
  const v = c.vehicle('truck')!;
  for (const w of g.s.vehicles) w.occupants = [];
  const at = rampAt(30); v.position = [...at]; v.yaw = Math.PI / 2; v.speed = 0; v.health = 1000; v.occupants = [0]; delete v.held;
  p.vehicle = v.id; p.stance = 'driving'; p.position = [...at];
  const tick = (gas: number) => { p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: gas, yaw: Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); };
  for (let t = 0; t < 30; t++) tick(0);
  assert.match(g.s.objective!.goal!, /\btop\b/);
  assert.ok(g.s.objective!.target, 'on the way up there is a mark');
  for (let t = 0; t < 30 * 40 && !c.big; t++) tick(onSpan(v.position) ? 0 : 0.6);
  assert.ok(c.big, 'the road has begun to give');
  for (let t = 0; t < 4; t++) tick(1);
  assert.ok(v.throttleLocked, 'the car is dead');
  for (let t = 0; t < 30 * 6 && p.vehicle !== null; t++) {
    assert.ok(!/Block/.test(g.s.objective!.goal!), `it says “${g.s.objective!.goal}”, and the car does not start`);
    assert.equal(g.s.objective!.target, null, 'a mark further on says that he has not done it');
    tick(1);
  }
});
test('once he is up, nothing calls him back to the hole before the next act', () => {
  const g = new Game({ seed: 5, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], c = g.runtime;
  c.act({ goto: 'out' });
  const v = c.vehicle('truck')!;
  for (const w of g.s.vehicles) w.occupants = [];
  v.position = [...rampAt(30)]; v.yaw = Math.PI / 2; v.speed = 0; v.health = 1000; v.occupants = [0]; delete v.held;
  p.vehicle = v.id; p.stance = 'driving'; p.position = [...v.position];
  let calm = 0; g.tick();
  for (let t = 0; t < 30 * 75 && c.id === 'out'; t++) {
    const drives = p.vehicle !== null, up = !drives && ['hand', 'falls', 'look', 'over'].includes(c.big ?? '') && !p.stunt && p.position[0] > LIP - 0.2 && p.position[1] > -19.5;
    p.health = 100;
    // Up, and then down the ramp on foot.
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: drives ? (onSpan(v.position) ? 0 : 0.6) : 1, yaw: up ? -Math.PI / 2 : Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    if (!up || c.id !== 'out') continue;
    if (++calm < 4) continue;
    assert.equal(g.s.objective!.goal, '', `${calm / 30} s after he is up`);
    assert.equal(g.s.objective!.target, null);
  }
  assert.ok(calm > 60, `he was up for ${calm} ticks, ${c.big}, ${p.position}`);
});
