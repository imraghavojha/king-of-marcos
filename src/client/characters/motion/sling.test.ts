// A weapon belongs to the last pose, after the throw, the ground and the get-up.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, PerspectiveCamera, Quaternion, Vector3 } from 'three/webgpu';
import { ready } from '../../../../tools/characters/physical/course.ts';
import type { PlayerState } from '../../../shared/types.ts';
import { engine, Hook } from '../physical/hook.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { clipsHere } from './bench/today.ts';

for (const [weapon, lowered] of [['pumpShotgun', true], ['pistol', true], ['huntingRifle', false]] as const) {
  test(`${weapon} stays on the drawn ${lowered ? weapon === 'pistol' ? 'hip' : 'back' : 'hand'} through a throw`, { skip: !clipsHere() }, async () => {
    const { rig } = await ready('assets/built/characters/players');
    const a = new Animator(rig), h = new Hook(0, rig), gun = new Object3D();
    for (let i = 0; !engine() && i < 400; i++) await new Promise(r => setTimeout(r, 5));
    assert.ok(engine());
    const p = { id: 0, stance: 'stand', position: [13, 3, -7], velocity: [0, 0, 0], health: 100, weapon, vehicle: null, swimming: false, aiming: false, reloading: false } as unknown as PlayerState;
    const s = { state: p, position: p.position, yaw: 1.2, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
    let floor = 3, worst = 0;
    const ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), world: { groundHeight: () => floor }, environment: {} };
    for (let n = -60; n < 110; n++) {
      if (!n) {
        floor = 0; p.stance = 'dive'; p.floored = 60;
        h.event({ type: 'body', player: true, who: 0, what: 'fall', push: [3, 2, 0], part: 'torso', ticks: 60, metres: 3, cause: 'floor' });
      }
      if (n >= 0) {
        const t = (n + 1) / 60;
        p.position[0] = 13 + Math.min(1, t) * 3; p.position[1] = Math.max(0, 3 + t * (2 - 4.905 * t));
        p.velocity = p.position[1] > 0 ? [3, 2 - 9.81 * t, 0] : [0, 0, 0];
      }
      h.before(ctx as never, a, s); a.update(1 / 60, s, null, null);
      gun.position.fromArray(a.mountPosition); gun.quaternion.fromArray(a.mountQuaternion);
      h.draws(1 / 60, ctx as never, a, s, gun);
      if (n < 0) continue;
      assert.equal(a.armed, !lowered);
      const hip = weapon === 'pistol', bone = lowered ? hip ? B.pelvis : B.chest : B.handR;
      const at = new Vector3().fromArray(a.pose.p, bone * 3);
      if (lowered) at.add((hip ? new Vector3(.24, .05, 0) : new Vector3(.02, .16, .21)).applyQuaternion(new Quaternion().fromArray(a.pose.q, bone * 4)));
      at.applyAxisAngle(new Vector3(0, 1, 0), a.yaw).add(new Vector3().fromArray(s.position));
      const grip = gun.position.clone();
      if (!lowered) grip.add(new Vector3().fromArray(rig.grips[weapon].main.R.p).applyQuaternion(gun.quaternion));
      worst = Math.max(worst, grip.distanceTo(at));
    }
    assert.equal(h.lost, 0);
    assert.ok(worst <= .1, `weapon left its attachment by ${worst} m`);
  });
}
