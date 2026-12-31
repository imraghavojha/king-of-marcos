// Between what is a step and what is a wall there is nothing. An edge of 0.395 or 0.4 m was neither: a player waded through it with both legs in the stone, in every
// mission, and so did every soldier.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';
import { keys } from './driving/both.ts';

const HEIGHTS = [0.2, 0.3, 0.36, 0.38, 0.385, 0.39, 0.395, 0.4, 0.402, 0.404, 0.406, 0.41, 0.42, 0.45, 0.5, 0.6];
/** A long block of this height across the way, six metres deep. */
const block = (high: number) => [building(wall([0, high / 2, -5], [9, high / 2, 3], { health: 1e6 }))];

test('a player steps onto a low block or stops before it, and his legs are never in it, however high it is', () => {
  for (const high of HEIGHTS) for (const buttons of [0, B.sprint, B.crouch]) for (const yaw of [0, 0.6]) {
    const g = new Game(config(3, 1), { mission: arena({ start: [0, 0, 0] } as never), buildings: block(high) }), p = g.s.players[0]; let deep = 0;
    for (let t = 1; t < 150; t++) { g.input(0, keys({ seq: t, moveY: 1, yaw, buttons })); g.tick(); const [x, y, z] = p.position; if (z < -2.02 && z > -7.98 && Math.abs(x) < 8.98) deep = Math.max(deep, high - y); }
    assert.ok(deep < 0.02, `${high} m, ${buttons ? 'other pace' : 'walking'}, ${yaw}: ${(deep * 100).toFixed(0)} cm deep in it`);
    if (high < 0.4) assert.ok(p.position[2] < -3, `${high} m is a step, and it stopped him at ${p.position[2].toFixed(2)}`);
  }
});
test('nor are a soldier\'s', () => {
  for (const high of HEIGHTS) {
    const g = new Game(config(3, 1), { mission: arena({ start: [0, 0, 2], setup: [{ spawn: { unit: 'levy', at: [0, 0, -14], count: 6 } }] } as never), buildings: block(high) }), v = g.s.army.view; let deep = 0, who = '';
    g.s.players[0].health = 1e4;
    for (let t = 1; t < 360; t++) {
      g.input(0, keys({ seq: t })); g.tick();
      for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && v.z[i] < -2.05 && v.z[i] > -7.95 && Math.abs(v.x[i]) < 8.95 && high - v.y[i] > deep) { deep = high - v.y[i]; who = `man ${i} at ${v.x[i].toFixed(2)} ${v.y[i].toFixed(2)} ${v.z[i].toFixed(2)}, tick ${t}`; }
    }
    assert.ok(deep < 0.05, `${high} m: ${(deep * 100).toFixed(0)} cm deep, ${who}`);
  }
});
