// A soldier whom the game turns round in one tick turns round in the picture: 391 times in two missions he stood the other way at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Man } from './march.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';
import type { SoldierView } from '../../../shared/types.ts';

const data = backup(), view = (yaw: number, x = 0) => ({ count: 1, id: [33], x: [x], y: [0], z: [0], yaw: [yaw], anim: [0], phase: [0], flags: [0], pose: [0] }) as unknown as SoldierView;
function follow(hz: number, seconds: number, yaw: (tick: number) => number, x: (tick: number) => number = () => 0) {
  const m = new Man(data, dressUp(data, lookOf('levy', 33)), 1, 0, 33), out: number[] = [];
  for (let k = 0; k < seconds * hz; k++) {
    const at = (k / hz) * 30, tick = Math.floor(at);
    m.sample(view(yaw(tick + 1), x(tick + 1)), 0, view(yaw(tick), x(tick)), 0, at - tick, 1 / hz, k === 0); out.push(m.yaw);
  }
  return out;
}
const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

test('he turns round, he is not turned round', () => {
  for (const hz of [30, 60, 120]) for (const by of [1.6, 2.4, 3.1, -3]) {
    const yaws = follow(hz, 1.2, (t) => (t < 15 ? .2 : .2 + by));
    const most = Math.max(...yaws.slice(1).map((y, i) => turn(y, yaws[i]))) * hz;
    assert.ok(most < 12.5, `${hz} Hz, ${by}: ${most.toFixed(1)} radians a second`);
    assert.ok(turn(yaws[Math.floor(hz * .98)], .2 + by) < .08, `${hz} Hz, ${by}: there after half a second, ${turn(yaws[Math.floor(hz * .98)], .2 + by).toFixed(2)} left`);
  }
});

test('whom the game turns slowly he follows closely, and somewhere else he looks at once as he shall', () => {
  const slow = follow(60, 2, (t) => t / 10);
  slow.forEach((y, k) => { if (k > 20) assert.ok(turn(y, k / 20) < .1, `${turn(y, k / 20).toFixed(2)} behind`); });
  const put = follow(60, 1, (t) => (t < 15 ? 0 : 3), (t) => (t < 15 ? 0 : 40));
  assert.ok(turn(put[33], 3) < .01);
});
