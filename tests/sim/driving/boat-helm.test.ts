// Seen in the film of mission 7: whoever climbed over the stern of a boat vanished there and was at the wheel 5.5 m away in the same instant.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type Vec3 } from '../../../src/shared/types.ts';
import { stepMovement } from '../../../src/shared/movement.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

const LEVEL = 5;
/** `right`, `back`: where he begins, metres from the middle of the boat. */
function boards(right: number, back: number, { yaw = 0, drift = 0, aboard = false, driver = false, holds = 0 } = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw), put = (x: number, z: number): [number, number] => [x * c + z * s, z * c - x * s], [x, z] = put(right, back), start: Vec3 = [x, aboard ? LEVEL + 0.45 : LEVEL - 1.24, z];
  const g = new Game(config(3, 2), { mission: arena({ start, setup: [{ vehicle: 'glassBoat', at: [0, LEVEL, 0], yaw }] } as never) }), p = g.s.players[0], other = g.s.players[1], v = g.s.vehicles[0];
  (g.world as { waterHeight: unknown }).waterHeight = () => LEVEL;
  v.position = [0, LEVEL, 0]; other.position = [60, 0, 60]; if (driver) { v.occupants = [1]; other.vehicle = 0; other.stance = 'driving'; }
  p.position = [...start]; p.velocity = [0, 0, 0]; p.swimming = !aboard; if (aboard) p.deck = 0;
  let leap = 0, apart = 0, took = -1, well = 0, out = false, up = false, fell = false; const at = () => [p.position[0] - v.position[0], p.position[2] - v.position[2]];
  for (let t = 0; t < 240 && took < 0; t++) {
    if (drift) { v.speed = drift; v.velocity = [-s * drift, 0, -c * drift]; }
    const was = at(), f = { seq: t + 1, buttons: t > 4 && t < 8 ? B.use : 0, moveX: 0, moveY: holds, yaw, pitch: 0, weaponSlot: 0 }, mine = p.boards && !drift ? stepMovement(structuredClone(p), f, g.world) : null;
    g.input(0, f); g.input(1, { ...f, buttons: 0, moveY: 0 }); g.tick();
    // The well in the middle of the deck, with its walls: 0.8 m to each side, from 1.9 ahead to 3.3 behind. Whoever stands in it at the beginning has to get out of it first.
    const side = Math.abs((p.position[0] - v.position[0]) * c - (p.position[2] - v.position[2]) * s), behind = (p.position[0] - v.position[0]) * s + (p.position[2] - v.position[2]) * c, over = side < 0.8 && behind > -1.9 && behind < 3.3;
    if (process.env.SEE && t % 4 === 0) console.log(t, p.stance, p.deck, 'at', ((p.position[0] - v.position[0]) * c - (p.position[2] - v.position[2]) * s).toFixed(2), behind.toFixed(2), 'y', (p.position[1] - v.position[1]).toFixed(2), 'v', p.velocity.map((n) => n.toFixed(1)).join(), !!p.boards);
    if (p.deck === 0) up = true; else if (up && p.vehicle === null) fell = true;
    if (!over) out = true; else if (out && p.vehicle === null && p.deck === 0) well++;
    const is = at(); if (t >= 5) leap = Math.max(leap, Math.hypot(is[0] - was[0], is[1] - was[1]));
    if (p.vehicle === 0) took = t; else if (mine) apart = Math.max(apart, Math.hypot(mine.position[0] - p.position[0], mine.position[2] - p.position[2]));
  }
  return { fell, well, leap, took, apart, at: at().map((n) => n.toFixed(2)).join(' '), seat: v.occupants.indexOf(0) };
}
for (const [name, right, back, more] of [
  ['stands at the stern', 0.3, 3.1, { aboard: true }], ['stands at the stern of one that lies askew', -0.6, 2.8, { aboard: true, yaw: 2.2 }], ['stands at the stern of one that drifts', 0, 3, { aboard: true, drift: 1.2 }],
  ['swims up to her stern', 0.5, 5.5, {}], ['swims up to the stern of one that drifts away from him', 0.5, 5.5, { drift: 0.6 }],
  ['stands in the middle and keeps the key for ahead down', 0.1, 0, { aboard: true, holds: 1 }], ['stands at the stern and keeps it down', 0.3, 2.9, { aboard: true, holds: 1 }],
  ['swims behind the side at the stern', 2.6, 3, {}], ['swims behind it on the other side', -2.6, 3.4, { yaw: -0.8 }], ['comes as the second', 2.6, 2.6, { driver: true }], ['comes as the second from the other side', -2.6, 2.6, { driver: true }],
] as const) test(`whoever ${name} goes to his place on the boat on his own feet`, () => {
  const o = boards(right, back, more);
  assert.ok(!o.fell, 'he fell off it again'); assert.ok(o.took > 0, `he never got there: ${o.at}`); assert.ok(o.took < 190, `it took ${o.took} ticks`);
  assert.equal(o.well, 0, `${o.well} ticks in the glass well`); assert.ok(o.leap < 0.4, `${o.leap.toFixed(2)} m in one tick`); assert.ok(o.apart < 0.02, `his own machine expected him ${o.apart.toFixed(2)} m off`);
});
// Two press the key together, and the second one is nearer to the wheel. The first one stood before the well for good: his way to a passenger's place went right through the friend at the wheel.
for (const [name, right, back, more] of [
  ['before the well, beside the helmsman', 0.3, -2.45, {}], ['before the well on the other side of him', -1.15, -2.5, {}], ['beside the well on the right', 1.05, 0.5, {}], ['beside the well on the left', -1.05, 0.5, {}],
  ['at the stern', 0.2, 3.9, {}], ['before the well of a boat that lies askew', 0.4, -2.5, { yaw: 2.2 }],
] as const) test(`whoever stands ${name} finds the passenger's place while a friend is at the wheel`, () => {
  const o = boards(right, back, { ...more, aboard: true, driver: true });
  assert.ok(!o.fell, 'he fell off it'); assert.ok(o.took > 0, `he never got there: ${o.at}`); assert.ok(o.took < 190, `it took ${o.took} ticks`); assert.equal(o.seat, 1);
  assert.equal(o.well, 0, `${o.well} ticks in the glass well`); assert.ok(o.leap < 0.4, `${o.leap.toFixed(2)} m in one tick`); assert.ok(o.apart < 0.02, `his own machine expected him ${o.apart.toFixed(2)} m off`);
});
test('two who press the key together both find a place, one at the wheel and one behind him', () => {
  const g = new Game(config(1, 2), { mission: arena({ setup: [{ vehicle: 'glassBoat', at: [0, 0, 0] }] }) }), v = g.s.vehicles[0]; let seq = 0;
  const keys = (buttons = 0) => ({ seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
  // One stands over the glass, the other one beside it and nearer to the wheel.
  g.tick(); for (const [p, x] of [[g.s.players[0], 0], [g.s.players[1], 1.2]] as const) { p.position = [x, v.position[1] + 0.45, 0]; p.deck = v.id; }
  for (let t = 0; t < 240 && v.occupants.length < 2; t++) { for (const id of [0, 1]) g.input(id, keys(t < 2 ? B.use : 0)); g.tick(); }
  assert.deepEqual([...v.occupants].sort(), [0, 1], g.s.players.map((p) => `${p.position.map((n) => n.toFixed(1))} ${p.vehicle}`).join(' | '));
});
