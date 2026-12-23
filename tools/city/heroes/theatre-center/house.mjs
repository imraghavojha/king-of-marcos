import * as T from 'three/webgpu';
import mirrorUrl from './vanity.jpg?inline';
export async function dressHouse(root, hero) {
  const local = new T.Group();
  local.position.fromArray(hero.origin);
  local.rotation.y = hero.yaw;
  root.add(local);
  const placed = new T.Object3D();
  const map = await new T.TextureLoader().loadAsync(mirrorUrl);
  map.colorSpace = T.SRGBColorSpace;
  const reflection = new T.MeshStandardNodeMaterial({
    map,
    color: 0xaaaaaa,
    roughness: 0.31,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 112,
  });
  for (let [x, y] of [
    [-12.38, 12],
    [-7.38, 17],
  ])
    for (let i = -1; i <= 1; i++) {
      const geom = new T.PlaneGeometry(1.068, 1.33);
      const uv = geom.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setX(j, 0.5 - i * 0.31 + (uv.getX(j) - 0.5) * 0.305);
      const mirror = new T.Mesh(geom, reflection);
      mirror.rotation.y = Math.PI;
      mirror.position.set(x + 1.31 * i, 1.97, y - 0.28);
      local.add(mirror);
    }
  // Contact and elongated cast shapes projected away from the nearest footlight.
  const shadowMat = new T.MeshBasicNodeMaterial({ color: 0x090509, transparent: true, opacity: 0.39, depthWrite: false });
  const shadows = new T.InstancedMesh(new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2), shadowMat, 32);
  shadows.frustumCulled = false;
  shadows.count = 0;
  local.add(shadows);
  const point = new T.Vector3();
  function project(x, y, z) {
    point.set(x, y, z).sub(local.position).applyAxisAngle(T.Object3D.DEFAULT_UP, -hero.yaw);
    if (Math.abs(point.x) > 6.96 || point.z > 2.85 || point.z < -6.9 || Math.abs(point.y - 1.88) > 0.35 || shadows.count >= 32)
      return;
    const d = Math.min(2.31, 0.31 + 0.37 * (2.83 - point.z), 0.5 * (point.z + 7));
    const a = 0.13 * Math.sin(point.x * 4);
    placed.position.set(point.x - d * Math.sin(a), 1.893, point.z - d * Math.cos(a));
    placed.rotation.y = a;
    placed.scale.set(0.249, 1, d);
    placed.updateMatrix();
    shadows.setMatrixAt(shadows.count++, placed.matrix);
  }
  return {
    tick(snapshot, on) {
      reflection.emissiveIntensity = on ? 112 : 0;
      shadows.count = 0;
      if (on && snapshot) {
        for (const p of snapshot.players) project(...p.position);
        const mob = snapshot.soldiers;
        for (let i = 0; i < mob.count && shadows.count < 32; i++) project(mob.x[i], mob.y[i], mob.z[i]);
        if (shadows.count) shadows.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      map.dispose();
      reflection.dispose();
      shadowMat.dispose();
      shadows.dispose();
    },
  };
}
export function beam(can, color) {
  // Nested cones avoid a hard silhouette at the edge of the lit haze.
  const material = new T.MeshBasicNodeMaterial({
    color,
    transparent: true,
    opacity: 0.079,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.FrontSide,
  });
  const cone = new T.Group();
  can.add(cone);
  for (let r of [0.85, 1.02, 1.18, 1.37, 1.53]) {
    const shell = new T.Mesh(new T.CylinderGeometry(0.118, r, 1, 28, 1, true).translate(0, -0.5, 0), material);
    shell.renderOrder = 30;
    cone.add(shell);
  }
  return { cone, material };
}
