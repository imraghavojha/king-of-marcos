import type { Camera, PerspectiveCamera } from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';

type Range = { first: number; count: number };
type Trim = (camera: Camera, range: Range) => void;

/** The immutable skyline has no destructible panel offsets. Put the backs
 * of buildings in one tail so the main camera can stop before them. Keep
 * both runs in original order. A new viewpoint outside the ball gets both. */
export function skyFacing(camera: PerspectiveCamera, origin: Vec3, position: Float32Array, index: Uint32Array) {
  if (index.length < 3 * 512) return;
  const radius = 400;
  const eye = camera.position.clone(), at = camera.getWorldPosition(eye.clone());
  const x = at.x - origin[0], y = at.y - origin[1], z = at.z - origin[2];
  const tail = new Uint32Array(index.length);
  let end = 0, n = 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ax = position[a], ay = position[a + 1], az = position[a + 2];
    const u = position[b] - ax, v = position[b + 1] - ay, w = position[b + 2] - az;
    const p = position[c] - ax, q = position[c + 1] - ay, r = position[c + 2] - az;
    const nx = v * r - w * q, ny = w * p - u * r, nz = u * q - v * p;
    const away = nx * (ax - x) + ny * (ay - y) + nz * (az - z), area2 = nx * nx + ny * ny + nz * nz;
    // The signed distance to this face is away / |normal|. Every eye
    // in the ball is behind it if that distance exceeds the radius.
    // Leave 100 m for rounding on distant faces and retain thin slivers.
    const edge2 = Math.max(u * u + v * v + w * w, p * p + q * q + r * r);
    if (away > 0 && area2 > 0.01 * edge2 && away * away > area2 * (radius + 100) ** 2) {
      tail[n++] = index[i]; tail[n++] = index[i + 1]; tail[n++] = index[i + 2];
    } else {
      index[end++] = index[i]; index[end++] = index[i + 1]; index[end++] = index[i + 2];
    }
  }
  if (!n) return;
  index.set(tail.subarray(0, n), end);
  return (trim?: Trim): Trim => (view, range) => {
    if (view === camera && eye.setFromMatrixPosition(view.matrixWorld).distanceToSquared(at) <= radius * radius) {
      range.count = Math.max(0, Math.min(range.count, end - range.first));
    }
    if (range.count) trim?.(view, range);
  };
}
