import assert from 'node:assert/strict';
import { test } from 'node:test';
import RAPIER from '../../src/physics/rapier.ts';
import { Space } from '../../src/physics/space.ts';
import { World } from '../../src/sim/world.ts';
import { building, wall } from '../sim/arenas.ts';

const level = { x: 0, y: 0, z: 0, w: 1 };
test('a wall that stands still is found in every tick, however much moves beside it', () => {
  // With a step of no time at all the engine forgot what had not moved: 3 of 100 walls were not there for whoever walked through the town, and all of them in a small one.
  const at = Array.from({ length: 60 }, (_, i): [number, number, number] => [(i % 10) * 4 - 20, 1, Math.floor(i / 10) * 4 - 12]),
    space = new Space(new World([building(...at.map((p) => wall(p, [0.5, 1, 0.5])))])), { engine } = space, moves = Array.from({ length: 6 }, (_, i) => {
      const b = engine.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(i * 3 - 9, 0, 1));
      space.own(engine.createCollider(RAPIER.ColliderDesc.cuboid(0.4, 0.9, 0.4), b), 256, i);
      return b;
    }), body = new RAPIER.Cuboid(0.3, 0.3, 0.3);
  space.near(0, 0, 0, 30);
  let missed = 0;
  for (let t = 0; t < 90; t++) {
    moves.forEach((b, i) => { const p = b.translation(); b.setTranslation({ x: p.x + Math.sin(t / 7 + i) * 0.1, y: 0, z: p.z + Math.cos(t / 9 + i) * 0.1 }, false); });
    space.soil(); space.fresh();
    for (const [x, y, z] of at) if (!engine.intersectionWithShape({ x, y, z }, level, body, undefined, 0xffff0001)) missed++;
  }
  assert.equal(missed, 0, `${missed} of ${90 * at.length} times a wall was not there`);
  space.free();
});
