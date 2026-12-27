// The gun is drawn by another module than the hands that hold it. Until 26 December it hung alone in the air while a friend who stood before the lens had gone, and for half a second where his old body had stood when he was made anew.
import { registerHooks } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { WEAPONS } from '../../src/shared/constants.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Armory } from '../../src/client/combat/models.ts';
import { newMotion } from '../../src/shared/movement.ts';

// The smoke of a gun is a picture, and Node cannot read one.
registerHooks({ load: (url, context, next) => url.endsWith('/client/characters/index.ts') ? { format: 'module', source: 'export const soldierPose = () => undefined;', shortCircuit: true } : /\.(png|jpg|webp|bin|gz)(\?.*)?$/.test(url) ? { format: 'module', source: `export default ${JSON.stringify(url)}`, shortCircuit: true } : next(url, context) });
const { Rig } = await import('../../src/client/combat/rig.ts');

const made = (at: [number, number, number]) => Object.assign(new THREE.Object3D(), { name: 'weaponMount:1' }).translateX(at[0]).translateY(at[1]).translateZ(at[2]);
const his = () => {
  const scene = new THREE.Scene(), source = Object.fromEntries(WEAPONS.map((w) => [w, new THREE.Group()])) as unknown as Armory, ctx = { scene, local: null } as unknown as ClientContext, rig = new Rig(1, ctx, source);
  const p = { id: 1, character: 'dhruv', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, use: null, weapon: 'pistol', ammo: 8, reserve: 20, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() } as unknown as PlayerState, gun = (rig as unknown as { parent: THREE.Group }).parent, fx = new Proxy({}, { get: () => () => undefined }) as never;
  return { scene, gun, draw: () => { scene.updateMatrixWorld(true); rig.pose(p, 1 / 60, ctx, fx); } };
};
test('while his body is out of sight the gun is too', () => {
  const { scene, gun, draw } = his(), mount = made([0, 1.3, 0]); scene.add(mount);
  draw(); assert.equal(gun.visible, true);
  mount.visible = false; draw(); assert.equal(gun.visible, false);
  mount.visible = true; draw(); assert.equal(gun.visible, true);
});
test('made anew he has his gun in the first picture, and none waits where he stood before', () => {
  const { scene, gun, draw } = his(), old = made([0, 1.3, 0]); scene.add(old); draw();
  scene.remove(old); scene.add(made([5, 1.3, 2])); draw();
  assert.ok(Math.hypot(gun.position.x - 5, gun.position.z - 2) < 0.3, gun.position.toArray().join(' '));
});
