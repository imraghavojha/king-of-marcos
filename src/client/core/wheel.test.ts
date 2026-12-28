// The lens of whoever drives never loses his car: with the mouse, without it, and when a recording is watched again.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { newMotion } from '../../shared/movement.ts';
import type { Vec3 } from '../../shared/types.ts';
import { ChaseCamera } from './camera.ts';

/** The largest angle between the middle of the picture and the car, and the same half a second from the end, in degrees. */
function ride({ speed = 12, bend = 0, turn = 0, taped = false, secs = 5 }) {
  const cam = new ChaseCamera(), eye = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 500), at: Vec3 = [0, 0, 0], q = new THREE.Vector3();
  let yaw = 0, most = 0, off = 0, behind = 0, look = 0; cam.pitch = -0.1; cam.taped = taped;
  for (let k = 0; k < secs * 60; k++) {
    if (k > 60) yaw += bend / 60;
    const vx = -Math.sin(yaw) * speed, vz = -Math.cos(yaw) * speed; at[0] += vx / 60; at[2] += vz / 60;
    const car = { id: 1, kind: 'pickup', position: [...at], rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], velocity: [vx, 0, vz], driveSpeed: speed, slip: 0, steer: 0, wheelSpin: 0, health: 500, occupants: [0] };
    const seat: Vec3 = [at[0] - 0.42 * Math.cos(yaw), 0, at[2] + 0.42 * Math.sin(yaw)], p = { id: 0, position: seat, velocity: car.velocity, health: 100, stance: 'driving', vehicle: 1, aiming: false, weapon: 'pistol', motion: newMotion(), yaw: cam.yaw };
    cam.others = { tick: k, vehicles: [car], players: [p] } as never;
    if (k >= 90 && k < 110) { look += turn / 20; if (!taped) cam.turn(turn / 20, 0); }
    if (taped) cam.yaw = look;
    cam.update(1 / 60, p as never, seat, undefined as never, eye, 'pickup', false, car as never); eye.updateMatrixWorld();
    q.set(at[0], 0.9, at[2]).applyMatrix4(eye.matrixWorldInverse); off = Math.atan2(q.x, -q.z) * 57.3; if (k > 30) most = Math.max(most, Math.abs(off));
    behind = Math.abs(Math.atan2(Math.sin(cam.yaw - yaw), Math.cos(cam.yaw - yaw))) * 57.3;
  }
  return { most, behind, fov: eye.fov, far: Math.hypot(q.x, q.z) };
}
test('a turn of the head goes round the car and never leaves it, standing, driving, backwards', () => {
  for (const speed of [0, 12, -4]) for (const turn of [1.2, -2.4]) { const r = ride({ speed, turn }); assert.ok(r.most < 14, `${speed} m/s, ${turn}: ${r.most.toFixed(0)} degrees`); }
});
test('watching a recording again, the car stays in the picture too', () => {
  for (const [speed, turn, bend] of [[12, 0.6, 0], [-4, 0.35, 0], [9, 0, 0.8], [15, 1.2, 0.5]]) { const r = ride({ speed, turn, bend, taped: true }); assert.ok(r.most < 14, `${speed} m/s, ${turn}, ${bend}: ${r.most.toFixed(0)} degrees`); }
});
test('three seconds after a look aside the lens is behind the car again, at walking pace too', () => {
  assert.ok(ride({ speed: 14, turn: 1.4 }).behind < 6); assert.ok(ride({ speed: 3.5, turn: 1.4, secs: 6.5 }).behind < 12, `${ride({ speed: 3.5, turn: 1.4, secs: 6.5 }).behind}`);
});
test('fast, it stands a metre or more farther back and sees wider', () => {
  const slow = ride({ speed: 2 }), fast = ride({ speed: 24 }); assert.ok(fast.far > slow.far + 1, `${slow.far} ${fast.far}`); assert.ok(fast.fov > slow.fov + 8);
});
