import { MeshBVH } from 'three-mesh-bvh';
import { DataUtils, Ray, Triangle, Vector3, BufferAttribute, BufferGeometry, DoubleSide } from 'three/webgpu';
import type { ArmyData, Part } from './data.ts';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const pi = Math.PI;
function unpack(a: Uint32Array, o: number, range: number) {
  const d = range / 32767.5;
  return V((a[o] & 65535) - 32767.5, (a[o] >>> 16) - 32767.5, (a[o + 1] & 65535) - 32767.5).multiplyScalar(d);
}
function oct(n: Vector3) {
  const k = 1 / (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z) || 1);
  let x = n.x * k,
    y = n.y * k;
  if (n.z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
  return (Math.round(127.5 * (x + 1)) << 16) | (Math.round(127.5 * (y + 1)) << 24);
}
function weights(w: Float32Array) {
  let joints = 0,
    values = 0,
    total = 0,
    used = 0;
  for (let i = 0; i < 4; i++) {
    let b = 0;
    for (let j = 1; j < w.length; j++) if (w[j] > w[b]) b = j;
    if (w[b] <= 0) break;
    const n = Math.round(w[b] * 255);
    joints |= b << (8 * i);
    values |= n << (8 * i);
    total += n;
    w[b] = 0;
    used++;
  }
  // Any omitted weight belongs to the strongest influence.
  return { j: joints, w: used ? (values + 255 - total) >>> 0 : 255 };
}
type Anchor = { p: Vector3; n: Vector3; j: number; w: number; address?: number };
const rigid = (p: Vector3, n: Vector3, j: number): Anchor => ({ p, n, j, w: 255 });

// Relax the skin and its weights together around the stifle. Weld across UV
// seams for this operation only. The hock, hooves and silhouette stay defined.
function relax(pack: ArmyData, body: Part, points: Vector3[], tri: Uint16Array) {
  const v = pack.vertices,
    base = body.vertexBase * 6,
    groups = new Map<number, number>();
  const welded = points.map((p, i) => {
    const o = base + 6 * i,
      key = v[o] * 65536 + (v[o + 1] & 65535);
    if (!groups.has(key)) groups.set(key, i);
    return groups.get(key)!;
  });
  const neighbours = points.map(() => new Set<number>());
  for (let i = 0; i < tri.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = welded[tri[i + k]],
        b = welded[tri[i + ((k + 1) % 3)]];
      neighbours[a].add(b);
      neighbours[b].add(a);
    }
  const f = points.map((p) => Math.min(1, (p.z - 0.14) * 7, (p.y - 0.51) * 9, (1.54 - p.y) * 7));
  const w = new Float32Array(40),
    avg = V(),
    scale = 32767.5 / pack.range;
  for (let pass = 0; pass < 3; pass++) {
    const src = points.map((p) => p.clone()),
      raw = v.slice(base, base + 6 * body.vertexCount);
    for (let i = 0; i < points.length; i++) {
      const ns = neighbours[welded[i]];
      if (f[i] <= 0 || !ns.size) continue;
      w.fill(0);
      avg.setScalar(0);
      const add = (b: number, t: number) => {
        avg.addScaledVector(src[b], t);
        const j = raw[b * 6 + 3],
          s = raw[b * 6 + 4];
        for (let k = 0; k < 32; k += 8) w[(j >>> k) & 255] += (((s >>> k) & 255) * t) / 255;
      };
      const blend = 0.48 * f[i];
      add(welded[i], 1 - blend);
      for (const j of ns) add(j, blend / ns.size);
      const at = base + 6 * i,
        skin = weights(w);
      points[i].copy(avg);
      const enc = (a: number) => Math.round(a * scale + 32767.5);
      v[at] = enc(avg.x) | (enc(avg.y) << 16);
      v[at + 1] = (v[at + 1] & 0xffff0000) | enc(avg.z);
      v[at + 3] = skin.j;
      v[at + 4] = skin.w;
    }
  }
  const normals = points.map(() => V()),
    e = V(),
    a = V();
  for (let i = 0; i < tri.length; i += 3) {
    const u = points[tri[i]];
    e.subVectors(points[tri[i + 1]], u).cross(a.subVectors(points[tri[i + 2]], u));
    for (let k = 0; k < 3; k++) normals[welded[tri[i + k]]].add(e);
  }
  for (let i = 0; i < points.length; i++)
    if (f[i] > 0) {
      const n = normals[welded[i]],
        at = base + i * 6 + 1;
      if (n.lengthSq() > 1e-10) v[at] = (v[at] & 65535) | oct(n);
    }
}

