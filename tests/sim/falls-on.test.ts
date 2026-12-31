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
// Missions 2 and 6: a slab came down on soldiers and went through them. They stayed inside it, and seconds later they stood at its edge, up to eleven metres away in one tick.
// The player stands close by: beyond 85 m of him nobody has a body in the engine.
const under = (at: Vec3[], piece: 'tower' | 'gate' = 'tower') => {
  const slides = { pieces: [{ id: 'tower', at: [0, 0, -2] as Vec3, whole: true, keys: [{ t: 8, move: [0, 0, -8] as Vec3, ease: 'linear' as const }], blocks: [{ at: [0, 1.5, 1.6] as Vec3, half: [2.6, 1.5, 0.3] as Vec3 }] }] };
  const g = new Game(config(3, 1), { mission: arena({ start: [14, 0, -6], course: piece === 'tower' ? tower() : slides } as never) }), a = g.s.army, b = a.view, c = g.world.course!;
  let seq = 0; const tick = () => { g.input(0, keys({ seq: ++seq })); g.tick(); };
  for (const p of at) g.runtime.act({ spawn: { unit: 'levy', count: 1, at: p, fixed: true, pose: 'guard' } });
  // They look another way, and stay where they are.
  for (let i = 0; i < at.length; i++) a.passive[i] = 1;
  for (let t = 0; t < 5; t++) tick();
  g.runtime.act({ piece: 'tower', do: 'start' });
  const all = at.map(() => ({ inside: 0, leap: 0 })), last = at.map((_, i) => [b.x[i], b.z[i]]);
  for (let t = 0; t < 400; t++) {
    tick();
    for (let i = 0; i < at.length; i++) {
      if (a.hp[i] > 0) { if (c.overlap(b.x[i], b.y[i], b.z[i], 0.12, 1.6) > 0.05) all[i].inside++; all[i].leap = Math.max(all[i].leap, Math.hypot(b.x[i] - last[i][0], b.z[i] - last[i][1])); }
      last[i] = [b.x[i], b.z[i]];
    }
  }
  return at.map((_, i) => ({ ...all[i], alive: a.hp[i] > 0, at: [b.x[i], b.z[i]] }));
};
test('a tower that comes down kills the soldier under it, goes through nobody, and leaves alone who stands beside it', () => {
  const men = under([[0, 0, -6], [1.2, 0, -9], [-1.6, 0, -4.5], [4.2, 0, -7]]);
  for (const [n, m] of men.entries()) assert.ok(m.inside < 5 && m.leap < 0.5, `soldier ${n}: ${m.inside} ticks inside it, ${m.leap.toFixed(2)} m in one tick`);
// The first stays where he is. The two others go for the player, and may be out from under it by then.
  assert.ok(!men[0].alive && men[3].alive, JSON.stringify(men));
});
test('a wall that slides at a walk pushes soldiers before it and hurts nobody', () => {
  const [m] = under([[0, 0, -4]], 'gate');
  assert.ok(m.alive && m.inside < 5 && m.leap < 0.5, JSON.stringify(m));
});
test('a soldier closed in by something solid is not beamed out of it before the eyes of a player', () => {
  for (const half of [3, 5]) {
    const g = new Game(config(3, 1), { mission: arena({ start: [0, 0, 0], course: { pieces: [{ id: 'slab', at: [0, 0, -20], whole: true, keys: [], blocks: [{ at: [0, 1.2, 0], half: [half, 1.2, half] }] }] } } as never) }), a = g.s.army, b = a.view;
    let seq = 0, leap = 0; const tick = () => { g.input(0, keys({ seq: ++seq })); g.tick(); };
    g.runtime.act({ spawn: { unit: 'levy', count: 1, at: [12, 0, -20], fixed: true } });
    for (let t = 0; t < 3; t++) tick();
    b.x[0] = 0; b.y[0] = 0; b.z[0] = -20; g.runtime.act({ alert: true });
    for (let t = 0, x = 0, z = -20; t < 90; t++) { tick(); leap = Math.max(leap, Math.hypot(b.x[0] - x, b.z[0] - z)); x = b.x[0]; z = b.z[0]; }
    assert.ok(leap < 0.5, `${half} m: he went ${leap.toFixed(2)} m in one tick`);
    assert.equal(a.hp[0], 0);
  }
});
test('a tower that comes down crushes a car under it, and its driver is out before', () => {
  for (const driver of [false, true]) {
    const g = new Game(config(3, 1), { mission: arena({ start: driver ? [1.6, 0, -7] : [14, 0, -6], course: tower(), setup: [{ vehicle: 'sedan', at: [0, 0, -7] }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0], c = g.world.course!;
    let seq = 0, leap = 0, inside = 0; const tick = () => { g.input(0, keys({ seq: ++seq })); g.tick(); };
    for (let t = 0; t < 5; t++) tick();
    if (driver) { p.vehicle = 0; v.occupants = [p.id]; p.position = [...v.position]; }
    for (let t = 0; t < 5; t++) tick();
    const at = [...v.position]; let last = [...p.position];
    g.runtime.act({ piece: 'tower', do: 'start' });
    for (let t = 0; t < 160; t++) {
      tick();
      if (p.vehicle === null) { leap = Math.max(leap, Math.hypot(p.position[0] - last[0], p.position[2] - last[2])); if (c.overlap(...p.position, 0.12, p.floored ? 0.6 : 1.6) > 0.05) inside++; }
      last = [...p.position];
    }
    assert.equal(v.health, 0); assert.ok(Math.hypot(v.position[0] - at[0], v.position[2] - at[2]) < 0.6, 'it stays where it is');
    if (driver) assert.ok(p.vehicle === null && p.health > 0 && p.health < 100 && leap < 1.5 && inside < 8, `he: ${p.health}, ${leap.toFixed(2)} m in a tick, ${inside} ticks in it`);
  }
});
