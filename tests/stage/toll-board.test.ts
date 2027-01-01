import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { board } from '../../src/client/stage/missions/toll-board.ts';
import { Frame, type Note } from '../../src/client/stage/score.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the eight in the dining room walk out by the door and into the cars, all of them in the picture the whole way', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '02-toll-road', g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  // They come out after he has lifted the bar across the door, which is solid. Begun in the middle, the game leaves it down.
  (g.runtime as unknown as MissionContext).act({ setProp: 'bar', active: false });
  for (let t = 0; t < 30; t++) g.tick();
  const parked = g.s.vehicles.slice(1, 3);
  const cars = parked.map((v) => ({ full: false, near: true, at: (x: number, y: number, z: number): Vec3 => [v.position[0] + Math.cos(v.yaw) * x + Math.sin(v.yaw) * z, v.position[1] + y, v.position[2] - Math.sin(v.yaw) * x + Math.cos(v.yaw) * z] }));
  const roles = Array.from({ length: 8 }, () => 'neighbour');
  let last = new Map<string, Note>(), seated = 0;
  for (let tick = -1; tick < 600; tick++) {
    const f = new Frame(g.mission, { tick, vehicles: g.s.vehicles } as never, new Map(), 'fare', 0);
    board(f, roles, tick / 30, cars);
    const now = new Map(f.notes.map((n) => [n.key, n]));
    if (tick < 0) assert.equal(now.size, 8);
    for (const n of f.notes) {
      const [x, y, z] = n.position, was = last.get(n.key)?.position;
      if (tick >= 0) assert.ok(was && Math.hypot(x - was[0], z - was[2]) < 0.17, `${n.key} jumped at ${tick}`);
      if (n.ground) {
        const floor = g.world.groundHeight(x, z, y + 0.8);
        assert.ok(Math.abs(floor - y) < 0.8, `${n.key} left the ground at ${tick}`);
        assert.ok(!g.world.blocked(x, floor + 0.05, z, 0.25, 1.65), `${n.key} went through something at ${tick}, ${n.position}`);
      }
      for (const other of f.notes) if (n.key < other.key) assert.ok(Math.hypot(x - other.position[0], z - other.position[2]) > 0.5, `${n.key} in ${other.key} at ${tick}`);
    }
    // Nobody is ever gone: they stay on their seats.
    assert.equal(now.size, 8, `somebody vanished at ${tick}`);
    last = now;
  }
  for (const n of last.values()) {
    const near = Math.min(...parked.map((v) => Math.hypot(n.position[0] - v.position[0], n.position[2] - v.position[2])));
    if (n.pose === 'sitDuck' && near < 1.3) seated++;
  }
  assert.equal(seated, 8);
});