/** Fit the leather to the actual packed triangles. Transfer barycentric
 * skin weights so every pose, including falls, deforms both surfaces together.
 * Reuse the artist's saddle, blanket and brass trim and the existing part slot. */
export function fitHorse(pack: ArmyData) {
  const tack = pack.part.get('horse_tack'),
    body = pack.part.get('horse_body');
  if (!tack || !body) return;
  const words = pack.vertices,
    indices = new Uint16Array(pack.indices.buffer, pack.indices.byteOffset, pack.indices.length * 2);
  const pts = Array.from({ length: body.vertexCount }, (_, i) => unpack(words, (body.vertexBase + i) * 6, pack.range));
  const [begin, length] = body.lods[0],
    tri = indices.subarray(begin, begin + length);
  relax(pack, body, pts, tri);
  const geometry = new BufferGeometry().setFromPoints(pts);
  geometry.setIndex(new BufferAttribute(tri, 1));
  const bvh = new MeshBVH(geometry, { indirect: true });
  const ray = new Ray(),
    abc = V(),
    skin = new Float32Array(40);
  const corrections: number[] = [],
    cacheEnd = (tack.vertexBase + tack.vertexCount) * 6;
  function project(o: Vector3, d: Vector3, lift = 0.006): Anchor {
    ray.set(o, d.normalize());
    const hit = bvh.raycastFirst(ray, DoubleSide);
    if (hit?.faceIndex == null) throw Error('Horse strap outside body');
    const face = hit.faceIndex * 3,
      p = hit.point;
    const a = pts[tri[face]],
      b = pts[tri[face + 1]],
      c = pts[tri[face + 2]];
    Triangle.getBarycoord(p, a, b, c, abc);
    const n = Triangle.getNormal(a, b, c, V());
    if (n.dot(d) < 0) n.negate();
    skin.fill(0);
    for (let k = 0; k < 3; k++) {
      const at = (body!.vertexBase + tri[face + k]) * 6;
      for (let h = 0; h < 32; h += 8) skin[(words[at + 3] >>> h) & 255] += (((words[at + 4] >>> h) & 255) * abc.getComponent(k)) / 255;
    }
    const mix = weights(skin);
    // Skinning the interpolated vertex alone loses the covariance between
    // bind position and joint weight. Store those first moments per anchor.
    // Adding R[j] * sum(lambda[i]*weight[i,j]*(point[i]-centre)) restores
    // the original triangle's deformation after each joint rotates.
    const address = cacheEnd - corrections.length - 4;
    for (let slot = 0; slot < 32; slot += 8) {
      const b = (mix.j >>> slot) & 255,
        delta = V();
      for (let k = 0; k < 3; k++) {
        const at = (body!.vertexBase + tri[face + k]) * 6;
        for (let h = 0; h < 32; h += 8)
          if (((words[at + 3] >>> h) & 255) === b) {
            const weight = (((words[at + 4] >>> h) & 255) * abc.getComponent(k)) / 255;
            delta.addScaledVector(pts[tri[face + k]], weight).addScaledVector(p, -weight);
          }
      }
      const encode = (x: number) => Math.min(1023, Math.max(0, 512 + Math.round(x * 4096)));
      corrections.push(encode(delta.x) | (encode(delta.y) << 10) | (encode(delta.z) << 20));
    }
    return { p: p.addScaledVector(n, lift), n, ...mix, address };
  }
  const base = tack.vertexBase * 6,
    mesh: number[] = [],
    levels: number[][] = [[], [], [], []];
  const remap = new Map<number, number>(),
    enc = (x: number) => Math.round((x / pack.range + 1) * 32767.5);
  function saddle(i: number) {
    let id = remap.get(i);
    if (id !== undefined) return id;
    id = mesh.length / 6;
    remap.set(i, id);
    const o = base + i * 6,
      p = unpack(words, o, pack.range);
    const dye = (words[o + 5] >>> 21) & 31;
    // Ease the tall war cantle below the lower edge of a player's pack.
    if (dye !== 1 && p.z > 0.07) p.y -= Math.min(1, (p.z - 0.07) / 0.1) * Math.max(0, p.y - 1.64) * 0.6;
    mesh.push(enc(p.x) | (enc(p.y) << 16), words[o + 1], words[o + 2], words[o + 3], words[o + 4], words[o + 5]);
    return id;
  }
  tack.lods.forEach(([s, count], l) => {
    for (let i = s; i < s + count; i += 3) {
      const o = base + indices[i] * 6,
        dye = (words[o + 5] >>> 21) & 31,
        p = unpack(words, o, pack.range);
      if (dye === 1 || dye === 9 || (dye === 4 && p.y > 1.38 && p.z > -0.31 && Math.abs(p.x) < 0.31))
        levels[l].push(saddle(indices[i]), saddle(indices[i + 1]), saddle(indices[i + 2]));
    }
  });
  function vertex(a: Anchor, p: Vector3, n: Vector3, u: number, v: number, metal = 0) {
    const id = mesh.length / 6;
    mesh.push(
      enc(p.x) | (enc(p.y) << 16),
      enc(p.z) | oct(n),
      a.address ?? DataUtils.toHalfFloat(u) | (DataUtils.toHalfFloat(v) << 16),
      a.j,
      a.w,
      (a.address ? 0x80000000 : 0) | 230 | (128 << 8) | ((metal === 5 ? 3 : metal === 9 ? 13 : 7) << 16) | ((metal || 4) << 21)
    );
    return id;
  }
  function band(chain: Anchor[], width: number, metal = 0, round = false, maxLod = 2) {
    const sides = round ? 4 : 2,
      start = mesh.length / 6;
    let u = 0;
    for (let i = 0; i < chain.length; i++) {
      const a = chain[i],
        b = chain[Math.max(0, i - 1)],
        c = chain[Math.min(chain.length - 1, i + 1)];
      const tangent = V().subVectors(c.p, b.p).normalize();
      const across = V().crossVectors(a.n, tangent).normalize(),
        out = V().crossVectors(tangent, across);
      u += a.p.distanceTo(b.p);
      for (let j = 0; j < sides; j++) {
        const n = round
          ? across
              .clone()
              .multiplyScalar(Math.cos((j * pi) / 2))
              .addScaledVector(out, Math.sin((j * pi) / 2))
          : across.clone().multiplyScalar(2 * j - 1);
        vertex(a, a.p.clone().addScaledVector(n, width * 0.5), round ? n : out, u, j * width, metal);
      }
    }
    for (let l = 0; l <= maxLod; l++) {
      const stride = l === 2 ? 3 : l === 1 && chain.length >= 12 ? 2 : 1;
      for (let i = 0; i < chain.length - 1; i += stride) {
        const a = start + i * sides,
          b = start + Math.min(i + stride, chain.length - 1) * sides;
        for (let j = 0; j < (round ? sides : 1); j++) {
          const k = (j + 1) % sides;
          if (round) levels[l].push(a + j, a + k, b + j, b + j, a + k, b + k);
          else levels[l].push(a + j, b + j, a + k, a + k, b + j, b + k);
        }
      }
    }
  }
  const line = (n: number, fn: (t: number) => Anchor) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  // Girth and breastplate meet on both sides, just behind the shoulder.
  band(
    line(74, (t) => project(V(0, 1.21, -0.2), V(Math.sin(2 * pi * t), Math.cos(2 * pi * t), 0), 0.008)),
    0.066
  );
  band(
    line(66, (t) => {
      const a = (t * 2 - 1) * 1.994;
      return project(V(0, 1.239 - 0.065 * t * (1 - t) * 4, -0.41), V(Math.sin(a) * 0.37, 0, -Math.cos(a) * 0.5), 0.007);
    }),
    0.047
  );
  // Noseband, browband and poll behind both ears.
  band(
    line(36, (t) => project(V(0, 1.5, -1.54), V(Math.sin(2 * pi * t), Math.cos(2 * pi * t) * 0.78, -Math.cos(2 * pi * t) * 0.625))),
    0.027
  );
  band(
    line(22, (t) => project(V(0, 1.797, -1.346), V(-Math.cos(t * pi), 0.08 * Math.sin(t * pi), -Math.sin(t * pi)))),
    0.022
  );
  band(
    line(32, (t) => project(V(0, 1.77, -1.247), V(-Math.cos(t * pi), Math.sin(t * pi), 0))),
    0.028
  );
  band(
    line(30, (t) => project(V(0, 1.585, -1.265), V(-Math.cos(t * pi), -Math.sin(t * pi), 0.12 * Math.sin(t * pi)))),
    0.017
  );
  for (const s of [-1, 1]) {
    const side = V(s, 0, 0);
    const cheek = line(22, (t) => project(V(0, 1.433 + 0.365 * t, -1.575 + 0.229 * t), side));
    band(cheek, 0.024);
    band(
      line(12, (t) => project(V(0, 1.797 - 0.027 * t, -1.346 + 0.099 * t), side)),
      0.023
    );
    band(
      line(14, (t) => project(V(0, 1.77 - 0.185 * t, -1.247 - 0.018 * t), side)),
      0.018
    );
    const bit = cheek[0];
    band(
      line(12, (t) => ({ ...bit, p: bit.p.clone().add(V(0.01 * s, 0.026 * Math.sin(2 * pi * t), 0.026 * Math.cos(2 * pi * t))) })),
      0.008,
      5,
      true,
      1
    );
    // Rein has slack at the bit and clears the crest before reaching the fist.
    band(
      [
        bit,
        rigid(V(0.165 * s, 1.412, -1.33), side, 5),
        rigid(V(0.225 * s, 1.44, -1.09), side, 4),
        rigid(V(0.277 * s, 1.548, -0.82), side, 3),
        { p: V(0.194 * s, 1.75, -0.562), n: side, j: (s < 0 ? 32 : 33) | (3 << 8), w: 157 | (98 << 8) },
        rigid(V(0.079 * s, 1.813, -0.42), side, s < 0 ? 32 : 33),
      ],
      0.015,
      0,
      true,
      1
    );
    // Stirrup leathers and irons are carried by the saddle. The opening spans
    // the ball of the boot, with an iron tread across the bottom.
    const leather = (x: number, y: number, z: number) => rigid(V(x * s, y, z), side, 30);
    band(
      [leather(0.23, 1.566, -0.128), leather(0.356, 1.472, -0.175), leather(0.407, 1.379, -0.22), leather(0.446, 1.272, -0.267)],
      0.032
    );
    const iron = (x: number, y: number) => rigid(V(x * s, y, -0.267), V(0, 0, -1), 30);
    band(
      [
        iron(0.446, 1.278),
        iron(0.387, 1.242),
        iron(0.372, 1.182),
        iron(0.372, 1.135),
        iron(0.52, 1.135),
        iron(0.52, 1.182),
        iron(0.505, 1.242),
        iron(0.446, 1.278),
      ],
      0.014,
      5,
      true,
      1
    );
    band([iron(0.371, 1.135), iron(0.521, 1.135)], 0.043, 5, false, 1);
  }
  if (mesh.length + corrections.length > tack.vertexCount * 6 || levels.some((a, l) => a.length > tack.lods[l][1]))
    throw Error('Tack exceeds packed part ' + [mesh.length / 6, ...levels.map((l) => l.length)]);
  // Two spare horse joints carry the hand ends of the reins. In a cavalry
  // draw they inherit the saddle exactly. A player can separate the grips.
  const sk = pack.skeletons[1];
  if (sk) sk.parents[32] = sk.parents[33] = 30;
  words.set(mesh, base);
  for (let i = 0; i < corrections.length; i += 4) for (let k = 0; k < 4; k++) words[cacheEnd - i - 4 + k] = corrections[i + k];
  levels.forEach((a, l) => {
    indices.set(a, tack.lods[l][0]);
    tack.lods[l][1] = a.length;
  });
}
