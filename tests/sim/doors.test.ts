// docs/CONTACT.md: four people get out of one car, each at his own door, and nobody stands in anybody.
import { cars } from '../../src/shared/solid.ts';
import { interact } from '../../src/sim/players.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { handling, withinVehicle } from '../../src/shared/vehicle.ts';
import type { VehicleId } from '../../src/shared/types.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import { arena, building, config, wall } from './arenas.ts';

const KINDS: VehicleId[] = ['pickup', 'sedan', 'suburban', 'golfCart', 'bus'];
function car(kind: VehicleId, yaw: number, ...panels: ReturnType<typeof wall>[]) {
  const g = new Game(config(5, 4), { mission: arena({ start: [0, 0, 12], setup: [{ vehicle: kind, tag: 'car', at: [0, 0, 0] }] }), buildings: panels.length ? [building(...panels)] : [], capacity: 16 }), v = g.s.vehicles[0];
  v.yaw = yaw; v.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  for (const p of g.s.players) { p.position = [0.2, 0, 0.2]; assert.ok(enter(g, p), `${kind}: seat ${p.id}`); }
  return { g, v };
}
const nearest = (g: Game) => Math.min(...g.s.players.flatMap((p, i) => g.s.players.slice(0, i).map((q) => Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]))));

test('four get out of one car, first to last or last to first: nobody in anybody, nobody in the car', () => {
  for (const kind of KINDS) for (const yaw of [0, 1.1, -2.6]) for (const back of [false, true]) {
    const { g, v } = car(kind, yaw), all = back ? [...g.s.players].reverse() : g.s.players;
    for (const p of all) exit(g, p);
    assert.ok(nearest(g) >= 0.6, `${kind} ${yaw} ${back}: ${nearest(g).toFixed(2)} m apart`);
    for (const p of g.s.players) assert.ok(!withinVehicle(v, p.position[0], p.position[2], 0.3), `${kind}: ${p.id} stands in it`);
  }
});
test('the one beside the driver gets out on the right', () => {
  const { g } = car('sedan', 0);
  exit(g, g.s.players[1]); exit(g, g.s.players[0]);
  assert.ok(g.s.players[1].position[0] > handling.sedan.width && g.s.players[0].position[0] < -handling.sedan.width);
});
test('a wall along one side: all four on the other one, and nobody behind the wall', () => {
  // It stands so close that the place beside the door lies behind it.
  const { g } = car('sedan', 0, wall([-1.12, 1.5, 0], [0.05, 1.5, 6]));
  for (const p of g.s.players) exit(g, p);
  for (const p of g.s.players) assert.ok(p.position[0] > 0, `${p.id} at ${p.position[0].toFixed(2)}`);
  assert.ok(nearest(g) >= 0.6, nearest(g).toFixed(2));
});

// Up to 20 km/h. Whoever gets out of a faster one falls, rolls and is hurt: driving/hurts.test.ts.
test('using the door at speed carries him along the road and he brakes on his feet', () => {
  const was = cars.on;
  try {
    for (const tyres of [false, true]) for (const speed of [-5.5, 0, 4, 5.5]) {
      cars.on = tyres;
      const { g, v } = car('sedan', 0);
      let p = g.s.players[0];
      v.velocity = [0,0,-speed];
      assert.equal(interact(g, p, g.s.kit[0], true), 'drive');
      assert.equal(p.vehicle, null);
      const start = p.position[2];
      assert.equal(p.velocity[2], speed ? -Math.min(10,speed) : 0);
      for (let i=0; i<15; i++) {
        const before = p.position[2];
        p = stepMovement(p, { seq:i, moveX:0, moveY:0, yaw:0, pitch:0, buttons:0, weaponSlot:0 }, g.world);
        assert.ok((before-p.position[2])*speed >= 0);
        assert.ok(!withinVehicle(v, p.position[0], p.position[2], .3));
        assert.ok(!p.floored);
      }
      const travel = Math.abs(p.position[2]-start);
      assert.ok(speed ? travel > .4 && travel < 2 : travel === 0, `${speed} m/s carried him ${travel} m`);
      assert.equal(Math.abs(p.velocity[2]),0);
    }
    const { g,v } = car('sedan',0);
    v.velocity = [0,0,-15];
    exit(g,g.s.players[0]);
    assert.deepEqual(g.s.players[0].velocity,[0,0,0], 'forced exits have their own throw');
  } finally { cars.on = was; }
});
