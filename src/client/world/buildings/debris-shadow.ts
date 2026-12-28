import * as THREE from 'three/webgpu';

const identity = new THREE.Matrix4();

// Every flat facet needs its own colour and normal, but the depth passes
// only need position. Point coincident corners at one vertex. Keep instance IDs
// and draw order even when a simpler outline replaces the broken faces.
export function indexShadow(mesh: THREE.InstancedMesh, body = mesh.geometry, small = false) {
  const g = mesh.geometry, p = body.attributes.position;
  if (body.index) return;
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
  // Instance IDs also address the motion history. Only shorten the tail of a
  // draw, and restore it before another light or the player's view sees it.
  const clip = new THREE.Matrix4(), frustum = new THREE.Frustum();
  const transforms = mesh.instanceMatrix.array;
  let count = 0, radius2 = 0;
  for (const a of new Set([p, g.attributes.position])) {
    for (let i = 0; i < a.count; i++) radius2 = Math.max(radius2, a.getX(i) ** 2 + a.getY(i) ** 2 + a.getZ(i) ** 2);
  }
  const trim = (camera: THREE.Camera, lamp?: THREE.PerspectiveCamera) => {
    count = mesh.count;
    if (count < 16 && !lamp) return;
    // Loose rubble lives in world coordinates. A spot map reaches only
    // to its lamp's radius, even at the corners of its square frustum.
    const reach = lamp?.far ?? 0, eye = lamp?.position;
    const pixels = lamp && small ? lamp.projectionMatrix.elements[5] * 1024 : 0;
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth);
    const m = transforms;
    outer: for (let at = (count - 1) * 16; at >= 0; at -= 16) {
      const x = m[at + 12], y = m[at + 13], z = m[at + 14];
      if (eye) {
        const d2 = (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2;
        const scale2 = Math.max(m[at] ** 2 + m[at + 1] ** 2 + m[at + 2] ** 2,
          m[at + 4] ** 2 + m[at + 5] ** 2 + m[at + 6] ** 2, m[at + 8] ** 2 + m[at + 9] ** 2 + m[at + 10] ** 2);
        const r = Math.sqrt(radius2 * scale2);
        // Stop at two texels. Use axial depth so a grazing piece survives.
        const near = clip.elements[3] * x + clip.elements[7] * y + clip.elements[11] * z + clip.elements[15] - r;
        if (d2 > (reach + r) ** 2 || (small && 2 * near > pixels * r)) {
          mesh.count--;
          continue;
        }
      }
      for (let a = 0; a < 6; a++) {
        const plane = frustum.planes[a], n = plane.normal;
        const d = x * n.x + y * n.y + z * n.z + plane.constant + 0.02;
        if (d >= 0) continue;
        // Plane normal in instance space, including non-uniform scaling.
        const u = n.x * m[at] + n.y * m[at + 1] + n.z * m[at + 2];
        const v = n.x * m[at + 4] + n.y * m[at + 5] + n.z * m[at + 6];
        const w = n.x * m[at + 8] + n.y * m[at + 9] + n.z * m[at + 10];
        if (d * d > radius2 * (u * u + v * v + w * w)) {
          mesh.count--;
          continue outer;
        }
      }
      break;
    }
  };
  // Both callbacks can only shorten a batch. Only Debris.write can
  // supply the first instance, before any cameras are projected.
  mesh.userData.trimDebris = true;
  mesh.onBeforeShadow = (_renderer, _object, camera) => {
    mesh.geometry = depth;
    if (small && (camera as THREE.OrthographicCamera).right >= 130) {
      count = mesh.count;
      mesh.count = 0;
    } else {
      const lamp = camera as THREE.PerspectiveCamera;
      trim(camera, lamp?.isPerspectiveCamera && mesh.matrixWorld.equals(identity) ? lamp : undefined);
    }
  };
  mesh.onAfterShadow = () => { mesh.geometry = g; mesh.count = count; };
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (mesh.geometry !== g) return; // Shadow draws already have their own range.
    trim(camera);
    // Keep the velocity update even if the entire batch is offscreen.
    // Three copies the whole previous matrix buffer on a submitted draw.
    if (!mesh.count && count) mesh.count = 1;
  };
  mesh.onAfterRender = () => { if (mesh.geometry === g) mesh.count = count; };
}
