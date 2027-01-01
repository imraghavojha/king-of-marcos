// The second independent review: at 31 km/h the father of mission 1 slid along at the bumper, standing. A prisoner went 31 m before a car at 60 km/h, on his feet, a friend 14 m, and nobody was hurt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { withinVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

function road(kind: VehicleId, kmh: number, x = 0, mode: 'wait' | 'follow' = 'wait') {
  const g = new Game(config(3, 2), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never) }), [p, friend] = g.s.players, v = g.s.vehicles[0];
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; friend.position = [60, 0, 60]; g.s.people.push({ id: 'father', kind: 'prisoner', position: [x, 0, -45], mode, ...(mode === 'follow' && { player: 1 }) } as never);
  const h = g.s.people[0]; let seq = 0;
  const go = (n: number, each: () => void = () => {}) => { for (let t = 0; t < n; t++) { g.input(0, keys({ seq: ++seq, moveY: v.speed * 3.6 < kmh ? 1 : 0 })); g.input(1, keys({ seq })); g.tick(); each(); } };
  v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -v.speed]; return { g, v, p, friend, h, go };
}
for (const kind of ['pickup', 'sedan', 'suburban', 'bus', 'dirtBike', 'horse'] as const) test(`${kind}: whoever of the story is hit falls, comes off to the side and gets up again; it does not push him along`, () => {
  for (const kmh of kind === 'horse' ? [35] : [31, 60]) for (const x of [0.05, 0.3]) {
    const { v, h, go } = road(kind, kmh, x); let down = 0, inside = 0, standing = 0, leap = 0, last = [...h.position];
    go(300, () => { const far = Math.hypot(h.position[0] - last[0], h.position[2] - last[2]); leap = Math.max(leap, far); if (h.down) down++; else if (far > 0.12) standing++; if (withinVehicle(v, h.position[0], h.position[2], 0)) inside++; last = [...h.position]; });
    const at = `${kmh} km/h, ${x} m from its middle: down ${down}, standing ${standing}, inside ${inside}, leap ${leap.toFixed(2)}, at ${h.position.map((q) => q.toFixed(1))}`;
    assert.ok(down > 90 && down < 120, at); assert.ok(standing <= 1, at); assert.ok(inside <= 3, at); assert.ok(leap < 0.75, at); assert.ok(!h.down && Math.hypot(h.position[0], h.position[2] + 45) < 12, at);
  }
});
test('at a crawl he steps aside and keeps his feet', () => {
  const { h, go } = road('pickup', 9, 0.3); let down = 0; go(700, () => { if (h.down) down++; }); assert.equal(down, 0); assert.ok(Math.abs(h.position[0]) > 1 && Math.abs(h.position[2] + 45) < 8, `${h.position}`);
});
test('who follows a player gets up and follows him again', () => {
  const { h, go, friend } = road('pickup', 50, 0.2, 'follow'); friend.position = [0.2, 0, -47]; go(100); friend.position = [12, 0, -45]; go(300); assert.ok(!h.down); assert.ok(Math.hypot(h.position[0] - friend.position[0], h.position[2] - friend.position[2]) < 4, `${h.position}`);
});
test('a friend who is hit is hurt by the speed, and lives; a horse at a gallop knocks him down too', () => {
  const left: number[] = [];
  for (const [kind, kmh] of [['pickup', 25], ['pickup', 60], ['horse', 45]] as const) {
    const { friend, go } = road(kind, kmh); friend.position = [0.2, 0, -45]; let lay = 0; go(200, () => { if (friend.floored) lay++; });
    assert.ok(lay > 10, `${kind} at ${kmh}: he lay for ${lay} ticks`); left.push(friend.health);
  }
  assert.ok(left[0] < 100 && left[0] > 85 && left[1] < left[0] - 8 && left[1] > 50 && left[2] < 98, left.join());
});
test('who sits in a car that drives, or is led by hand, is left alone; whom his mission takes elsewhere stands there', () => {
  const { g, v, h, go } = road('bus', 50); h.position = [0.7, v.position[1] + 0.4, -3];
  let down = 0; for (let t = 0; t < 90; t++) { go(1); if (h.down) down++; h.position = [v.position[0] + 0.7, v.position[1] + 0.4, v.position[2] - 3]; }
  assert.equal(down, 0);
  // On the bed of a pickup that backs up, right at its tail and at the side.
  const c = road('pickup', 30); let fast = 0; c.v.speed = c.v.driveSpeed = -6; c.v.velocity = [0, 0, 6];
  for (let t = 0; t < 60; t++) { c.h.position = [c.v.position[0] + 0.7, c.v.position[1] + 0.7, c.v.position[2] + 2.2]; c.g.input(0, keys({ seq: t + 1, moveY: -1 })); c.g.input(1, keys({ seq: t + 1 })); c.g.tick(); fast = Math.max(fast, -c.v.speed); assert.ok(!c.h.down, `tick ${t}`); }
  assert.ok(fast > 4.5, `${fast}`);
  const b = road('pickup', 40); b.go(200, () => { if (b.h.down === 60) b.h.position = [30, 0, 30]; }); assert.ok(!b.h.down); assert.ok(Math.hypot(b.h.position[0] - 30, b.h.position[2] - 30) < 0.1, `${b.h.position}`); void g;
});
