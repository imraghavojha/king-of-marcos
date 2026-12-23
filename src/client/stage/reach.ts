import { Quaternion, Vector3, type SkinnedMesh } from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';

const goal = new Vector3(),
  ray = new Vector3(),
  pole = new Vector3(),
  upper = new Vector3(),
  lower = new Vector3(),
  rest = new Vector3();
const inverse = new Quaternion(),
  arm = new Quaternion();

/** Solve in the clavicle frame. The last 7 cm are the grip, not extra
 * forearm length. Out-of-reach grips stop at extension without stretching. */
export function reach(mesh: SkinnedMesh, side: -1 | 1, point: Vec3) {
  const i = side === -1 ? 7 : 14,
    b = mesh.skeleton.bones;
  const shoulder = b[i],
    elbow = b[i + 1],
    wrist = b[i + 2],
    parent = shoulder.parent!;
  parent.worldToLocal(goal.fromArray(point));
  goal.sub(shoulder.position);
  const a = elbow.position.length(),
    bent = wrist.position.length() + 0.07;
  const distance = Math.max(Math.abs(a - bent) + 0.001, Math.min(a + bent - 0.001, goal.length()));
  ray.copy(goal).normalize();
  if (ray.lengthSq() < 0.5) ray.set(0, 0, -1);
  // Keep the elbows on their own sides, even across the chest.
  pole.set(0.7 * side, -1, 0.32);
  pole.addScaledVector(ray, -pole.dot(ray));
  if (pole.lengthSq() < 0.00001) pole.set(0, 0, 1).cross(ray);
  const along = (distance * distance + a * a - bent * bent) / (2 * distance);
  upper
    .copy(ray)
    .multiplyScalar(along)
    .addScaledVector(pole.normalize(), Math.sqrt(Math.max(0, a * a - along * along)));
  lower.copy(ray).multiplyScalar(distance).sub(upper).normalize();
  arm.setFromUnitVectors(rest.copy(elbow.position).normalize(), upper.normalize());
  shoulder.quaternion.copy(arm);
  lower.applyQuaternion(inverse.copy(arm).invert());
  elbow.quaternion.setFromUnitVectors(rest.copy(wrist.position).normalize(), lower);
  wrist.quaternion.setFromUnitVectors(rest.copy(b[i + 3].position).normalize(), ray.copy(wrist.position).normalize());
}
