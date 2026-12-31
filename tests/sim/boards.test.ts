import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type PlayerState, type Vec3, type VehicleId } from '../../src/shared/types.ts';
import { outline, withinVehicle } from '../../src/shared/vehicle.ts';
import { arena, building, config, wall } from './arenas.ts';

// From behind a bus he was at its wheel within one step, eight metres further on (missions 8 and 13). He walks round it to its door now.
function place(kind: VehicleId, at: Vec3, yaw = 0, buildings: ReturnType<typeof building>[] = [], n = 1) {
  const g = new Game(config(3, n), { buildings, mission: arena({ start: at, setup: [{ vehicle: kind, at: [0, 0, 0], yaw, tag: 'car' }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0]; let seq = 0;
  const tick = (keys: object = {}, i = 0) => { p.health = 100; g.input(i, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...keys }); g.tick(); };
  for (let t = 0; t < 4; t++) { p.position = [...at]; tick(); }
  return { g, p, v, tick };
}
const KINDS: VehicleId[] = ['pickup', 'sedan', 'suburban', 'golfCart', 'dirtBike', 'bus', 'horse'];
test('from every side of every vehicle he goes to a door on his own feet, through nothing, and gets in', () => {
  for (const kind of KINDS) for (const [side, along] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) {
    const o = outline[kind], at: Vec3 = [side * (o.wide + 1.1), 0, along > 0 ? o.back + 1.1 : along < 0 ? -o.front - 1.1 : 0], { p, v, tick } = place(kind, at);
    let most = 0, last: Vec3 = [...p.position], inside = 0, ticks = 0;
    // He looks at it: with his back to a car nobody is offered one (src/sim/offers.ts).
    const yaw = Math.atan2(at[0], at[2]); tick({ yaw });
    assert.equal(p.use, 'drive', `${kind} from ${at}: nothing is offered`);
    tick({ yaw, buttons: B.use });
    while (p.vehicle === null && ticks++ < 170) {
      tick(); if (p.vehicle !== null) break;
      most = Math.max(most, Math.hypot(p.position[0] - last[0], p.position[2] - last[2])); last = [...p.position];
      if (withinVehicle(v, p.position[0], p.position[2], 0.24)) inside++;
    }
    assert.equal(p.vehicle, 0, `${kind} from ${at}: not in after ${ticks} ticks, at ${p.position}`);
    assert.ok(most < 0.3 && !inside, `${kind} from ${at}: ${most.toFixed(2)} m in a tick, ${inside} ticks inside it`);
    const step = Math.hypot(p.position[0] - last[0], p.position[2] - last[2]); // Through the door of the passenger he slides across to the wheel.
    assert.ok(step < (kind === 'bus' ? 3.6 : 2.7), `${kind} from ${at}: ${step.toFixed(1)} m into the seat`);
  }
});
test('until he sits his hands do nothing, and after that it drives', () => {
  const { v, p, tick } = place('pickup', [-1.7, 0, 0]); tick({ buttons: B.use }); assert.equal(p.vehicle, 0);
  for (let t = 0; t < 9; t++) { tick({ moveY: 1 }); assert.ok(Math.abs(v.speed) < 0.05, `it drives after ${t} ticks`); }
  for (let t = 0; t < 40; t++) tick({ moveY: 1 }); assert.ok(v.speed > 4, `${v.speed}`); assert.equal(v.settles, undefined);
});
test('whoever turns away, draws or presses again on the way lets it be', () => {
  for (const [what, keys] of [['turns away', { moveY: -1, yaw: 0 }], ['aims', { buttons: B.aim }], ['jumps', { buttons: B.jump }], ['presses again', { buttons: B.use }]] as const) {
    const { p, tick } = place('bus', [0, 0, outline.bus.back + 1.1]); tick({ buttons: B.use }); for (let t = 0; t < 10; t++) tick(); assert.ok(p.boards, what);
    for (let t = 0; t < 3; t++) tick(keys); assert.equal(p.boards, undefined, what); for (let t = 0; t < 30; t++) tick(); assert.equal(p.vehicle, null, what);
  }
});
test('with a wall before his own door he takes the other one', () => {
  const { p, v, tick } = place('sedan', [0, 0, 3.6], 0, [building(wall([-1.45, 1.2, 0], [0.1, 1.2, 4]))]); tick({ buttons: B.use });
  for (let t = 0; t < 120 && p.vehicle === null; t++) { tick(); if (p.vehicle === null) assert.ok(p.position[0] > -1, `${p.position}`); }
  assert.equal(p.vehicle, v.id);
});
test('his own machine takes the same steps', () => {
  const { g, p, tick } = place('bus', [0.4, 0, outline.bus.back + 1.2]); tick({ buttons: B.use });
  let mine = structuredClone(p) as PlayerState, worst = 0;
  for (let t = 0; t < 60 && p.vehicle === null; t++) {
    const f = { seq: 1000 + t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }; mine = stepMovement(mine, f, g.world); tick(); if (p.vehicle !== null) break;
    worst = Math.max(worst, Math.hypot(mine.position[0] - p.position[0], mine.position[2] - p.position[2]));
  }
  assert.ok(worst < 0.002, `${worst} m apart`);
});
test('he gets out of a bus by its door', () => {
  const { p, v, tick } = place('bus', [2.2, 0, -5.1]); tick({ buttons: B.use }); assert.equal(p.vehicle, 0); for (let t = 0; t < 20; t++) tick();
  tick({ buttons: B.use }); tick(); assert.equal(p.vehicle, null); assert.ok(p.position[0] > outline.bus.wide + 0.3 && Math.abs(p.position[2] - v.position[2] + 5.1) < 0.9, `${p.position}`);
});
