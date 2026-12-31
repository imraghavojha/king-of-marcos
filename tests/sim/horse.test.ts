import test from 'node:test';
import assert from 'node:assert/strict';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

// A horse is two and a half metres long, whoever looks at it from the side sees where its head is.
const long = (x: number, z: number, half: number): Panel => wall([x, 1.5, z], [0.1, 1.5, half]);
const wide = (x: number, z: number, half: number): Panel => wall([x, 1.5, z], [half, 1.5, 0.1]);

/** Riders go for a player who does not move. How often is a head or a croup in a wall, how close do two horses come, how fast do they turn? */
function ride(panels: Panel[], from: Vec3[], to: Vec3, ticks = 600) {
  const g = new Game(config(4), { mission: arena({ start: to }), buildings: [building(...panels)], capacity: 32 });
  g.tick();
  for (const at of from) g.runtime.act({ spawn: { unit: 'cavalry', at, fixed: true, group: 'a' } });
  const v = g.s.army.view, p = g.s.players[0], w = g.world, was: number[] = [], path: string[] = [];
  let looks = 0, inside = 0, turn = 0, there = -1, backwards = 0;
  const old: number[][] = [];
  for (let t = 0; t < ticks; t++) {
    p.position = [...to];
    p.velocity = [0, 0, 0];
    p.health = 100;
    g.tick();
    for (let i = 0; i < v.count; i++) {
      const [x, y, z, yaw] = [v.x[i], v.y[i], v.z[i], v.yaw[i]], s = -Math.sin(yaw), c = -Math.cos(yaw);
      if (t > 15) {
        looks++;
        if (w.blocked(x + s * 1.25, y + 0.4, z + c * 1.25, 0.2, 1.2) || w.blocked(x - s * 1.05, y + 0.4, z - c * 1.05, 0.2, 1.2)) inside++;
        turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(yaw - was[i]), Math.cos(yaw - was[i]))));
        if ((x - old[i][0]) * s + (z - old[i][1]) * c < -0.03) backwards++;
      }
      was[i] = yaw;
      old[i] = [x, z];
      if (there < 0 && Math.hypot(x - to[0], z - to[2]) < 3.2) there = t;
      if (t % 60 === 0) path.push(x.toFixed(3) + ' ' + z.toFixed(3) + ' ' + yaw.toFixed(3));
    }
  }
  if (process.env.SHOW) console.log({ looks, inside, turn, there, backwards });
  return { looks, inside, turn, there, backwards, path };
}

test('through a street two metres wide with a corner in it, head and croup out of the walls', () => {
  // Down one street and round a right-angled corner into the next.
  const r = ride([long(-1.1, 5, 7), long(1.1, 6.1, 5.9), wide(3.9, -2, 5), wide(6, 0.2, 4.9)], [[0, 0, 10]], [7.5, 0, -0.9]);
  assert.ok(r.there > 0 && r.there < 360, `there after ${r.there} ticks`);
  assert.ok(r.inside <= r.looks * 0.03, `${r.inside} of ${r.looks} in a wall`);
  assert.ok(r.turn < 0.21, `turned by ${r.turn} in one tick`);
});

test('nose to the wall of a dead end with the player behind him: he backs up or turns, and gets out', () => {
  const r = ride([long(-1.2, 0, 4), long(1.2, 0, 4), wide(0, -4, 1.3)], [[0, 0, -2.2]], [0, 0, 12]);
  assert.ok(r.there > 0 && r.there < 450, `there after ${r.there} ticks`);
  assert.ok(r.inside <= r.looks * 0.05, `${r.inside} of ${r.looks} in a wall`);
});

test('six in a narrow street: all in the open again, none turns on his heel, and twice the same', () => {
  const walls = [long(-1.5, 0, 8), long(1.5, 0, 8)], from: Vec3[] = [[-0.6, 0, 7], [0.6, 0, 10], [0, 0, 13], [-1, 0, 16], [1, 0, 16], [0, 0, 19]];
  const r = ride(walls, from, [0, 0, -14]);
  assert.ok(r.there > 0 && r.there < 420, `there after ${r.there} ticks`);
  assert.ok(r.inside <= r.looks * 0.03, `${r.inside} of ${r.looks} in a wall`);
  assert.ok(r.turn < 0.21, `turned by ${r.turn} in one tick`);
  assert.deepEqual(ride(walls, from, [0, 0, -14]).path, r.path);
});

test('a rider gives a turning or stationary car room from nose to croup', async () => {
  const { besideCar, crossesCar } = await import('../../src/sim/horse-car.ts'), { authority, forgetEngine } = await import('../../src/sim/authority.ts');
  const { withinVehicle } = await import('../../src/shared/vehicle.ts');
  const g = new Game(config(4), { mission: arena({ start: [14, 0, 10] }), capacity: 32 });
  g.tick();
  g.runtime.act({ vehicle: 'pickup', at: [0, 0, 0], tag: 'cab' });
  const v = g.s.vehicles.at(-1)!;
  const b = g.s.army.view, i = b.count;
  g.runtime.act({ spawn: { unit: 'cavalry', at: [5, 0, 0], fixed: true, group: 'rider' } });
  assert.equal(b.count, i + 1);
  for (const turn of [0, 0.65, -1.7, Math.PI]) {
    const c = Math.cos(turn), s = Math.sin(turn);
    v.yaw = turn;
    v.rotation = [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)];
    for (const [x, z, yaw] of [[0, 3.1, 0], [0, -3.1, 0], [1.5, 0, Math.PI / 2], [0.4, 0, 0], [-1.2, 1, -0.7]]) {
      b.x[i] = c * x + s * z;
      b.z[i] = c * z - s * x;
      b.yaw[i] = turn + yaw;
      b.y[i] = v.position[1];
      const X = b.x[i], Z = b.z[i];
      forgetEngine(g); for (let t = 0; t < 30; t++) { authority(g); if (t < 29) { b.x[i] = X; b.z[i] = Z; } }
      // Its nose is 1.58 m before the rider and its croup 1.16 m behind him, and it leans on the car.
      for (let d = -0.9; d < 1.4; d += 0.04)
        assert.equal(withinVehicle(v, b.x[i] - d * Math.sin(b.yaw[i]), b.z[i] - d * Math.cos(b.yaw[i]), d > 1.05 ? 0.13 : 0.24), false, [turn, x, z, d].join(','));
    }
  }
  v.yaw = 0;
  v.rotation = [0, 0, 0, 1];
  v.speed = 14;
  v.velocity[2] = -14;
  assert.ok(crossesCar(g, 0, 0, -7, 0, 0.5));
  assert.ok(crossesCar(g, 2.5, 0, -7, 0, 0.5));
  assert.ok(!crossesCar(g, 4, 0, -7, 0, 0.5));
  assert.ok(!besideCar(v, 0, 0, -3, Math.PI));
  assert.ok(!besideCar(v, 0, 0, 3, 0));
  assert.ok(besideCar(v, 2, 0, 0, 0));
  assert.ok(!besideCar(v, 2, 4, 0, 0));
});
