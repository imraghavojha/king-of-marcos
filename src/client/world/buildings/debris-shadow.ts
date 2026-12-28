import * as THREE from 'three/webgpu';

// Every flat facet needs its own colour and normal, but the depth passes
// only need position. Point coincident corners at one vertex. Keep the
// triangles, their winding, the instance buffer and draw order unchanged.
export function indexShadow(mesh: THREE.InstancedMesh) {
  const g = mesh.geometry, p = g.attributes.position;
  if (g.index) return;
  const first = new Map<string, number>(), indices: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const key = p.getX(i) + ',' + p.getY(i) + ',' + p.getZ(i);
    let index = first.get(key);
    if (index === undefined) { first.set(key, i); index = i; }
    indices.push(index);
  }
  const depth = new THREE.BufferGeometry();
  depth.setAttribute('position', p);
  depth.setIndex(indices);
  g.addEventListener('dispose', () => depth.dispose());
  mesh.onBeforeShadow = () => { mesh.geometry = depth; };
  mesh.onAfterShadow = () => { mesh.geometry = g; };
}
