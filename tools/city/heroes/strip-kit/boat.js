// Inspection only. Render the installed vehicle and its real glass using a
// fixed review snapshot. No simulated entity or active mission is modified.
import { create } from '../../../../src/client/vehicles/index.ts';
export async function boat(game) {
  const { ctx, THREE, modules } = game;
  const group = new THREE.Group();
  ctx.scene.add(group);
  const snap = {
    vehicles: [
      {
        id: 800,
        kind: 'glassBoat',
        position: [636, -38.72, -367],
        rotation: [0, Math.sin(1.022), 0, Math.cos(1.022)],
        velocity: [0, 0, 0],
        steer: 0,
        wheelSpin: 0,
        health: 820,
        occupants: [],
      },
    ],
  };
  const params = new URLSearchParams(ctx.params);
  params.set('parked', '0');
  const module = create(),
    test = { ...ctx, params, scene: group, previous: snap, snapshot: snap, alpha: 1 };
  await module.init(test);
  modules.push({
    name: 'inspection',
    update(dt) {
      if (group.visible) module.update(dt, test);
    },
  });
  return group;
}
