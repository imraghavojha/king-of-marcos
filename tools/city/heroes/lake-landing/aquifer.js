// Submerged life is visual only. One shared patch follows the closest point on
// the voyage. Sample the actual bed for the spaces between mapped vents.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attribute, float, vec3, positionLocal, positionWorld, instanceIndex, normalWorld } from 'three/tsl';
import { moving, environment, render, nits } from '../../../../src/client/render/api.ts';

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
  const light = wave.abs().smoothstep(0.015, 0.2).oneMinus().mul(normalWorld.y.max(0.1));
  mat.emissiveNode = nits(vec3(0.58, 0.98, 0.72), light.mul(790).add(9));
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
      len = 1.36 + 0.38 * Math.sin(phase);
    let start = points.length / 3;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        s = 0.037 * (1 - t * t) + 0.002;
      const cx = Math.cos(a) * t * 0.37 - t * t * len * 0.67,
        cz = Math.sin(a) * t * 0.36 + 0.11 * Math.sin(t * 6 + a) * t + t * 0.49;
      const y = len * (1.34 * t - 0.67 * t * t) + 0.04 * Math.sin(a + t * 10);
      const twist = a + t * 3;
      for (const q of [-1, 0, 1]) {
        points.push(cx + Math.cos(twist) * s * q, y + (q ? 0 : 0.014), cz + Math.sin(twist) * s * q);
        flex.push(t, phase);
        const c = (q === 0 ? 1.33 : 0.83) * (0.35 + 0.61 * t);
        colors.push(c * 0.089, c * 0.353, c * 0.049);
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
    const phase = f.x.mul(5).sub(time.mul(2.59)).add(f.y).add(float(instanceIndex).mul(0.67));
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
  const pieces = [];
  function ellipsoid(x, y, z, w, h, d, colour, a = 0, roll = 0, n = 8) {
    const part = new T.SphereGeometry(1, n, 5);
    part.scale(w, h, d);
    part.rotateY(a);
    part.rotateZ(roll);
    part.translate(x, y, z);
    const count = part.attributes.position.count,
      colors = new Float32Array(3 * count),
      c = new T.Color(colour);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    part.setAttribute('color', new T.BufferAttribute(colors, 3));
    pieces.push(part);
  }
  if (turtle) {
    ellipsoid(0, 0, 0, 0.284, 0.112, 0.219, 0x383e21, 0, 0, 14);
    ellipsoid(0, -0.033, 0, 0.293, 0.055, 0.223, 0xb8a459, 0, 0, 14);
    for (let k = -1; k <= 1; k++)
      for (let j = -1; j <= 1; j++) {
        ellipsoid(
          j * 0.128,
          0.092 - 0.017 * Math.abs(j) - 0.021 * Math.abs(k),
          k * 0.116,
          0.084,
          0.033,
          0.078,
          0x706a37 + j * 0x0a0603,
          0,
          -j * 0.27,
          7,
        );
      }
    for (const q of [-1, 1]) {
      for (let k = -2; k <= 2; k++)
        ellipsoid(
          0.083 * k,
          0.025,
          q * (0.187 - 0.012 * k * k),
          0.045,
          0.026,
          0.029,
          0x957d45,
          q * k * 0.24,
          0,
          6,
        );
    }
    ellipsoid(0.259, 0.008, 0, 0.147, 0.05, 0.057, 0x626734);
    ellipsoid(0.365, 0.041, 0, 0.083, 0.056, 0.069, 0x858847);
    for (const q of [-1, 1]) {
      ellipsoid(0.398, 0.063, q * 0.053, 0.016, 0.014, 0.011, 0x151811);
      ellipsoid(0.347, 0.045, q * 0.062, 0.026, 0.012, 0.008, 0xca5627);
      for (const s of [-1, 1]) ellipsoid(s * 0.173, -0.047, q * 0.22, 0.144, 0.029, 0.048, 0x676335, s * q * 0.92);
    }
  } else {
    ellipsoid(0.13, -0.013, 0, 0.039, 0.008, 0.032, 0x464e39);
    for (let j = 0; j < 4; j++) ellipsoid(0.061 - j * 0.042, 0.051, 0, 0.013, 0.009, 0.017, 0x59604b, 0, 0, 6);
    ellipsoid(0, 0, 0, 0.167, 0.059, 0.043, 0x729785, 0, 0, 12);
    ellipsoid(0.024, -0.021, 0, 0.124, 0.04, 0.045, 0xb5b697);
    ellipsoid(-0.04, 0.055, 0, 0.066, 0.023, 0.004, 0x467355, 0, -0.31);
    for (const q of [-1, 1]) {
      ellipsoid(-0.18, 0.027 * q, 0, 0.062, 0.018, 0.009, 0xa5894a, 0, -q * 0.48);
      ellipsoid(0.109, 0.016, 0.031 * q, 0.013, 0.013, 0.009, 0x18191a);
      ellipsoid(0.111, 0.018, 0.041 * q, 0.005, 0.006, 0.002, 0xe9db9d);
      ellipsoid(0.042, -0.014, 0.047 * q, 0.048, 0.008, 0.014, 0x876238, q * 0.51);
      ellipsoid(0, 0.016, q * 0.039, 0.119, 0.008, 0.005, 0x405443);
    }
  }
  const geometry = mergeGeometries(pieces);
  for (const p of pieces) p.dispose();
  const mat = mottled({ vertexColors: true });
  const drift = (time) => {
    const centre = attribute('swimOrigin', 'vec3');
    const phase = time.mul(turtle ? 0.57 : 1.04).add(float(instanceIndex).mul(1.67)),
      p = positionLocal.sub(centre);
    const tail = p.x
      .negate()
      .smoothstep(0, 0.21)
      .mul(0.073)
      .mul(phase.mul(9).add(p.x.mul(15)).sin());
    const fin = p.z
      .abs()
      .smoothstep(0.157, 0.33)
      .mul(0.113)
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
        r = 1.67 + random() ** 1.3 * 5.58;
      const u = r * Math.cos(a),
        v = r * Math.sin(a) * 0.69,
        x = X + u,
        z = Z + v;
      const h = height(x, z),
        sc = 0.43 + random() * 0.87;
      if (!wet(x, z)) continue;
      set(weeds, x, h - 0.048, z, sc, sc * 1.15, sc, 0.55 * (random() - 0.5), 0.47 + random() * 0.59);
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
    if (vent) set(turtles, X + 0.31, Y + 0.94, Z - 0.22, 1.11, 1.11, 1.11, 0);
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
      if (!active) return;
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
    for (const o of objects) o.dispose();
  };
}
