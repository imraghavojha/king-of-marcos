import assert from 'node:assert/strict';
import test from 'node:test';
import { pens } from '../../src/client/stage/pens.ts';
import { things } from '../../src/client/stage/things/index.ts';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Whatever stops a rider on the field can be seen: 32 walls stood there and nobody drew them.
type Put = { key: string; model: string; at: Vec3; yaw: number };
const { world, mission } = new Game({ seed: 1, mission: '15-open-gym', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('15-open-gym'))());
const drawn = () => { const out: Put[] = []; pens({ put: (key: string, model: string, at: unknown, o: { yaw: number }) => { out.push({ key, model, at: at as Vec3, yaw: o.yaw }); } } as never, world, mission.structures); return out; };

test('every timber wall on the field is drawn where it stops people, and as large as it is', () => {
  const walls = drawn().filter((p) => p.model === 'boardWall'), solid = mission.structures!.filter((b) => b.name === 'Lances');
  assert.equal(walls.length, 32);
  for (const b of solid) b.panels.forEach((p, k) => {
    const w = walls.find((q) => q.key === `pen/${b.id}/${k}`)!, box = world.boxes[world.panelBase(b.id)! + k].panel, [wide, high] = things.boardWall.size;
    assert.ok(Math.hypot(w.at[0] - box.center[0], w.at[2] - box.center[2]) < 0.01 && Math.abs(w.yaw - box.yaw) < 0.01);
    assert.ok(Math.abs(wide / 2 - box.half[0]) < 0.02, 'as wide');
    assert.ok(Math.abs(w.at[1] + 2.4 - (box.center[1] + box.half[1])) < 0.02 && high >= 2.4, 'as high');
  });
});
test('a wall that is broken is not drawn any more, and the others are', () => {
  const b = mission.structures!.find((s) => s.name === 'Lances')!, at = world.panelBase(b.id)! + 1, was = world.hp[at];
  world.hp[at] = 0;
  const walls = drawn().filter((p) => p.model === 'boardWall');
  world.hp[at] = was;
  assert.equal(walls.length, 31); assert.ok(!walls.some((w) => w.key === `pen/${b.id}/1`));
});
