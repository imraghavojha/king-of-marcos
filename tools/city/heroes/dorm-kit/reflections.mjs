// Fixed views of the opposite wall, captured inside these two buildings.
// The textured surface is only needed within the room. The city mesh carries
// a lower-resolution version for free walks without a mission stage.
import * as T from 'three/webgpu';
import tower from '../dorm-tower/hero.json' with { type: 'json' };
import suite from '../dorm-san-jacinto/hero.json' with { type: 'json' };
export function mirrors(ctx, urls) {
  const root = new T.Group(),
    objects = [];
  root.name = 'Dorm mirrors';
  ctx.scene.add(root);
  const loader = new T.TextureLoader(),
    waiting = new T.MeshBasicNodeMaterial({ visible: false });
  let powered = true;
  for (let [name, site, sets] of [
    [
      'tower',
      tower,
      [
        [-6.5, 14.61, 4.62, 0],
        [6.5, 14.61, 4.62, 0],
      ],
    ],
    [
      'san-jacinto',
      suite,
      [
        [10.085, -22.152, 4.31, -Math.PI / 2],
        [-10.085, -22.152, 4.31, Math.PI / 2],
      ],
    ],
  ]) {
    const group = new T.Group();
    group.position.fromArray(site.origin);
    group.rotation.y = site.yaw;
    root.add(group);
    for (let [x, y, z, angle] of sets) {
      const mount = new T.Group();
      mount.position.set(x, z, -y);
      mount.rotation.y = angle;
      group.add(mount);
      for (let side of [-1, 1]) {
        const geom = new T.PlaneGeometry(0.936, 1.152);
        const uv = geom.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          uv.setX(i, 0.5 - side * 0.196 - (uv.getX(i) - 0.5) * 0.303);
          uv.setY(i, 0.488 + (uv.getY(i) - 0.5) * 0.672);
        }
        const mesh = new T.Mesh(geom, waiting);
        mesh.position.set(side * 0.637, 1.65, -0.209);
        mesh.visible = false;
        mount.add(mesh);
        objects.push({ mesh, name, at: mesh.getWorldPosition(new T.Vector3()) });
      }
    }
  }
  const mats = new Map();
  function update() {
    for (const { mesh, at, name } of objects) {
      mesh.visible = at.distanceToSquared(ctx.camera.position) < 11 ** 2;
      if (!mesh.visible) continue;
      if (!mats.has(name)) {
        const tex = loader.load(urls[name]);
        tex.colorSpace = T.SRGBColorSpace;
        mats.set(
          name,
          new T.MeshStandardNodeMaterial({
            map: tex,
            roughness: 0.29,
            color: 0x9da9ac,
            emissiveMap: tex,
            emissive: 0xffffff,
            emissiveIntensity: powered ? 147 : 0,
          }),
        );
      }
      mesh.material = mats.get(name);
    }
  }
  return {
    update,
    power(on) {
      powered = on;
      for (let m of mats.values()) m.emissiveIntensity = on ? 147 : 0;
    },
    dispose() {
      root.removeFromParent();
      waiting.dispose();
      for (const o of objects) o.mesh.geometry.dispose();
      for (const m of mats.values()) {
        m.map.dispose();
        m.dispose();
      }
    },
  };
}
