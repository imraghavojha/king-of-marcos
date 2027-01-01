// The second independent review: health 0 at 47 to 61 km/h, and the driver stood beside his vehicle at 0 km/h, unhurt, while the wreck rolled on for 18 to 30 m. So nobody could stay in a burning car either.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type VehicleId } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { keys } from './both.ts';

const rolls = (kind: VehicleId, kmh: number, crew = 1) => {
  const g = new Game(config(4, crew), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never) }), v = g.s.vehicles[0]; let seq = 0;
  v.occupants = []; for (const p of g.s.players) { p.vehicle = 0; p.stance = 'driving'; v.occupants.push(p.id); }
  v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  const go = (n: number, f: object = {}) => { for (let t = 0; t < n; t++) { seq++; for (const p of g.s.players) g.input(p.id, keys({ seq, ...f })); g.tick(); } };
  go(5, { moveY: 1 }); return { g, v, go, p: g.s.players[0] };
};
for (const kind of ['pickup', 'suburban', 'sedan', 'bus', 'golfCart'] as const) test(`${kind}: it breaks at speed, and whoever sits in it rolls on in it, burns, and gets out when he wants to`, () => {
  const { v, go, p } = rolls(kind, kind === 'golfCart' ? 22 : 55), at = [...v.position]; v.health = 0; go(30, { moveY: 1 });
  assert.equal(p.vehicle, 0, 'he is still in it'); assert.equal(p.health, 100, 'nothing hurts yet');
  assert.ok(Math.hypot(v.position[0] - at[0], v.position[2] - at[2]) > 3 && Math.hypot(p.position[0] - v.position[0], p.position[2] - v.position[2]) < 5, 'it rolls on with him');
  // As down a hill: with a foot on the brake the slow ones stand before it is hot.
  for (let t = 0; t < 75; t++) { v.speed = v.driveSpeed = Math.max(v.speed, 4); go(1); } assert.ok(p.health < 95 && p.health > 40, `it burns him: ${p.health}`);
  go(60, {}); go(1, { buttons: B.use }); go(20); assert.equal(p.vehicle, null, 'out by the key'); const left = p.health; go(60); assert.equal(p.health, left, 'and beside it nothing burns him');
});
// The third review (4, golf cart): he sat still in a burning wreck, lost 4 every half second and was down after 12 s. And mission 3 waited for ever for it to be left.
for (const [kind, crew] of [['pickup', 4], ['suburban', 4], ['sedan', 2], ['bus', 4], ['golfCart', 2], ['golfCart', 1]] as const) test(`${kind}, ${crew} in it: a wreck that stands is left without a key, by the doors, and burns nobody`, () => {
  const { g, v, go } = rolls(kind, 3); v.health = 0; go(150);
  assert.equal(v.occupants.length, 0, 'empty'); for (const p of g.s.players) { assert.equal(p.vehicle, null); assert.equal(p.health, 100); assert.ok(p.stance === 'stand' && !p.floored, p.stance); }
  for (const p of g.s.players) for (const q of g.s.players) if (p.id < q.id) assert.ok(Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]) > 0.5, 'nobody in anybody');
});
// Seen in the film of mission 3: he got out of it by himself and stood half a metre from the fire, with the flames at his arm.
for (const kind of ['pickup', 'suburban', 'sedan', 'golfCart'] as const) test(`${kind}: whoever has climbed out of a wreck steps away from the fire, and obeys his keys again after a third of a second`, () => {
  const { v, go, p } = rolls(kind, 20), gap = () => Math.abs((p.position[0] - v.position[0]) * Math.cos(v.yaw) - (p.position[2] - v.position[2]) * Math.sin(v.yaw)) - outline[kind].wide;
  v.health = 0; for (let t = 0; t < 200 && p.vehicle !== null; t++) go(1); go(12); assert.ok(gap() > 1.1, `${gap().toFixed(2)} m from it`);
  const at = [...p.position]; go(12, { moveY: 1, yaw: 0 }); assert.ok(at[2] - p.position[2] > 0.5, 'he walks where he wants to');
});
// Seen in the film of mission 3: broken at 40 km/h it rolled on for eight seconds, burned him all the way, and neither brake nor wheel obeyed.
for (const [kind, kmh] of [['pickup', 45], ['suburban', 45], ['sedan', 45], ['golfCart', 30], ['bus', 40]] as const) test(`${kind}: it breaks at ${kmh} km/h, he touches nothing or holds the gas, and is out of it alive and hardly burned`, () => {
  for (const f of [{}, { moveY: 1 }]) { const { v, go, p } = rolls(kind, kmh); v.health = 0; go(150, f); assert.equal(p.vehicle, null, `${(v.speed * 3.6).toFixed(0)} km/h`); assert.ok(p.health >= 75, `${p.health}`); }
});
test('a broken car still steers', () => { const { v, go } = rolls('sedan', 50); v.health = 0; const yaw = v.yaw; go(30, { moveX: 1 }); assert.ok(Math.abs(v.yaw - yaw) > 0.15, `${v.yaw - yaw}`); });
test('whoever stays in it while it rolls goes down in the end, and lies beside it', () => {
  const { v, go, p } = rolls('sedan', 30); v.health = 0; for (let t = 0; t < 400 && p.health > 0; t++) { v.speed = v.driveSpeed = 8; go(1); } go(5); assert.equal(p.health, 0); assert.equal(p.vehicle, null); assert.ok(p.stance === 'downed' || p.stance === 'dead', p.stance);
});
for (const kind of ['dirtBike', 'horse'] as const) test(`${kind}: it breaks under him at speed, and he goes on as fast, falls, is hurt and lives`, () => {
  const { v, go, p } = rolls(kind, kind === 'horse' ? 40 : 60), at = [...p.position]; v.health = 0; go(2);
  assert.equal(p.vehicle, null); assert.ok(p.floored, 'he lies'); go(45);
  const far = Math.hypot(p.position[0] - at[0], p.position[2] - at[2]); assert.ok(far > 4, `${far.toFixed(1)} m`); assert.ok(p.health < 90 && p.health > 30, `${p.health}`);
});
test('out of a car that burns, while it is still fast, he falls as out of any other', () => {
  const { v, go, p } = rolls('pickup', 70); v.health = 0; go(3); go(1, { buttons: B.use }); go(3); assert.equal(p.vehicle, null); assert.ok(p.floored && p.health < 80, `${p.floored} ${p.health}`);
});
