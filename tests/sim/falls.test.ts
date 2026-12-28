import test from 'node:test';
import assert from 'node:assert/strict';
import { flatWorld, stepMovement } from '../../src/shared/movement.ts';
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

test('brushing the side of a ledge does not stop a long fall or spare the landing', () => {
  const world = {
    ...flatWorld,
    groundHeight: (x: number, _z: number, limit: number) => x < 0 && limit >= 3 ? 3 : 0,
    blocked: (x: number, y: number, _z: number, radius: number) => x < radius && y + 0.39 < 3,
  };
  for (const x of [0.16, 0.28, 0.45]) {
    const g = new Game(config(), { mission: arena() }), p = g.s.players[0];
    p.position = [x, 3.5, 0];
    p.velocity = [0, -16, 0];
    p.stance = 'air';
    for (let t = 1; t <= 7; t++) {
      stepMovement(p, { seq: t, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }, world, p);
      if (t < 7) assert.ok(p.velocity[1] < -16, `lost the fall at step ${t} beside the wall at ${x}`);
    }
    assert.ok(p.position[0] >= 0.31);
    assert.equal(p.position[1], 0);
    assert.ok(p.floored, 'a hard landing');
  }
});
