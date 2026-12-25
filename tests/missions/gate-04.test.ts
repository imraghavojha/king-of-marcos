import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { solidRay } from '../../src/client/core/aim.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { settle } from '../../content/missions/06-home-court/solid.ts';
import { bowl, doors, local, yaw } from '../../content/missions/04-new-year/places.ts';

// The tunnel to the field in mission 4. The model of the stadium draws its two walls and has no shape for them
// (the lens knows them from src/client/core/leaves.ts), and the boards at its mouth
// were drawn higher than they were solid: the lens stood in both. Seen in two places, and both are asked here.
const skip = existsSync('assets/built/city/buildings/index.json') ? false : 'no city here';
const SEEN: [string, Vec3, Vec3][] = [
  ['behind the north wall', [1337, -34.3, -184.2], bowl(45.59, 45.2, 1.6)],
  ['over the boards', [1331.5, -33, -181.8], bowl(42.4, 45.6, 1.6)],
];
const world = async (players = 1) => {
  const { levelFor } = await import('../../tools/lab/level.ts');
  const g = new Game({ seed: 3, mission: '04-new-year', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: 'raghav' as const })) }, (await levelFor('04-new-year'))());
  const boards = (up: boolean) => settle(g.world, doors, doors.map((d) => ({ id: d.name!, active: up && d.name === 'mouth' })));
  return { g, w: g.world, boards };
};
test('from somebody in the tunnel nothing reaches the two places where the lens stood in a wall', { skip }, async () => {
  const { w, boards } = await world();
  boards(true);
  for (const [name, lens, from] of SEEN) {
    const d = [0, 1, 2].map((k) => lens[k] - from[k]) as Vec3, l = Math.hypot(...d);
    assert.ok(solidRay(w, from, d.map((q) => q / l) as Vec3, l, true) < l - 0.2, name);
  }
});
test('wherever he stands in the tunnel and looks, the lens is in there with him', { skip }, async () => {
  const { w, boards } = await world();
  for (const up of [true, false]) {
    boards(up);
    for (const x of [41.8, 44, 49, 54]) for (const z of [44.9, 46, 47.1]) for (let h = 0; h < 8; h++) {
      const camera = new ChaseCamera(), at = bowl(x, z, 0.2);
      at[1] = w.groundHeight(at[0], at[2], at[1] + 0.5);
      camera.yaw = yaw + (h * Math.PI) / 4; camera.pitch = 0;
      const lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 70, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
      const p = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: camera.yaw } as never;
      for (let k = 0; k < 90; k++) camera.update(1 / 60, p, at, w, lens, null as never);
      const [u, , v] = local([...camera.position] as Vec3), where = `he at ${x} ${z}, heading ${h}, boards ${up}: lens at ${u.toFixed(2)} ${v.toFixed(2)}`;
      if (u > 40 && u < 58) assert.ok(Math.abs(v - 46) < 1.44, where);
      if (up) assert.ok(u > 41, where);
    }
  }
});
test('and nothing of it is in anybody\'s way: the walls are for the lens only', { skip }, async () => {
  const { w, boards } = await world();
  boards(false);
  for (const [x, z] of [[49, 44.45], [44, 47.55], [41, 46]]) { const q = bowl(x, z, 0.2); assert.ok(!w.blocked(q[0], w.groundHeight(q[0], q[2], q[1] + 0.5), q[2], 0.33, 1.75), `${x} ${z}`); }
});
