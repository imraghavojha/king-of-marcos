import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stoppedCars } from '../../src/client/stage/missions/toll-queue.ts';
import { stoppedAt, southQueue } from '../../content/missions/02-toll-road/ines.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { HeightField } from '../../src/shared/height.ts';
import { World } from '../../src/sim/world.ts';

const level = (await levelFor('02-toll-road'))();
assert.ok(level.ground instanceof HeightField, 'The queue contact test needs decoded terrain');
const world = new World([southQueue], level.ground);

for (const low of [true, false])
  test('Toll queue fits the metal bodies and touches the road on four tyres ' + (low ? 'Low' : 'High'), () => {
    const cars = stoppedCars(world, low);
    assert.equal(cars.length, southQueue.panels.length);
    let bytes = 0,
      triangles = 0,
      worst = 0;
    const roofs = new Set<number>();
    for (const [i, car] of cars.entries()) {
      const { geometry: g, offset, index } = car,
        body = southQueue.panels[i];
      assert.equal(index, i);
      const p = g.attributes.position,
        normal = g.attributes.normal;
      const bb = g.boundingBox!;
      roofs.add(bb.max.y);
      assert.ok(Math.max(-bb.min.x, bb.max.x) <= body.half[2] + 1e-5);
      assert.ok(Math.max(-bb.min.z, bb.max.z) <= body.half[0] + 1e-5);
      assert.ok(Math.abs(bb.max.y + offset + stoppedAt[i][1] - body.center[1] - body.half[1]) < 0.15, 'Roof ' + i + ' offset ' + offset);
      const touches = new Set<string>();
      for (let j = 0; j < p.count; j++) {
        assert.ok(Math.abs(Math.hypot(normal.getX(j), normal.getY(j), normal.getZ(j)) - 1) < 1e-5);
        if (p.getY(j) > 0.12) continue;
        const yaw = body.yaw - Math.PI / 2,
          x = p.getX(j),
          z = p.getZ(j),
          [a, b, c] = stoppedAt[i];
        const y = world.groundHeight(a + x * Math.cos(yaw) + z * Math.sin(yaw), c + z * Math.cos(yaw) - x * Math.sin(yaw), b + 0.65, true);
        const error = b + offset + p.getY(j) - y;
        worst = Math.max(worst, -error);
        if (Math.abs(error) < 0.015) touches.add(Math.sign(x) + '/' + Math.sign(z));
      }
      assert.equal(touches.size, 4, 'Car ' + i + ' is missing a contact');
      for (const attr of Object.values(g.attributes)) bytes += attr.array.byteLength;
      bytes += g.index!.array.byteLength;
      triangles += g.index!.count / 3;
      assert.equal(g.groups.length, 0);
      g.dispose();
    }
    console.log({ bytes, triangles, worst });
    assert.equal(roofs.size, 3);
    assert.ok(worst < 0.03);
    assert.ok(bytes < 30e6);
    assert.ok(triangles < (low ? 35000 : 75000));
  });
