import { MeshoptSimplifier as reduce } from 'meshoptimizer/simplifier';
import * as T from 'three/webgpu';

// Keep the original intact if the optional WASM module hasn't loaded yet.
// Pick the body once when the level is made, never during the fall.
let ready = false;
if (reduce.supported) void reduce.ready.then(() => { ready = true; }, () => {});

export function floorBody(g: T.BufferGeometry): T.BufferGeometry | undefined {
  const src = g.index, p = g.attributes.position;
  if (!ready || !src || src.count < 1500 || !(p.array instanceof Float32Array) || p.itemSize !== 3) return;
  // Work only on the panel vertices in this chunk. A whole office tower's
  // vertex buffer can be shared by many small fragments.
  const local = Uint32Array.from(src.array), [remap, n] = reduce.compactMesh(local);
  const position = new Float32Array(n * 3), source = new Uint32Array(n);
  for (let i = 0; i < remap.length; i++) {
    const j = remap[i];
    if (j >= n) continue;
    source[j] = i;
    position[j * 3] = p.array[i * 3]; position[j * 3 + 1] = p.array[i * 3 + 1]; position[j * 3 + 2] = p.array[i * 3 + 2];
  }
  // Normals, UVs and tints make otherwise identical corners into seams.
  // Keep folds such as paired faces of a thin railing. Budget half a texel
  // of simplification error in the 12 m sun map on High.
  const welded = reduce.generatePositionRemap(position, 3);
  for (let i = 0; i < local.length; i++) local[i] = welded[local[i]];
  const [indices] = reduce.simplify(local, position, 3, Math.floor(local.length / 12) * 3, 0.006,
    ['ErrorAbsolute', 'Permissive', 'PreserveFolds']);
  if (!indices.length || indices.length > src.count * 0.9) return;
  for (let i = 0; i < indices.length; i++) indices[i] = source[indices[i]];
  const depth = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(g.attributes)) depth.setAttribute(name, attribute);
  depth.setIndex(new T.BufferAttribute(indices, 1));
  g.addEventListener('dispose', () => depth.dispose());
  return depth;
}
