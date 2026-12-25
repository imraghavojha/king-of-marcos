// What was mended in today's cars (switch off) before the release: docs/handoff/cars/page.md says why.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { Button as B, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
const KINDS: readonly VehicleId[] = ['pickup', 'sedan', 'suburban', 'bus'];
const fresh = (kind: VehicleId, kmh: number): VehicleState => ({ id: 0, kind, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, -kmh / 3.6], driveSpeed: kmh / 3.6, steer: 0, wheelSpin: 0, health: 1000, occupants: [0] });
const lot = (kind: VehicleId, cars: object[], walls = false) => {
  const g = new Game(config(3, 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }, ...cars] } as never), buildings: walls ? [building(wall([0, 1.5, -26], [9, 1.5, 0.3], { health: 1e6 }))] : [] });
  let seq = 0; const go = (n: number, f: object, each: () => void = () => {}) => { for (let i = 0; i < n; i++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); each(); } };
  go(1, { buttons: B.use }); go(1, {}); assert.equal(g.s.players[0].vehicle, 0);
  return { g, go, v: g.s.vehicles[0], o: g.s.vehicles[1] };
};
const saloon = (at: number[], yaw = Math.PI / 2, more = {}) => ({ vehicle: 'sedan', at, yaw, ...more });
test('nobody drives through another car: it is pushed aside, both lose for it, and nobody dies of it', () => {
  for (const kind of KINDS) {
    const { go, v, o } = lot(kind, [saloon([0.4, 0, -22])]); v.speed = v.driveSpeed = 14;
    const full = v.health; let through = false, least = 99;
    go(60, { moveY: 0.3 }, () => { through ||= v.position[2] < o.position[2]; least = Math.min(least, v.speed); });
    assert.ok(!through, kind); assert.ok(o.position[2] < -24, `${kind} pushes it ${(-22 - o.position[2]).toFixed(1)} m`); assert.ok(least < 13 && least > 2, `${kind}: ${least.toFixed(1)} m/s left`);
    assert.ok(o.health > 0 && o.health < 350 && v.health > full * 0.7, `${kind}: ${v.health} ${o.health}`);
  }
});
test('a car against a wall holds whoever pushes it, and he gets away backwards', () => {
  for (const kind of KINDS) {
    const { go, v, o } = lot(kind, [saloon([0, 0, -23])], true);
    go(240, { moveY: 1 }); assert.ok(v.position[2] > o.position[2] + 1.5, `${kind} stands at ${v.position[2].toFixed(1)}, the saloon at ${o.position[2].toFixed(1)}`); assert.ok(v.health > 0, kind);
    const at = v.position[2]; go(90, { moveY: -1 }); assert.ok(v.position[2] > at + 4, `${kind} came ${(v.position[2] - at).toFixed(1)} m back`);
  }
});
test('whoever is put into another car drives out of it', () => {
  for (const f of [{ moveY: 1 }, { moveY: -1 }]) { const { go, v } = lot('pickup', [saloon([0.5, 0, 0.8], 0.3)]); go(150, f); assert.ok(Math.hypot(v.position[0], v.position[2]) > 6, `${f.moveY}: ${v.position}`); }
});
test('two cars without a soul in them are left alone, as missions send them', () => {
  const { go, g } = lot('bus', [saloon([40, 0, -20], 0, { tag: 'a' }), saloon([40, 0, -45], 0), { patrol: 'a', route: [[40, 0, -80]], speed: 9 }]);
  go(240, {}); assert.equal(g.s.vehicles[2].position[2], -45); assert.ok(g.s.vehicles[1].position[2] < -60);
});
test('the driver\'s own machine sees the same blow as the host, to the last digit', () => {
  const { go, g, v, o } = lot('pickup', [saloon([0.4, 0, -22])]); v.speed = v.driveSpeed = 14;
  let same = 0, blows = 0;
  for (let i = 0; i < 40; i++) {
    const before = structuredClone(g.s.vehicles), f = keys({ moveY: 0.3 }), mine = stepVehicle(before[0], f, { groundHeight: () => 0, boats: before });
    const fast = v.speed; go(1, { moveY: 0.3 }); if (fast - v.speed > 1) blows++;
    assert.deepEqual([mine.position[0], mine.position[2], mine.speed, mine.slip], [v.position[0], v.position[2], v.speed, v.slip]); same++;
  }
  assert.ok(same === 40 && blows >= 1 && o.position[2] < -22);
});
