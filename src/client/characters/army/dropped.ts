// The strap or grip can land a metre away from the hips. It needs its
// own plane, particularly where a stair meets a landing.
import { Quaternion, Vector3 } from 'three/webgpu';
import { REACH } from './clear.ts';
import { CLEAR } from './compute.ts';
import { half2 } from './crowd.ts';
import { below, Incline } from './incline.ts';
import type { Man } from './march.ts';
import type { WorldQuery } from '../../core/context.ts';
import type { Ground } from '../physical/ground.ts';

const up = new Vector3(0, 1, 0), forward = new Vector3(0, 0, 1);
const shaft = new Quaternion().setFromUnitVectors(new Vector3(-0.38009, 0.4492, -0.80855).normalize(), forward);
const aimed = new Quaternion().setFromUnitVectors(new Vector3(0.397, -0.57, -0.719).normalize(), forward);
const normal = new Vector3(-0.73, 0.68, 0.05).normalize();
const shield = new Quaternion().setFromUnitVectors(normal, up);
// The pavise has a projecting prop on its back. It rests face down.
const pavise = new Quaternion().setFromUnitVectors(normal, up.clone().negate());
const direction = new Vector3(), face = new Quaternion();
type Floor = WorldQuery | Pick<Ground, 'floor'>;

export class Dropped extends Incline {
  readonly rotation = new Quaternion();
  height = 0;
  yaw = Infinity;
  fit(w: Floor, x: number, y: number, z: number, yaw: number, board: boolean, kind: string, size: number) {
    this.read(w, x, y, z);
    this.yaw = yaw;
    face.setFromAxisAngle(up, yaw).premultiply(this.turn);
    const reach = REACH[kind];
    if (board) {
      this.rotation.copy(face).multiply(kind === 'pavise' ? pavise : shield);
      const r = (kind === 'pavise' ? 1 : kind === 'kite' || kind === 'carDoor' ? 0.74 : 0.42) * size;
      for (let i = 0; i < 8; i++) {
        direction.set(Math.sin(i * Math.PI / 4) * r, 0, Math.cos(i * Math.PI / 4) * r).applyQuaternion(face);
        this.support(w, direction.x, direction.z);
      }
      this.height = kind === 'pavise' ? 0.17 : 0.035;
    } else {
      this.rotation.copy(face).multiply(reach?.[1] < 0 ? aimed : shaft);
      direction.copy(forward).applyQuaternion(face).multiplyScalar(size);
      const tip = reach?.[0] ?? 0.5, butt = Math.abs(reach?.[1] ?? 0.3);
      this.support(w, -direction.x * butt, -direction.z * butt);
      this.support(w, direction.x * tip, direction.z * tip);
      if (tip > 1) this.support(w, direction.x * tip * 0.5, direction.z * tip * 0.5);
      this.height = kind === 'crossbow' ? 0.22 : kind === 'pick' ? 0.18 : kind === 'spear' ? 0.025 : 0.06;
    }
    this.height *= size * Math.hypot(1, this.dx, this.dz);
  }
}

// Dead men do not fend off living neighbours. Reuse the seven words
// normally reserved for giveWay. Nothing more travels to the GPU.
export function dropTargets(m: Man, w: WorldQuery, a: Uint32Array, o: number, lift: number, changed: boolean) {
  const kit = m.dropped ??= [new Dropped(), new Dropped()], bed = m.bed!;
  const [x, y, z] = m.position, l = m.outfit.look;
  const at = o + CLEAR;
  for (let i = 0; i < 2; i++) {
    const k = kit[i], kind = i ? l.shield : l.held;
    if ((changed || Math.abs(m.yaw - k.yaw) > 0.12) && kind !== 'none') {
      const s = i ? -1 : 1;
      direction.set(s * (0.44 + m.offset * 0.61), 0, s * (0.17 + m.offset * 0.58))
        .applyAxisAngle(up, m.yaw).applyQuaternion(bed.turn);
      // Keep the grip on this flight if the usual toss would clear the edge.
      let floor = y;
      for (let j = 0; j < 5; j++) {
        const want = y + direction.y;
        floor = below(w, x + direction.x, z + direction.z, want + 0.18);
        if (Math.abs(floor - want) < 0.18) break;
        direction.multiplyScalar(0.5);
        floor = y + direction.y;
      }
      k.fit(w, x + direction.x, floor, z + direction.z, m.yaw, i === 1, kind, l.height);
    }
    const q = k.rotation, n = at + i * 3;
    a[n] = half2(q.x, q.y); a[n + 1] = half2(q.z, q.w);
    a[n + 2] = kind === 'none' ? 0 : half2(k.x - x, k.z - z);
  }
  a[at + 6] = half2(kit[0].y + kit[0].lift + kit[0].height - y - lift, kit[1].y + kit[1].lift + kit[1].height - y - lift);
}
