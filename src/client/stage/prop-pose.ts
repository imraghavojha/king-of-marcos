import type { Object3D } from 'three/webgpu';
import type { Note } from './score.ts';

/** Stage-managed rigid pieces use the same local matrix for lens checks,
 * shadow invalidation and drawing. The parent still supplies the world matrix. */
export function propPose(o: Object3D, n: Note): void {
  const [x, y, z] = n.position, pitch = n.pitch ?? 0, roll = n.roll ?? 0, size = n.size ?? 1;
  const p = o.position, r = o.rotation, s = o.scale;
  if (!o.matrixAutoUpdate && p.x === x && p.y === y && p.z === z &&
      r.x === pitch && r.y === n.yaw && r.z === roll && r.order === 'YXZ' &&
      s.x === size && s.y === size && s.z === size) return;
  p.set(x, y, z);
  r.set(pitch, n.yaw, roll, 'YXZ');
  s.setScalar(size);
  o.updateMatrix();
  o.matrixAutoUpdate = false;
}
