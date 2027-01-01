// The third independent review, point 5: on its side a car showed "Get out" and nothing else. W, S and Space did nothing, and nobody guessed that A and D right it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { rocking } from '../../src/client/ui/prompts.ts';
import type { PlayerState, VehicleState } from '../../src/shared/types.ts';
import { FIELDS, rollOf } from '../../src/shared/car-grid.ts';
import { Game } from '../../src/sim/index.ts';
import { Button as B } from '../../src/shared/types.ts';
import { arena, config } from '../sim/arenas.ts';
import { keys } from '../sim/driving/both.ts';

const ROLL = FIELDS.findIndex(([name]) => name === 'roll');
const car = (roll: number, more: Partial<VehicleState> = {}) => ({ id: 4, kind: 'sedan', position: [0, 0, 0], velocity: [0, 0, 0], rotation: [0, 0, 0, 1], chassis: FIELDS.map(([name, steps]) => (name === 'roll' ? Math.round(roll * steps) : 0)), health: 400, occupants: [0, 1], ...more }) as VehicleState;
const me = { id: 0, vehicle: 4 } as PlayerState;
const after = (ms: number, v: VehicleState, who = me) => { const says = rocking(); let said = false; for (let t = 0; t <= ms; t += 16) said = says(t, who, [v]); return said; };
test('it is said after two seconds on the side or the roof, and not before', () => {
  for (const roll of [1.6, -1.6, 3.1]) { assert.equal(after(1900, car(roll)), false); assert.equal(after(2100, car(roll)), true); }
});
test('never upright, on a slope, sliding, to a passenger, in a wreck, on a bike or a horse', () => {
  for (const v of [car(0), car(0.5), car(1.6, { velocity: [5, 0, 0] }), car(1.6, { health: 0 }), car(1.4, { kind: 'dirtBike', chassis: undefined }), car(1.6, { kind: 'horse', chassis: undefined })]) assert.equal(after(4000, v), false);
  assert.equal(after(4000, car(1.6), { id: 1, vehicle: 4 } as PlayerState), false);
  assert.equal(after(4000, car(1.6), { id: 0, vehicle: null } as PlayerState), false);
});
test('what it says is true: in a car laid on its side W, S and Space do nothing, one of the keys it shows rights it, and with that it is gone', () => {
  for (const moveX of [1, -1]) {
    const g = new Game(config(3), { mission: arena({ start: [-1.8, 0, 0], setup: [{ vehicle: 'sedan', at: [0, 0, 0] }] } as never) }), v = g.s.vehicles[0], p = g.s.players[0], says = rocking(); let seq = 0, said = false;
    const go = (n: number, f: object = {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); said = says(g.s.time * 1000 / 30, p, g.s.vehicles); } };
    go(1, { buttons: B.use }); go(60); assert.equal(p.vehicle, 0);
    v.position[1] += 1; v.chassis![ROLL] = Math.round(1.5 * FIELDS[ROLL][1]); go(95);
    assert.equal(said, true, 'two seconds after it has come down');
    go(30, { moveY: 1 }); go(30, { moveY: -1 }); go(20, { buttons: B.jump }); assert.equal(said, true, 'still on its side');
    let t = 0; while (said && t < 90) { go(1, { moveX }); t++; }
    assert.ok(t > 3 && t < 60, `gone after ${t} ticks`); go(60); assert.equal(said, false); assert.ok(Math.abs(rollOf(v.chassis!)) < 0.2, 'it stands');
  }
});
