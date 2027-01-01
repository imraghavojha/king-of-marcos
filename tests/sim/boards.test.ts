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
  const { v, p, tick } = place('pickup', [-1.7, 0, 0]); tick({ buttons: B.use });
  // Half a second at most: a step back, out of the way of the door.
  for (let t = 0; t < 15 && p.vehicle === null; t++) tick(); assert.equal(p.vehicle, 0);
  for (let t = 0; t < 9; t++) { tick({ moveY: 1 }); assert.ok(Math.abs(v.speed) < 0.05, `it drives after ${t} ticks`); }
  for (let t = 0; t < 40; t++) tick({ moveY: 1 }); assert.ok(v.speed > 4, `${v.speed}`); assert.equal(v.settles, undefined);
});
test('whoever turns away, draws or jumps on the way lets it be', () => {
  for (const [what, keys] of [['turns away', { moveY: -1, yaw: 0 }], ['aims', { buttons: B.aim }], ['jumps', { buttons: B.jump }]] as const) {
    const { p, tick } = place('bus', [0, 0, outline.bus.back + 1.1]); tick({ buttons: B.use }); for (let t = 0; t < 10; t++) tick(); assert.ok(p.boards, what);
    for (let t = 0; t < 3; t++) tick(keys); assert.equal(p.boards, undefined, what); for (let t = 0; t < 30; t++) tick(); assert.equal(p.vehicle, null, what);
  }
});
// Until 31 December the second press called him off, without a word, and whoever pressed every half second never sat in it. The key is no way back: walking away is.
test('whoever presses again on the way, once or for as long as it takes, sits in it all the same', () => {
  for (const kind of ['pickup', 'bus'] as const) for (const again of [[21], [45], [21, 45], [15, 30, 45, 60, 75, 90], [30, 60, 90]]) {
    const { p, v, tick } = place(kind, [0, 0, outline[kind].back + 1.1]); tick({ buttons: B.use });
    for (let t = 1; t < 180 && p.vehicle === null; t++) tick({ buttons: again.includes(t) ? B.use : 0 });
    assert.equal(p.vehicle, v.id, `${kind}, pressed again after ${again} ticks`);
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
test('a second press right after the first comes from impatience', () => {
  const { p, tick } = place('bus', [0, 0, outline.bus.back + 1.1]); tick({ buttons: B.use }); for (let t = 0; t < 6; t++) tick(); tick({ buttons: B.use }); assert.ok(p.boards);
});
test('a horse goes where he looks, and with his arm up it goes on along its way', () => {
  for (const [name, keys, to] of [['ahead', { moveY: 1, yaw: 1.9 }, 1.9], ['the other way', { moveY: 1, yaw: -2.8 }, -2.8], ['left of that', { moveY: 1, moveX: -1, yaw: 0.4 }, 0.4 + Math.PI / 4], ['right', { moveX: 1, yaw: 0.4 }, 0.4 - Math.PI / 2]] as const) {
    const { v, p, tick } = place('horse', [-1, 0, 0]); for (let t = 0; t < 40; t++) tick({ buttons: t ? 0 : B.use }); assert.equal(p.vehicle, 0);
    const off = () => Math.abs(Math.atan2(Math.sin(v.yaw - to), Math.cos(v.yaw - to))), from = [...v.position]; let round = 0, far = 0;
    for (let t = 0; t < 150; t++) { tick(keys); if (off() > 0.15) { round = t; far = Math.hypot(v.position[0] - from[0], v.position[2] - from[2]); } }
    assert.ok(off() < 0.05, `${name}: ${off()} rad off`); assert.ok(round < 75 && far < 7, `${name}: ${(round / 30).toFixed(1)} s and ${far.toFixed(1)} m to come round`); assert.ok(v.speed > 6, `${name}: ${v.speed}`);
    // He looks aside and shoots. The horse does not turn under him.
    const was = v.yaw; for (let t = 0; t < 30; t++) tick({ moveY: 1, yaw: to + 1.4, buttons: B.aim }); assert.ok(Math.abs(v.yaw - was) < 0.02, `${name}: it turned by ${v.yaw - was}`);
    // Back pulls it up, and it does not turn round for that.
    for (let t = 0; t < 75; t++) tick({ moveY: -1, yaw: to }); assert.ok(v.speed <= 0 && v.speed > -1.6 && Math.abs(v.yaw - was) < 0.05, `${name}: ${v.speed}`);
  }
});

/** A friend drives past him, straight on, at this speed. He stands `beside` metres from the middle of its way, with its front just past him, and presses the key. */
function passing(kind: VehicleId, speed: number, beside: number) {
  const WHERE = speed > 5 ? -40 : -14;
  const { g, p, v, tick } = place(kind, [beside, 0, WHERE], 0, [], 2), q = g.s.players[1]; let last: Vec3 = [...p.position], most = 0, ticks = 0, inside = 0;
  q.vehicle = 0; q.stance = 'driving'; v.occupants.push(1);
  const go = (keys: object = {}) => { g.input(1, { seq: 9000 + g.s.time, moveX: 0, moveY: v.speed < speed ? 1 : 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); tick(keys); };
  for (let t = 0; t < 400 && v.position[2] > WHERE + outline[kind].front - 1; t++) { p.position = [beside, 0, WHERE]; go(); }
  const yaw = Math.sign(beside) * Math.PI / 2, was = v.speed; last = [...p.position]; go({ yaw }); const offered = p.use; go({ yaw, buttons: B.use });
  while (p.vehicle === null && ticks++ < 180) { most = Math.max(most, Math.hypot(p.position[0] - last[0], p.position[2] - last[2])); if (withinVehicle(v, p.position[0], p.position[2], 0.2)) inside++; last = [...p.position]; go({ yaw }); }
  return { p, v, was, offered, most, inside, ticks, seat: Math.hypot(p.position[0] - last[0], p.position[2] - last[2]) };
}
test('beside one that rolls he runs along to its door, and into one that drives past nobody jumps', () => {
  for (const kind of ['pickup', 'sedan', 'suburban'] as const) for (const beside of [2.4, -2.4]) for (const speed of [2, 3.5]) {
    const { p, was, most, inside, ticks, seat } = passing(kind, speed, beside), what = `${kind} at ${was.toFixed(1)} m/s, ${beside} m beside it`;
    assert.ok(was > speed - 0.6 && was < speed + 0.8, what);
    assert.equal(p.vehicle, 0, `${what}: not in after ${ticks} ticks`);
    assert.ok(ticks > 8 && most < 0.3 && !inside, `${what}: ${ticks} ticks, ${most.toFixed(2)} m in one of them, ${inside} inside it`);
    assert.ok(seat < 2.9, `${what}: ${seat.toFixed(1)} m into the seat`);
  }
  for (const kind of ['pickup', 'sedan'] as const) {
    const { p, was, offered } = passing(kind, 9, 2.4);
    assert.ok(was > 7, `${was}`); assert.equal(offered ?? null, null, 'nothing is offered'); assert.equal(p.vehicle, null, `${kind} at ${was.toFixed(1)} m/s: he jumped into it`);
  }
});
