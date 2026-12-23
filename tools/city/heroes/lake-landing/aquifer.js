// Submerged life is visual only. One shared patch follows the closest point on
// the voyage. Sample the actual bed for the spaces between mapped vents.
import * as T from 'three/webgpu';
import { swimmer } from './fauna.js';
import { attribute, float, vec3, positionLocal, positionWorld, instanceIndex, normalWorld } from 'three/tsl';
import {
  moving,
  environment,
  render,
  nits,
  surfaceNoise,
  sceneDistance,
} from '../../../../src/client/render/api.ts';

function mottled(properties) {
  const mat = new T.MeshStandardNodeMaterial({ roughness: 0.83, ...properties });
  const p = positionWorld,
    time = environment.time;
  const wave = p.x
    .mul(5.1)
    .add(p.z.mul(2.7))
    .add(time.mul(1.3))
    .sin()
    .add(p.z.mul(7.4).sub(p.x.mul(3.83)).add(time.mul(0.95)).cos())
    .add(p.z.mul(13.6).add(p.x.mul(9.11)).sub(time.mul(2.21)).sin().mul(0.42));
  const drift = surfaceNoise(p.xz.mul(0.125).add(time.mul(0.014)));
  const depth = float(-38.72).sub(p.y).max(0);
  const caustic = wave.add(drift.b.mul(0.54)).abs().smoothstep(0.021, 0.166).oneMinus();
  const light = caustic.mul(normalWorld.y.max(0.08)).mul(drift.r.mul(0.67).add(0.56));
  const attenuation = depth.mul(vec3(-0.27, -0.092, -0.076)).exp();
  mat.colorNode = properties.vertexColors
    ? attenuation
    : vec3(0.65, 0.56, 0.4).mul(attenuation).mul(drift.g.mul(0.74).add(0.54));
  mat.emissiveNode = nits(vec3(0.52, 0.96, 0.79), light.mul(1310).add(depth.mul(4)));
  return mat;
}

