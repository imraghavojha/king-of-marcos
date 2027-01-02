import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Everybody gets into the two cars of the company before the player's eyes, and nobody is gone from where he stands.
const level = await levelFor('02-toll-road');
/** Ines stands so many metres beside the middle of her car, and he looks on from eight metres away. */
function watches(beside: number, seconds: number) {
  const g = new Game({ seed: 1, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  startAt(g, 'fare');
  for (let t = 0; t < 5; t++) g.tick();
  g.s.counters['fare/over'] = g.s.time;
  const car = g.runtime.vehicle('one')!, across = (d: number): Vec3 => { const x = car.position[0] + Math.cos(car.yaw) * d, z = car.position[2] - Math.sin(car.yaw) * d; return [x, g.world.groundHeight(x, z, car.position[1] + 1), z]; };
  const at = across(beside), p = g.s.players[0], eyes = across(beside + 8);
  for (let t = 0; t < seconds * 30; t++) {
    const her = g.runtime.person('ines');
    if (!her) return t / 30;
    delete g.s.errands.ines; her.position = [...at]; her.mode = 'wait';
    p.health = 100; p.position = [...eyes]; p.velocity = [0, 0, 0]; p.yaw = Math.atan2(eyes[0] - at[0], eyes[2] - at[2]);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
  }
  return Infinity;
}
test('whoever is kept a step from the door of his car gets in past whoever stands there', () => {
  const s = watches(2.05, 14);
  assert.ok(s < 12, `after ${s} s`);
});
test('whoever is ten metres from his car does not vanish while somebody looks at him', () => {
  assert.equal(watches(10, 30), Infinity);
});
