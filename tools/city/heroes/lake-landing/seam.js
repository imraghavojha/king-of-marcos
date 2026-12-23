import { underwater } from './aquifer.js';
// A second, inverted horizon. The same notch in the battlements occurs in the
// clouds and under the hull, where the rising sand starts to fall upwards.
import * as T from 'three/webgpu';
import { environment, render, markStatic, moving, nits } from '../../../../src/client/render/api.ts';
import { attribute, vec3, float, mix, positionLocal, uv, instanceIndex } from 'three/tsl';
export function spring(ctx, vents) {
  const root = new T.Group();
  let seed = 1191;
  const roll = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const profile = [
    [-1, 0, 0],
    [-0.78, 0.09, 0.15],
    [-0.53, 0.04, 0.31],
    [-0.47, 0.21, 0.25],
    [-0.23, 0.15, 0.49],
    [-0.12, 0.03, 0.85],
    [0.05, 0, 1],
    [0.22, -0.14, 0.59],
    [0.27, -0.08, 0.4],
    [0.52, -0.13, 0.54],
    [0.71, -0.05, 0.21],
    [1, -0.25, 0],
  ];
  const material = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, color: 0x161d21, roughness: 1 });
  const u = uv().x,
    v = uv().y;
  const merlon = u.mul(97).fract().step(0.53).mul(0.08);
  const skyline = merlon.add(u.mul(13).fract().step(0.22).mul(0.23)).add(0.32);
  const edge = v.sub(skyline).smoothstep(-0.008, 0.008);
  // A daylit strip of horizon is seen edge-on through the fog.
  material.emissiveNode = nits(
    mix(vec3(0.008, 0.014, 0.016), vec3(0.43, 0.51, 0.5).mul(v.mul(0.65).add(0.29)), edge),
    1800,
  );
  function slit(above) {
    const positions = [],
      coords = [],
      index = [];
    for (const [t, d, w] of profile) {
      const i = positions.length / 3;
      for (const q of [-1, 1]) {
        if (above) positions.push(636 + 31 * t, -10 + 12 * d + q * w * 1.25, -367 + 19 * t);
        else
          positions.push(
            636 + 8.4 * t + 1.4 * d + q * w * 0.093,
            -41.51 + 0.085 * d,
            -367 + 6 * t - 2 * d - q * w * 0.15,
          );
        coords.push((t + 1) * 0.5, (q + 1) * 0.5);
      }
      if (i) index.push(i - 2, i - 1, i, i - 1, i + 1, i);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
    geo.setIndex(index);
    const cut = new T.Mesh(geo, material);
    markStatic(cut);
    root.add(cut);
  }
  slit(true);
  slit(false);
  const release = underwater(ctx, root, vents);
  const light = render.lights.add({ position: [636, -39.62, -367], color: 0xadc7bc, candela: 16, radius: 4 });
  const points = [],
    phase = [],
    indices = [];
  const bubbleShape = new T.SphereGeometry(1, 6, 4);
  const bubbleMaterial = new T.MeshStandardNodeMaterial({ roughness: 0.06, color: 0x95caac, metalness: 0.31 });
  const count = 36;
  const bubbles = new T.InstancedMesh(bubbleShape, bubbleMaterial, count);
  const object = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const x = 0,
      y = 0,
      z = 0,
      k = i % 3;
    object.position.set(
      x + k * 0.82 - 0.82 + roll() * 0.21 - 0.1,
      y + 0.06,
      z + Math.cos(k * 4) * 0.41 + roll() * 0.21 - 0.1,
    );
    object.scale.setScalar(0.012 + roll() ** 2 * 0.037);
    object.updateMatrix();
    bubbles.setMatrixAt(i, object.matrix);
  }
  const vertical = (t) => {
    const a = t.mul(0.58).add(float(instanceIndex).mul(0.618)).fract();
    return positionLocal.add(vec3(a.mul(7).sin().mul(0.096), a.mul(1.68), a.mul(0.33)));
  };
  bubbleMaterial.positionNode = moving(vertical(environment.time), vertical(environment.timePrevious));
  root.add(bubbles);
  // Only the nearest spring needs physically rising bubbles and sand.
  const idle = render.addPass({
    name: 'Spring column',
    stage: 'beforeOpaque',
    render({ camera }) {
      let distance = 28 * 28,
        near = -1;
      for (let i = 0; i < vents.length; i++) {
        const [x, , z] = vents[i];
        const d = (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2;
        if (d < distance) {
          distance = d;
          near = i;
        }
      }
      bubbles.visible = grains.visible = near >= 0;
      if (near < 0) return;
      bubbles.position.fromArray(vents[near]);
      geo.setDrawRange(near * 140 * 9, 140 * 9);
    },
  });
  for (const [j, [x, y, z]] of vents.entries()) {
    for (let k = 0; k < 140; k++) {
      const offset = roll(),
        a = roll() * Math.PI * 2,
        r = 0.24 * roll(),
        s = 0.009 + roll() * 0.014;
      const X = x + r * Math.cos(a) + (k % 3) * 0.82 - 0.82,
        Z = z + r * Math.sin(a) + Math.cos((k % 3) * 4) * 0.41;
      const i = points.length / 3;
      points.push(X - s, y, Z, X + s, y, Z, X, y + 0.027, Z + s, X, y + 0.026, Z - s);
      for (let h = 0; h < 4; h++) phase.push(offset, j === 3 ? -1 : 1);
      indices.push(i, i + 1, i + 2, i, i + 1, i + 3, i + 1, i + 2, i + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('phase', new T.Float32BufferAttribute(phase, 2));
  geo.setIndex(indices);
  const sand = new T.MeshStandardNodeMaterial({ color: 0xd8dbbf, side: T.DoubleSide, roughness: 0.87 });
  geo.computeVertexNormals();
  sand.emissiveNode = nits(0xeadcb6, 270);
  const rate = attribute('phase', 'vec2');
  const rise = (time) => {
    const t = rate.x.add(time.mul(0.53).mul(rate.y)).fract();
    return positionLocal.add(vec3(t.mul(7).sin().mul(0.11), t.mul(float(1).sub(t)).mul(2.01), t.mul(0.397)));
  };
  sand.positionNode = moving(rise(environment.time), rise(environment.timePrevious));
  const grains = new T.Mesh(geo, sand);
  root.add(grains);
  ctx.scene.add(root);
  return () => {
    idle();
    release();
    bubbles.dispose();
    bubbleMaterial.dispose();
    light.remove();
    root.traverse((o) => o.geometry?.dispose());
    material.dispose();
    sand.dispose();
    ctx.scene.remove(root);
  };
}
