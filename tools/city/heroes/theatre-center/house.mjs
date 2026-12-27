import * as T from 'three/webgpu';
import mirrorUrl from './vanity.jpg?inline';
export async function dressHouse(root, hero) {
  const local = new T.Group();
  local.position.fromArray(hero.origin);
  local.rotation.y = hero.yaw;
  root.add(local);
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
  return {
    tick(_snapshot, on) {
      reflection.emissiveIntensity = on ? 112 : 0;
    },
    dispose() {
      map.dispose();
      reflection.dispose();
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
