// A trial, not part of the game: three-procedural-locomotion (Pablo Mesquida, MIT, looked at in refs/study) walks the same course on our
// bones. It moves itself: we say which way and how fast, it says where it is. film.mjs --gait 3, measure.ts --gait 3.
import * as THREE from 'three';
import { PACE } from '../../../src/shared/gait.ts';
import { Button as K, type Vec3 } from '../../../src/shared/types.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import type { Pose, Rig } from '../../../src/client/characters/players/skeleton.ts';
import type { Walker } from './course.ts';

const side = (S: 'L' | 'R') => ({ thigh: `thigh${S}`, shin: `calf${S}`, foot: `foot${S}`, toe: `toe${S}` }), arm = (S: 'L' | 'R') => ({ shoulder: `clav${S}`, upperArm: `upperarm${S}`, forearm: `forearm${S}`, hand: `hand${S}` });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function procedural(rig: Rig, walker: Walker, at: Vec3, from: string): Promise<{ step(dt: number): void; hook: any }> {
  const { createProceduralHuman } = await import(/* @vite-ignore */ from), root = new THREE.Group(), bones: THREE.Bone[] = [];
  for (let i = 0; i < 28; i++) { const b = new THREE.Bone(), p = rig.parent[i]; b.name = Object.entries(B).find(([, n]) => n === i)![0]; b.position.set(rig.offset[i * 3], rig.offset[i * 3 + 1], rig.offset[i * 3 + 2]); bones.push(b); (p < 0 ? root : bones[p]).add(b); }
  // It takes models that look along +z; ours look along -z.
  root.position.fromArray(at); root.updateMatrixWorld(true);
  const human = createProceduralHuman({ model: root, mapping: { hips: 'pelvis', left: side('L'), right: side('R'), spine: 'spine1', chest: 'chest', neck: 'neck', head: 'head', leftArm: arm('L'), rightArm: arm('R') }, forward: new THREE.Vector3(0, 0, -1), config: { runSpeed: 5 },
    ground: { castDown(o: THREE.Vector3, far: number, hit: { point: THREE.Vector3; normal: THREE.Vector3; distance: number }) { const h = walker.world.groundHeight(o.x, o.z, o.y + 0.001); if (o.y - h > far) return false; const a = walker.world.groundHeight(o.x + 0.04, o.z, o.y), b = walker.world.groundHeight(o.x, o.z + 0.04, o.y); hit.point.set(o.x, h, o.z); hit.normal.set(Math.abs(a - h) < 0.03 ? (h - a) / 0.04 : 0, 1, Math.abs(b - h) < 0.03 ? (h - b) / 0.04 : 0).normalize(); hit.distance = o.y - h; return true; } } });
  for (const w of human.warnings) console.warn('FILM', w);
  const hook = { on: true, started: false, ended: false, yaw: 0, stretch: 1, weight: 1, loose: 1, phase: 0, strides: { foot: [{ down: true, x: 0, z: 0, yaw: 0 }, { down: true, x: 0, z: 0, yaw: 0 }] }, carriage: { pitch: 0 }, wish: { x: 0, z: 0 },
    turn(_dt: number) { hook.yaw = Math.atan2(-human.locomotion.body.state.forward.x, -human.locomotion.body.state.forward.z); return true; },
    pose(_dt: number, out: Pose) { root.updateMatrixWorld(true); const q = new THREE.Quaternion(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -hook.yaw), p = new THREE.Vector3(); bones.forEach((b, i) => { if (i) q.copy(b.quaternion); else q.copy(b.getWorldQuaternion(q)).premultiply(turn); out.local.set([q.x, q.y, q.z, q.w], i * 4); }); bones[0].getWorldPosition(p).sub(new THREE.Vector3(...walker.seen.position)).applyQuaternion(turn); for (let c = 0; c < 3; c++) out.root[c] = p.getComponent(c) - rig.rest[c]; },
    legs(_dt: number, r: Rig, pose: Pose) { r.solve(pose, 20, 28); } };
  walker.mover = { step(dt, wantX, wantZ, leg) {
    const want = Math.hypot(wantX, wantZ), keys = leg.keys ?? 0, pace = !want ? 0 : leg.calm ? PACE.walk : keys & K.aim ? PACE.aim : keys & K.crouch ? PACE.crouch : keys & K.sprint ? 5 : PACE.jog;
    if (want) { const f = human.locomotion.body.state.forward, c = f.x * wantX + f.z * wantZ, s = f.z * wantX - f.x * wantZ; human.targetHeading = human.heading + Math.atan2(s, c); } human.targetSpeed = pace; human.targetCrouch = keys & K.crouch ? 1 : 0; human.update(dt);
    const p = human.position, v = human.velocity; return { position: [p.x, p.y, p.z], velocity: [v.x, v.y, v.z] };
  } };
  return { step() {}, hook };
}
