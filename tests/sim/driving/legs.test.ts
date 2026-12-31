// A dirt bike and a horse are no cars, and no toys either: how hard they pull away, stop, turn and go backwards. The golf cart does not fly over a ledge.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Button as B } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const mount = (kind: VehicleId, more: object = {}) => {
  const g = new Game(config(3), { mission: arena({ start: [kind === 'golfCart' ? -1.8 : -1.2, 0, 0], setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never), ...more }), v = g.s.vehicles[0]; let seq = 0;
  const go = (n: number, f: object = {}, each = () => {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); each(); } };
  go(1, { buttons: B.use }); for (let t = 0; t < 120 && (g.s.players[0].vehicle === null || v.settles); t++) go(1);
  assert.equal(g.s.players[0].vehicle, 0, kind);
  const to = (speed: number) => { for (let t = 0; t < 600 && v.speed < speed; t++) go(1, { moveY: 1 }); assert.ok(v.speed >= speed, `${kind} never goes ${speed} m/s`); };
  return { g, v, go, to };
};
test('they stop like something with two wheels or four legs, with either key', () => {
  for (const [kind, from, least, most] of [['dirtBike', 13.9, 9, 14], ['horse', 12, 8, 14]] as const) for (const f of [{ moveY: -1 }, { buttons: B.crouch }]) {
    const { v, go, to } = mount(kind); to(from); const z = v.position[2]; let t = 0; while (v.speed > 0.2 && t++ < 300) go(1, f);
    const far = Math.abs(v.position[2] - z); assert.ok(far > least && far < most, `${kind}: ${far.toFixed(1)} m from ${(from * 3.6).toFixed(0)} km/h`);
  }
});
test('and turn no harder than they can lean, at any speed, also with the handbrake', () => {
  for (const [kind, g] of [['dirtBike', 1.05], ['horse', 1.15]] as const) for (const speed of [4, 8, 12]) for (const buttons of [0, B.crouch]) {
    const { v, go, to } = mount(kind); to(speed); let hard = 0, was = v.yaw;
    go(40, { moveX: 1, moveY: 0.4, buttons }, () => { hard = Math.max(hard, Math.abs(v.yaw - was) * 30 * Math.abs(v.speed)); was = v.yaw; });
    assert.ok(hard < g * 9.81 * (buttons ? 1.55 : 1.02), `${kind} at ${speed} m/s: ${(hard / 9.81).toFixed(2)} g`);
  }
});
test('backwards they go at the pace of somebody who walks beside them', () => {
  for (const kind of ['dirtBike', 'horse'] as const) { const { v, go } = mount(kind); let back = 0; go(120, { moveY: -1 }, () => { back = Math.min(back, v.speed); }); assert.ok(back < -0.8 && back > -1.8, `${kind}: ${back.toFixed(1)} m/s`); }
});
test('a golf cart takes a kerb and stands before a ledge, and never flies', () => {
  for (const [high, passes] of [[0.15, true], [0.35, false]] as const) {
    const { v, go } = mount('golfCart', { buildings: [building(wall([0, high / 2, -20], [8, high / 2, 6], { kind: 'floor', build: 'slab', surface: 'concrete', health: 1e6 }))] }); let top = 0;
    go(240, { moveY: 1 }, () => { top = Math.max(top, v.position[1]); });
    assert.ok(top < high + 0.35, `${high} m: ${top.toFixed(2)} m high`); assert.equal(v.position[2] < -16, passes, `${high} m: it came to ${v.position[2].toFixed(1)}`);
  }
});
test('a horse and a dirt bike stand before a table, and take a kerb and a step', () => {
  for (const kind of ['horse', 'dirtBike'] as const) for (const [high, passes] of [[0.2, true], [0.4, true], [0.76, false], [0.9, false]] as const) {
    const { v, go } = mount(kind, { buildings: [building(wall([0, high / 2, -20], [8, high / 2, 6], { health: 1e6 }))] });
    go(150, { moveY: 1 }); const deep = -14 - (v.position[2] - outline[kind].front);
    if (passes) assert.ok(v.position[2] < -17, `${kind}, ${high} m: it came to ${v.position[2].toFixed(1)}`); else assert.ok(deep < 0.05 && deep > -1.5, `${kind}, ${high} m: ${deep.toFixed(2)} m deep in it`);
  }
});
// At 83 km/h into a hedge the bike burned, and he stood beside it as if he had parked it (film of mission 11, 31 December).
test('whoever rides a dirt bike into a wall goes over the bars and lies before it, hurt and alive; at a trot he keeps his seat', () => {
  for (const [speed, off] of [[5, false], [12, true], [20, true]] as const) {
    const far = 12 + (speed * speed) / 9, { g, v, go, to } = mount('dirtBike', { buildings: [building(wall([0, 1.5, -far - 40.5], [30, 1.5, 0.5], { health: 1e9 }))] }), [p] = g.s.players;
    to(speed); let lay = 0, most = 0, last = [...p.position], out = false;
    for (let t = 0; t < 400 && !(out && !p.floored && t > 60); t++) {
      const was = p.vehicle; go(1, { moveY: out ? 0 : v.speed > speed ? 0 : 1 });
      if (was !== null && p.vehicle === null) out = true;
      if (out) { if (p.floored) lay++; if (was === null) most = Math.max(most, Math.hypot(p.position[0] - last[0], p.position[2] - last[2])); assert.ok(p.position[2] > -far - 40 + 0.2, `${speed} m/s: he is in the wall, ${p.position}`); }
      last = [...p.position];
      if (!out && Math.abs(v.speed) < 0.3 && v.position[2] < -far - 36) break;
    }
    assert.equal(out, off, `${speed} m/s: ${out ? 'thrown' : 'still on it'}`);
    if (off) { assert.ok(lay > 10, `${speed} m/s: he lay for ${lay} ticks`); assert.ok(most < 0.5, `${speed} m/s: ${most.toFixed(2)} m in a tick`); assert.ok(p.health < 95 && p.health > 0, `${speed} m/s: ${p.health}`); assert.equal(p.floored, undefined); }
    else assert.equal(p.health, 100);
  }
});
test('nobody climbs onto a horse as onto a wall: from no side, walking or running', () => {
  for (let a = 0; a < 8; a++) for (const run of [false, true]) {
    const t = (a / 8) * 2 * Math.PI, d = run ? 6 : 2.6, g = new Game(config(3), { mission: arena({ start: [Math.sin(t) * d, 0, -Math.cos(t) * d], setup: [{ vehicle: 'horse', at: [0, 0, 0] }] } as never) }), p = g.s.players[0];
    for (let k = 0, high = 0; k < 120; k++) {
      g.input(0, keys({ seq: k + 1, moveY: 1, yaw: Math.atan2(Math.sin(t), -Math.cos(t)), buttons: (run ? B.sprint : 0) | (k % 12 < 2 && k > 6 ? B.jump : 0) })); g.tick(); high = Math.max(high, p.position[1]);
      assert.ok(p.stance !== 'mantle' && high < 1.2, `side ${a}${run ? ', running' : ''}: ${p.stance} at ${high.toFixed(2)} m`);
    }
  }
});
