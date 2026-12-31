import assert from 'node:assert/strict';
import { test } from 'node:test';
import RAPIER from '../../src/physics/rapier.ts';
import { Bodies } from '../../src/physics/bodies.ts';
import { Kind, Space } from '../../src/physics/space.ts';
import type { VehicleState } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';
import { building, wall } from '../sim/arenas.ts';

// Whoever has no room to stand upright is given the nearest place, and looking for it takes a step of the engine of no time. In the middle of a tick that step made something out of nothing:
// far from the origin the rounding of a thing that stands still, divided by no time, was a speed of 400 m/s, and whoever touched it took that over. In mission 7 soldiers leapt up to 13 m.
const MAN = { r: 0.31, h: 1.75, mass: 80 };
/** People round a thing 470 m from the origin, all of them where they want to be. In every fifth tick one of them, further off, looks for room. */
function farthest(thing: (space: Space, at: [number, number], tick: number) => void) {
  const X = 470, Z = 117, space = new Space(new World([building(wall([X + 30, 1, Z], [0.5, 1, 0.5]))])), bodies = new Bodies(space), ring = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);
  let most = 0;
  for (let t = 0; t < 60; t++) {
    thing(space, [X, Z], t);
    // In contact with it all round, or just out of it.
    const men = ring.map((a, i) => { const s = Math.sin(a), c = Math.cos(a), k = Math.min(1.45 / Math.abs(s), 2.2 / Math.abs(c)); return bodies.want(i, Kind.person, X + s * k, 0, Z + c * k, 0, { build: MAN, firm: false }); });
    const cramped = bodies.want(99, Kind.person, X + 8, 0, Z, 0, { build: MAN });
    if (t % 5 === 4) { cramped.tight = 9; space.soil(); }
    const was = men.map((b) => [b.x, b.z]);
    bodies.solve();
    if (t) men.forEach((b, i) => { most = Math.max(most, Math.hypot(b.x - was[i][0], b.z - was[i][1])); });
  }
  space.free();
  return most;
}
test('beside a thing that stands still nobody is thrown, also while somebody else looks for room', () => {
  const most = farthest((space, [x, z], t) => {
    if (t) return;
    const yaw = 0.35, box = space.engine.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 0, z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }));
    space.own(space.engine.createCollider(RAPIER.ColliderDesc.cuboid(1.15, 0.5, 1.9).setTranslation(0.03, 0.9, 0.02).setFriction(0), box), Kind.piece, 0);
  });
  assert.ok(most < 0.3, `${most.toFixed(2)} m in one tick`);
});
test('a car that rolls into them at walking pace moves them at walking pace, also while somebody else looks for room', () => {
  const car = { id: 0, kind: 'pickup', position: [0, 0, 0], yaw: 0, rotation: [0, 0, 0, 1], velocity: [0, 0, -0.8], speed: 0.8, health: 100, occupants: [] as number[] } as unknown as VehicleState;
  const most = farthest((space, [x, z], t) => { car.position = [x, 0, z - (t * 0.8) / 30]; space.town.boats = [car]; });
  assert.ok(most < 0.3, `${most.toFixed(2)} m in one tick`);
});
