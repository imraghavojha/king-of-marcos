import * as T from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import type { WorldQuery } from './context.ts';

const at = new T.Vector3();
/** Further away nobody can tell whether a man has gone behind something. */
const FAR = 70;
/** Whether this lens shows somebody who stands there: his chest or his head in the picture, and no wall in between. */
export function inPicture(camera: T.Camera, feet: Vec3, world: Pick<WorldQuery, 'raycast'>): boolean {
  const { x, y, z } = camera.position, eye: Vec3 = [x, y, z];
  return [1.2, 1.7].some((up) => {
    const to: Vec3 = [feet[0], feet[1] + up, feet[2]], d = Math.hypot(to[0] - x, to[1] - y, to[2] - z);
    if (d > FAR || d < 0.01) return d < 0.01;
    at.set(...to).project(camera);
    // A shoulder at the edge of the picture counts as well.
    if (at.z > 1 || Math.abs(at.x) > 1.08 || Math.abs(at.y) > 1.15) return false;
    const hit = world.raycast(eye, [(to[0] - x) / d, (to[1] - y) / d, (to[2] - z) / d], d);
    return !hit || Math.hypot(hit.point[0] - x, hit.point[1] - y, hit.point[2] - z) > d - 0.4;
  });
}
