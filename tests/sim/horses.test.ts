// A horse is solid from its nose to its tail, whether it runs, turns or stands (sim/hoof.ts), and a rider's blow comes when his horse is there (sim/lance.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gait } from '../../src/shared/gait.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

gait.on = true;
const NOSE = 1.32, TAIL = 1.12, WIDE = 0.68;
/** How deep he is in it, metres. */
const inside = (g: Game, i: number) => { const b = g.s.army.view, p = g.s.players[0].position, hx = -Math.sin(b.yaw[i]), hz = -Math.cos(b.yaw[i]), ox = p[0] - b.x[i], oz = p[2] - b.z[i], on = Math.max(-TAIL, Math.min(NOSE, ox * hx + oz * hz)); return WIDE - Math.hypot(ox - hx * on, oz - hz * on); };
const horse = (at: [number, number, number]) => { const g = new Game(config(3), { mission: arena({ day: 10, setup: [{ spawn: { unit: 'cavalry', count: 1, at, fixed: true } }] as never }) }); g.tick(); return g; };

test('nobody walks or runs into a horse that stands', () => {
  for (const sprint of [0, 1]) for (const yaw of [0, 0.6, Math.PI / 2, 2.4]) for (const off of [-0.8, 0, 0.9]) {
    const g = horse([off, 0, -4]), b = g.s.army.view; let most = -9;
    for (let t = 0; t < 90; t++) { b.x[0] = off; b.z[0] = -4; b.yaw[0] = yaw; g.s.army.stun[0] = 5; g.s.players[0].health = 100; g.input(0, { seq: t + 2, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: sprint ? 1 << 3 : 0, weaponSlot: 0 }); g.tick(); most = Math.max(most, inside(g, 0)); }
    assert.ok(most < 0.05, `yaw ${yaw} off ${off}: ${(most * 100).toFixed(0)} cm in it`);
  }
});
test('one that turns round makes him room, at a walk', () => {
  const g = horse([0, 0, -4]), b = g.s.army.view, p = g.s.players[0]; let late = 0, fast = 0;
  for (let t = 0; t < 150; t++) { b.x[0] = 0; b.z[0] = -1.3; b.yaw[0] = Math.PI / 2 + Math.min(Math.PI, t * 0.05); g.s.army.stun[0] = 5; p.health = 100; const [x, , z] = p.position; g.tick(); if (inside(g, 0) > 0.05) late++; fast = Math.max(fast, Math.hypot(p.position[0] - x, p.position[2] - z)); }
  assert.ok(late < 12, `${late} ticks in it`); assert.ok(fast < 0.12, `${fast.toFixed(2)} m in a tick`);
});
test('whoever runs into the flank of a horse is shed by it, a step or two to the side, unhurt, whether it walks or stands', () => {
  for (const [pace, led] of [[0, 0], [0, 3], [1.2, 0], [2, 0]]) {
    const g = horse([-6, 0, -3]), b = g.s.army.view, p = g.s.players[0]; let deep = -9, least = 9, back = 0, against = 0, X = -1.3 * pace; const told: string[] = []; p.health = 100;
    for (let t = 0; t < 110; t++) {
      // On its way past him, at a walk. It is set where it would be, so that its own mind does not matter.
      b.x[0] = X; b.z[0] = -3; b.yaw[0] = -Math.PI / 2; b.pose[0] = led; g.s.army.stun[0] = pace ? 0 : 5; const was = p.position[2], at = X; X += pace / 30;
      g.input(0, { seq: t + 2, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick();
      const beside = Math.abs(p.position[0] - at) < 1; if (beside) { deep = Math.max(deep, inside(g, 0)); if (inside(g, 0) > -0.02 && Math.abs(p.position[2] - was) < 0.01 && Math.hypot(p.velocity[0], p.velocity[2]) > 1) against++; }
      least = Math.min(least, p.position[2]); back = Math.max(back, p.position[2] - least);
      for (const e of g.events) if (e.type === 'body' && e.player && e.what === 'stagger') told.push(`${e.cause}`);
    }
    const name = `at ${pace} m/s, pose ${led}`;
    assert.ok(told.length >= 1 && told.every((c) => c === 'body' || c === 'hands'), `${name}: ${told}`); assert.ok(back > 0.1, `${name}: ${(back * 100).toFixed(0)} cm back`); assert.ok(against < 20, `${name}: runs on the spot for ${against} ticks`); assert.ok(deep < 0.2, `${name}: ${(deep * 100).toFixed(0)} cm in it`); /* a rider who is his own master strikes him, his horse does not */ if (led) assert.equal(p.health, 100, name);
  }
});

test('a rider on his set course who may not throw him just then knocks him out of his way and does not run through him', () => {
  for (const [yaw, runs] of [[0, 0], [0, 1], [0, -1], [Math.PI, 0]]) {
    const g = new Game(config(3), { mission: arena({ setup: [{ spawn: { unit: 'cavalry', count: 1, at: [0.05, 0, 9], fixed: true } }] as never }) }), a = g.s.army, v = a.view, p = g.s.players[0];
    g.tick();
    v.x[0] = 0.05; v.z[0] = 9; p.position = [0, 0, 0]; p.yaw = yaw;
    let done = -1, met = -1, inside = 0;
    // As a mission leads him: nine metres a second, straight on.
    Object.defineProperty(g.s, 'falls', { configurable: true, enumerable: true, get: () => { if (done !== g.s.time) { done = g.s.time; v.z[0] -= 9 / 30; v.yaw[0] = 0; } return []; } });
    for (let t = 0; t < 60; t++) {
      a.passive[0] = 1; a.stun[0] = a.wind[0] = 0; a.delay[0] = 99; a.herd[0] = 1;
      g.s.counters['fall/last/0'] = g.s.time - 100;
      g.input(0, { seq: t + 1, buttons: 0, moveX: 0, moveY: met < 0 ? runs : 0, yaw, pitch: 0, weaponSlot: 0 });
      g.tick();
      const z = p.position[2] - v.z[0], on = Math.max(-1.12, Math.min(1.32, -z)), d = Math.hypot(p.position[0] - v.x[0], z + on);
      if (met < 0 && d < 0.72) met = t;
      inside += +(d < 0.45);
    }
    assert.ok(met >= 0, 'they met');
    assert.ok(!p.floored && inside <= 2, `${inside} ticks in the horse, facing ${yaw}, running ${runs}`);
    assert.ok(Math.hypot(p.position[0], 0) > 0.5, `only ${p.position[0]} m aside`);
  }
});
