import { floorBody } from './floor-body.ts';
import * as T from 'three/webgpu';

// A fallen floor, sometimes a single fragment, shares the vertex array of a
// whole building. Bound its actual indices. Shot-out faces can only make this
// conservative, and on rewind the same original bounds are valid again.
const stride = 96 * 3;
export function floorShadow(mesh: T.Mesh): void {
  const full = mesh.geometry, g = floorBody(full) ?? full;
  const index = g.index!, p = g.attributes.position;
  let version = full.index!.version;
  // At handover bullet holes change the index. A simplified triangle
  // might span a lost panel, so fall back until the checkpoint restores it.
  const rest = g === full ? null : full.index!.array.slice();
  let intact = true;
  if (!index.count) return;
  const cells: T.Box3[] = [], point = new T.Vector3(), inverse = new T.Matrix4();
  const local = new T.Frustum(), clip = new T.Matrix4();
  for (let i = 0; i < index.count; i += stride) {
    const box = new T.Box3(), end = Math.min(index.count, i + stride);
    for (let j = i; j < end; j++) box.expandByPoint(point.fromBufferAttribute(p, index.getX(j)));
    cells.push(box.expandByScalar(0.025));
  }
  let start = 0, count = 0;
  const reaches = (box: T.Box3, radius: number) => {
    if (!local.intersectsBox(box)) return false;
    if (!radius) return true;
    const x = Math.max(0, box.min.x - point.x, point.x - box.max.x);
    const y = Math.max(0, box.min.y - point.y, point.y - box.max.y);
    const z = Math.max(0, box.min.z - point.z, point.z - box.max.z);
    return x * x + y * y + z * z <= radius * radius;
  };
  mesh.onBeforeShadow = (_renderer, _object, camera) => {
    if (rest) {
      const current = full.index!;
      if (version !== current.version) {
        version = current.version;
        intact = rest.every((id, i) => id === current.array[i]);
      }
      if (!intact || full.drawRange.start !== 0 || full.drawRange.count < current.count) return;
      mesh.geometry = g;
    }
    start = g.drawRange.start; count = g.drawRange.count;
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    local.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth);
    // Lamps live at the origin of their view matrix. A floor's transform
    // is rigid, including the inverse rest transform of a borrowed section.
    let radius = 0;
    if ((camera as T.PerspectiveCamera).isPerspectiveCamera) {
      inverse.copy(mesh.matrixWorld).invert();
      point.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
      radius = (camera as T.PerspectiveCamera).far * inverse.getMaxScaleOnAxis();
    }
    let first = 0, last = cells.length;
    while (first < last && !reaches(cells[first], radius)) first++;
    while (last > first && !reaches(cells[last - 1], radius)) last--;
    const from = Math.max(start, first * stride), end = Math.min(start + count, index.count, last * stride);
    g.setDrawRange(from, Math.max(0, end - from));
  };
  mesh.onAfterShadow = () => {
    if (mesh.geometry !== g) return;
    g.setDrawRange(start, count);
    mesh.geometry = full;
  };
}