function eelgrass() {
  const points = [],
    colors = [],
    index = [],
    flex = [];
  // A folded keel catches light as a long leaf turns edge-on in the current.
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4,
      phase = j * 0.934,
      len = 2.45 + 0.81 * Math.sin(phase);
    let start = points.length / 3;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        s = 0.013 * (1 - t * t) + 0.001;
      const cx = Math.cos(a) * t * 0.31 - t * t * len * 0.93,
        cz = Math.sin(a) * t * 0.36 + 0.11 * Math.sin(t * 6 + a) * t + t * 0.81;
      const y = len * (1.12 * t - 0.76 * t * t) + 0.04 * Math.sin(a + t * 10);
      const twist = a + t * 3;
      for (const q of [-1, 0, 1]) {
        points.push(cx + Math.cos(twist) * s * q, y + (q ? 0 : 0.004), cz + Math.sin(twist) * s * q);
        flex.push(t, phase);
        const c = (q === 0 ? 1.33 : 0.83) * (0.35 + 0.61 * t);
        colors.push(c * 0.068, c * 0.231, c * 0.032);
      }
      if (!i) continue;
      for (let k = 0; k < 2; k++) {
        const m = start + i * 3 + k;
        index.push(m - 3, m, m - 2, m, m + 1, m - 2);
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [name, v, size] of [
    ['position', points, 3],
    ['color', colors, 3],
    ['flex', flex, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(v, size));
  g.setIndex(index);
  g.computeVertexNormals();
  const mat = mottled({ vertexColors: true, side: T.DoubleSide }),
    f = attribute('flex', 'vec2');
  const sway = (time) => {
    const phase = f.x.mul(5).sub(time.mul(1.92)).add(f.y).add(float(instanceIndex).mul(0.67));
    return positionLocal.add(
      vec3(phase.sin().mul(0.14), phase.mul(1.41).cos().mul(0.091), phase.mul(0.7).sin().mul(0.16)).mul(
        f.x.mul(f.x),
      ),
    );
  };
  mat.positionNode = moving(sway(environment.time), sway(environment.timePrevious));
  return [g, mat];
}
function animal(turtle) {
  const geometry = swimmer(turtle);
  const mat = mottled({ vertexColors: true });
  const drift = (time) => {
    const centre = attribute('swimOrigin', 'vec3');
    const phase = time.mul(turtle ? 0.38 : 0.78).add(float(instanceIndex).mul(1.67)),
      p = positionLocal.sub(centre);
    const tail = p.x
      .negate()
      .smoothstep(0, 0.21)
      .mul(0.044)
      .mul(phase.mul(9).add(p.x.mul(22)).sin());
    const fin = p.z
      .abs()
      .smoothstep(0.119, 0.215)
      .mul(0.064)
      .mul(phase.mul(5).add(p.x.mul(8)).sin());
    const t = phase.mul(0.49),
      swing = t.sin(),
      turn = t.cos();
    const x = turtle ? p.x : p.x.add(tail.mul(0.29)),
      z = turtle ? p.z : p.z.add(tail);
    return vec3(
      x.mul(turn).sub(z.mul(swing)).add(swing.mul(1.15)),
      p.y.add(phase.sin().mul(0.106)).add(turtle ? fin : 0),
      x.mul(swing).add(z.mul(turn)).sub(turn.mul(1.15)),
    ).add(centre);
  };
  mat.positionNode = moving(drift(environment.time), drift(environment.timePrevious));
  return [geometry, mat];
}

// Scoured runnel around three vents. The sand lip is shallower on the
// downstream side and the exposed mineral stratum changes with the current.
function sandRill(low) {
  const g = new T.PlaneGeometry(8, 5, low ? 42 : 84, low ? 28 : 52);
  g.rotateX(-Math.PI / 2);
  const vertices = g.attributes.position,
    colors = new Float32Array(vertices.count * 3);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    const r = Math.hypot(x * 0.245, z * 0.389);
    let d = 10;
    for (let k = 0; k < 3; k++)
      d = Math.min(d, Math.hypot(x - (k - 1) * 0.82, 1.29 * (z - Math.cos(k * 4) * 0.41)));
    const lip = 0.082 * Math.exp(-((d - 0.345) ** 2) / 0.022);
    const corrugation = 0.015 * Math.sin(22 * x + 3 * Math.cos(5 * z)) + 0.009 * Math.cos(x * 13 + z * 17);
    vertices.setY(
      i,
      -0.066 - r ** 3 * 0.24 + lip + corrugation - 0.14 * Math.exp(-21 * d * d) - 0.37 * Math.max(0, r - 0.75),
    );
    const value =
      (0.65 + 0.24 * Math.cos(1.62 * r) + 0.066 * Math.sin(x * 6 + z * 9)) * (0.63 + 0.37 * Math.min(1, d * 3));
    colors.set([value, value * 0.97, value * 0.786], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const m = mottled({ vertexColors: true });
  const silt = surfaceNoise(positionWorld.xz.mul(1.8));
  m.colorNode = m.colorNode.mul(silt.b.mul(0.38).add(0.81));
  return new T.Mesh(g, m);
}
export function underwater(ctx, root, vents) {
  const low = ctx.tier === 'low';
  const geo = new T.SphereGeometry(1, low ? 10 : 14, low ? 6 : 9),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r = 1 + 0.11 * Math.cos(x * 6 + 3 * z) * Math.sin(7 * y + 3 * z) + 0.054 * Math.sin(z * 10 + x * 5);
    p.setXYZ(i, x * r, y * r + z * 0.15, z * r);
  }
  geo.computeVertexNormals();
  const rocks = mottled({ color: 0xd0c4a6 });

  const bed = sandRill(low);
  root.add(bed);
  // Only submerged cameras see the scattering along the line of sight.
  // The overhead glass already gets absorption from the water renderer.
  const scatter = new T.MeshBasicNodeMaterial({
    transparent: true,
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
  });
  scatter.colorNode = nits(environment.groundRadiance.mul(vec3(0.056, 0.31, 0.34)), 1);
  scatter.opacityNode = sceneDistance().max(0).mul(-0.115).exp().oneMinus().mul(0.94);
  const volume = new T.Mesh(new T.SphereGeometry(4, 10, 6), scatter);
  volume.renderOrder = 6;
  volume.frustumCulled = false;
  root.add(volume);
  const objects = [];
  const mesh = ([g, m], count) => {
    const o = new T.InstancedMesh(g, m, count);
    o.frustumCulled = false;
    root.add(o);
    objects.push(o);
    return o;
  };
  const density = low ? 78 : 120,
    shards = low ? 124 : 265;
  const weeds = mesh(eelgrass(), density),
    stones = mesh([geo, rocks], low ? 62 : 116);
  const fish = mesh(animal(false), 14),
    turtles = mesh(animal(true), 2);
  for (const o of [fish, turtles])
    o.geometry.setAttribute('swimOrigin', new T.InstancedBufferAttribute(new Float32Array(o.count * 3), 3));
  const shingle = new T.SphereGeometry(1, 6, 4);
  const pebbles = mesh([shingle, rocks], shards);
  const temp = new T.Object3D(),
    c = new T.Color(),
    ground = ctx.level?.world?.ground;
  let seed = 1,
    previous = '',
    live = false;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const set = (mesh, x, y, z, w, h, d, a, tint) => {
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.y = a;
    temp.updateMatrix();
    if (tint) mesh.setColorAt(mesh.count, c.setRGB(tint, tint * 0.974, tint * 0.81));
    mesh.geometry.attributes.swimOrigin?.setXYZ(mesh.count, x, y, z);
    mesh.setMatrixAt(mesh.count++, temp.matrix);
  };
  function distribute(X, Y, Z, vent) {
    for (const mesh of objects) mesh.count = 0;
    seed = (Math.floor(X) * 157 + Math.floor(Z)) >>> 0;
    const height = (x, z) => Math.max(ground?.heightAt(x, z, 'ground') ?? Y - 0.35, vent ? Y - 0.28 : Y - 0.44);
    const wet = (x, z) => !ground || ground.waterDepth(x, z) > 1.23;
    for (let i = 0; i < density; i++) {
      const a = i * 2.39996,
        r = 1.47 + random() ** 1.4 * 5.12;
      const u = r * Math.cos(a),
        v = r * Math.sin(a) * 0.69,
        x = X + u,
        z = Z + v;
      const h = height(x, z),
        sc = 0.43 + random() * 0.87;
      if (!wet(x, z)) continue;
      // Sand scour prevents long rooted strands crossing the centre of a boil.
      const length = vent && u > -0.65 && u < 3.6 && Math.abs(v) < 2.28 ? 0.28 : 1;
      set(
        weeds,
        x,
        h - 0.048,
        z,
        sc * length,
        sc * 1.15 * length,
        sc * length,
        0.36 * (random() - 0.5),
        0.47 + random() * 0.59,
      );
      if (i < (low ? 31 : 58)) {
        const span = 0.13 + random() * 0.6;
        set(
          stones,
          x,
          h + 0.013,
          z,
          span,
          span * (0.25 + random() * 0.42),
          span * 0.69,
          a,
          0.39 + random() * 0.48,
        );
        set(
          stones,
          x + 0.08,
          h + 0.075,
          z + 0.04,
          span * 0.9,
          span * 0.32,
          span * 0.602,
          a,
          0.52 + random() * 0.47,
        );
      }
    }
    for (let i = 0; i < shards; i++) {
      const a = i * 2.39996,
        r = 0.58 + random() ** 0.87 * 4,
        u = r * Math.cos(a),
        v = r * 0.69 * Math.sin(a);
      const size = 0.012 + random() ** 2 * 0.093;
      if (!wet(X + u, Z + v)) continue;
      set(
        pebbles,
        X + u,
        Math.max(height(X + u, Z + v), Y - 0.074 - r * 0.079),
        Z + v,
        size,
        size * 0.61,
        size * 0.82,
        a,
        0.27 + random() * 0.83,
      );
    }
    if (vent || wet(X, Z))
      for (let i = 0; i < (low ? 10 : 14); i++) {
        const s = 0.64 + 0.77 * random();
        set(fish, X + (random() - 0.5) * 2.2, Y + 0.94 + random() * 0.57, Z + (random() - 0.5) * 2.2, s, s, s, 0);
      }
    if (vent) set(turtles, X + 0.31, Y + 0.94, Z - 0.22, 0.89, 0.89, 0.89, 0);
    if (vent && !low) set(turtles, X - 1.8, Y + 0.47, Z + 1.14, 0.64, 0.64, 0.64, 0);
    for (const mesh of objects) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      if (mesh.geometry.attributes.swimOrigin) mesh.geometry.attributes.swimOrigin.needsUpdate = true;
    }
  }
  // Reuse the same five draws at every spring. No scene traversal per blade or animal.
  const off = render.addPass({
    name: 'Spring bed',
    stage: 'beforeOpaque',
    render({ camera }) {
      const { x, y, z } = camera.position;
      let nearest = -1,
        r = Infinity;
      for (let j = 0; j < vents.length; j++) {
        const [u, , v] = vents[j],
          d = (x - u) ** 2 + (z - v) ** 2;
        if (d < r) {
          nearest = j;
          r = d;
        }
      }
      const vent = r < 82;
      const active = y < -28 && z < -98 && x > 480 && x < 895 && (vent || (ground?.waterDepth(x, z) ?? 0) > 1.85);
      if (active !== live || !previous) for (const o of objects) o.visible = active;
      live = active;
      volume.visible = active && y < -38.84;
      if (volume.visible) volume.position.copy(camera.position);
      bed.visible = vent && active;
      if (!active) return;
      if (vent) bed.position.fromArray(vents[nearest]);
      let u = Math.round(x / 7) * 7,
        v = Math.round(z / 7) * 7;
      if (!vent && ground.waterDepth(u, v) < 1.85) {
        u = Math.round(x / 2) * 2;
        v = Math.round(z / 2) * 2;
      }
      const key = vent ? nearest : u * 10000 + v;
      if (previous !== key) {
        if (vent) distribute(...vents[nearest], true);
        else distribute(u, ground.heightAt(u, v, 'ground') + 0.31, v, false);
        previous = key;
      }
    },
  });
  return () => {
    off();
    scatter.dispose();
    bed.material.dispose();
    for (const material of new Set(objects.map((o) => o.material))) material.dispose();
    for (const o of objects) o.dispose();
  };
}
