import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { CourseDef } from '../../src/shared/course.ts';
import { arena, config } from './arenas.ts';

const course: CourseDef = {
  pit: 0,
  pieces: [{ id: 'floor', at: [0, 20, 0], blocks: [{ at: [0, -0.2, 0], half: [4, 0.2, 4] }], keys: [{ t: 1.5, turn: [0, -0.25, 0] }, { t: 3, turn: [0, -0.62, 0] }] }],
};

test('sixteen men on a floor that tips: whoever falls goes on falling until he is down, whatever he was about to do', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const g = new Game(config(seed), { mission: arena({ start: [0, 20, 3], course, setup: [{ spawn: { unit: 'levy', at: [-1, 20, -2], count: 16, fixed: true } }, { piece: 'floor', do: 'start' }] }), capacity: 64 }),
      a = g.s.army, v = a.view;
    for (let t = 0; t < 400; t++) {
      const was = [...v.y.slice(0, v.count)];
      g.tick();
      for (let i = 0; i < was.length; i++) if (a.hp[i] > 0 && a.vy[i] < -3) assert.ok(v.y[i] < was[i] - 0.05, `seed ${seed}, tick ${t}: man ${i} hangs at ${v.y[i].toFixed(2)} m, falling at ${a.vy[i].toFixed(1)} m/s`);
    }
    for (let i = 0; i < v.count; i++) assert.ok(!(a.hp[i] > 0) || v.y[i] > 10, `seed ${seed}: man ${i} has survived 20 m`);
  }
});
