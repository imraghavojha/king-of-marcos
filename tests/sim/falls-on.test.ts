import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';
import { keys } from './driving/both.ts';

// Mission 4: the old tower goes over. It turned through a player who stood in its way for eighteen ticks, up to a metre deep, and came to rest with him inside it.

/** A tower ten metres high that goes over towards -z within two seconds, faster and faster. */
const fall = Array.from({ length: 19 }, (_, k) => { const t = (k + 1) / 10; return { t, turn: [0, -Math.min(1.5, 0.03 * Math.expm1(t * 2.1)), 0] as Vec3, ease: 'linear' as const }; });
const tower = (gentle?: true) => ({ pieces: [{ id: 'tower', at: [0, 0, -2] as Vec3, whole: true, ...(gentle && { gentle }), keys: fall, blocks: [{ at: [0, 5, 1.6] as Vec3, half: [2.6, 5, 1.6] as Vec3 }] }] });
const stands = (at: Vec3, move: { moveX?: number; moveY?: number } = {}, gentle?: true) => {
  const g = new Game(config(3, 1), { mission: arena({ start: at, course: tower(gentle) } as never) }), p = g.s.players[0], c = g.world.course!;
  let seq = 0, inside = 0, deepest = 0, leap = 0, fell = false, last = [...p.position];
  const tick = (more = {}) => { g.input(0, keys({ seq: ++seq, ...more })); g.tick(); };
  for (let t = 0; t < 5; t++) tick();
  g.runtime.act({ piece: 'tower', do: 'start' });
  for (let t = 0; t < 110; t++) {
    tick(move);
    fell ||= !!p.floored;
    // Whoever lies is as high as his shoulders are broad.
    const deep = c.overlap(...p.position, 0.12, p.floored ? 0.6 : 1.6);
    if (deep > 0.05) { inside++; deepest = Math.max(deepest, deep); }
    leap = Math.max(leap, Math.hypot(p.position[0] - last[0], p.position[2] - last[2]));
    last = [...p.position];
  }
  return { p, inside, deepest, leap, fell };
};

for (const [x, z] of [[0, -6], [0.8, -5], [-1.5, -8], [2.2, -7], [0, -10]] as const) for (const gentle of [true, undefined] as const)
  test(`a tower that comes down throws him out from under it: ${x}, ${z}${gentle ? ', one that crushes nobody' : ''}`, () => {
    const { p, inside, deepest, leap, fell } = stands([x, 0, z], {}, gentle);
    assert.ok(fell, 'it threw him');
    assert.ok(inside <= 4 && deepest < 0.3, `${inside} ticks in it, ${deepest.toFixed(2)} m deep`);
    assert.ok(leap < 0.45, `${leap.toFixed(2)} m in one tick`);
    assert.ok(Math.abs(p.position[0]) > 2.7 || p.position[2] < -12, `he is beside it at ${p.position.map((v) => v.toFixed(1))}`);
    assert.ok(p.health > 0);
  });
test('whoever stands beside it, or walks out of its way in time, keeps his feet', () => {
  assert.ok(!stands([3.4, 0, -6]).fell);
  assert.ok(!stands([1.2, 0, -6], { moveX: 1 }).fell);
});
