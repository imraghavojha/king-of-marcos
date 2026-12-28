import test from 'node:test';
import assert from 'node:assert/strict';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { blockedOn, lead, on, stands, way, type Led, type Way } from '../../src/sim/mover.ts';
import { arena, building, config, wall } from './arenas.ts';

// Whoever a mission leads goes through nothing: not through a wall, not through what somebody has put in his way, not through another rider.
const wide = (x: number, z: number, half: number): Panel => wall([x, 1.5, z], [half, 1.5, 0.1]);
const STRAIGHT = way([[0, 20], [0, -20]]);
const far: Vec3 = [30, 0, 30];
function play(panels: Panel[], led: { w: Way; opt: Led }[], ticks: number, during?: (g: Game, t: number) => void) {
  const g = new Game(config(4), { mission: arena({ start: far }), buildings: panels.length ? [building(...panels)] : [], capacity: 32 }), v = g.s.army.view;
  g.tick();
  for (const { w, opt } of led) { const p = on(w, opt.from ?? 0, opt.side); g.runtime.act({ spawn: { unit: 'cavalry', at: [p.x, 0, p.z], fixed: true, group: 'a', pose: 'guard', yaw: p.yaw } }); }
  let inside = 0, close = 9, step = 0;
  const path: string[] = [], s: number[] = [];
  for (let t = 0; t < ticks; t++) {
    g.s.players[0].position = [...far];
    during?.(g, t);
    const was = led.map((_, i) => [v.x[i], v.z[i]]);
    g.tick();
    led.forEach(({ w, opt }, i) => { s[i] = lead(g, i, w, 'led/' + i, { ...opt, pace: (s[i] ?? 0) > w.length - 1 && !opt.back ? 0 : opt.pace }); });
    led.forEach((_, i) => {
      if (stands(g, v.x[i], v.y[i], v.z[i], v.yaw[i])) inside++;
      if (t) step = Math.max(step, Math.hypot(v.x[i] - was[i][0], v.z[i] - was[i][1]));
      for (let j = 0; j < i; j++) close = Math.min(close, Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]));
      if (t % 20 === 0) path.push(v.x[i].toFixed(4) + ' ' + v.z[i].toFixed(4));
    });
  }
  return { g, s, inside, close, step, path };
}

test('a way has round corners, counts its metres, and goes straight on behind its end', () => {
  const w = way([[0, 0], [0, -20], [20, -20]]);
  assert.ok(w.length > 32 && w.length < 40, `${w.length} m`);
  let yaw = on(w, 0).yaw;
  for (let s = 0.4; s < w.length; s += 0.4) { const p = on(w, s); assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw - yaw), Math.cos(p.yaw - yaw))) < 0.2, `at ${s}`); yaw = p.yaw; }
  assert.ok(Math.abs(on(w, 0, 1).x - 1) < 0.01, 'to its right');
  assert.ok(on(w, w.length + 5).x > 24.9);
  const lay = way([[0, 0], [0, -20]], [100, 120]);
  assert.ok(Math.abs(on(lay, 110).z + 10) < 1e-6, 'somebody else counts');
});

test('at full gallop, and nothing in the way: as fast as he was told to be', () => {
  const r = play([], [{ w: STRAIGHT, opt: { pace: 11.5 } }], 90);
  assert.ok(r.s[0] > 33 && r.s[0] < 36, `${r.s[0]} m in three seconds`);
  assert.ok(r.step < 0.42, `${r.step} m in a tick`);
});

test('the test of a way finds a wall that only the croup or the head would touch', () => {
  const g = play([wide(0.8, 0, 0.6)], [], 1).g;
  assert.equal(blockedOn(g, STRAIGHT, 0, [-1.5]), undefined);
  const hit = blockedOn(g, STRAIGHT, 0);
  assert.ok(hit && Math.abs(hit.z) < 2, JSON.stringify(hit));
});

test('a wall that somebody has put in his way: he goes beside it and does not touch it', () => {
  const r = play([wide(0.4, 0, 1.2)], [{ w: STRAIGHT, opt: { pace: 11.5 } }], 150);
  assert.equal(r.inside, 0);
  assert.ok(r.s[0] > 38, `he got ${r.s[0]} m far`);
});

test('no way past it: he stops before it, waits, and is never let through', () => {
  const r = play([wide(0, 0, 14)], [{ w: STRAIGHT, opt: { pace: 11.5 } }], 600);
  assert.equal(r.inside, 0);
  assert.ok(r.s[0] > 15 && r.s[0] < 19, `he stands at ${r.s[0]} m`);
});

test('two pairs meet at full gallop and pass each other', () => {
  const ride = (back: boolean, k: number) => ({ w: STRAIGHT, opt: { pace: 11.5, back, side: (back ? -1 : 1) * (k ? 2.3 : 0.6), from: back ? 40 - (k ? 0 : 4) : k ? 0 : 4 } });
  const r = play([], [ride(false, 0), ride(false, 1), ride(true, 0), ride(true, 1)], 100);
  assert.ok(r.close > 0.75, `${r.close} m from middle to middle`);
  assert.ok(r.s[0] > 36 && r.s[2] < 4, `${r.s}`);
});

test('twice the same', () => {
  const once = () => play([wide(0.4, 0, 1.2)], [0, 1, 2].map((k) => ({ w: STRAIGHT, opt: { pace: 11.5, side: k * 1.7, from: k * 3 } })), 120).path.join();
  assert.equal(once(), once());
});

test('a car that touches a rider before the first or behind the last place of his way does not throw him back onto it', () => {
  for (const back of [true, false]) {
    const touch = (g: Game, t: number) => { if (t > 30 && t % 10 === 0) { const v = g.s.army.view; v.x[0] += 0.12; g.s.counters['horse/shift/' + v.id[0]] = g.s.time; } };
    const w = way([[0, 20], [0, -20]], [100, 140]), r = play([], [{ w, opt: { pace: 11.5, back, from: back ? 108 : 132 } }], 75, touch);
    assert.ok(back ? r.s[0] < 85 : r.s[0] > 140, `he is at ${r.s[0]} m`);
    assert.ok(r.step < 0.6, `${r.step} m in a tick`);
  }
});
