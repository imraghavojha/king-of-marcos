import { DataUtils } from 'three/webgpu';
import type { ArmyData } from './data.ts';

// What the packed heads and hands need before anybody sees them from a metre away. Done once, on the arrays as they were loaded.
// Worked out on the meshes themselves, without a graphics chip: refs/shots/army/crush/lids.

/**
 * Per head: how many millimetres the eyeball goes back into its socket, and where on the way of the lids they rest and are shut. At rest
 * the upper one covers a quarter of the iris and the lower one touches it.
 */
const EYES: [back: number, rest: number, shut: number][] = [
  [1.5, -0.69, 0.4], [2, -0.72, 0.4], [2, -0.72, 0.4], [2.5, -1.2, 0.3], [2.5, -1.2, 0.3], [3.2, -0.75, 0.35], [1.5, -0.66, 0.4],
  [2, -0.74, 0.4], [2, -0.8, 0.3], [2.5, -0.9, 0.3], [2.5, -1.2, 0.25], [1.5, -0.61, 0.5], [1.5, -0.69, 0.5], [5, -0.53, 0.5],
  [5, -0.53, 0.6], [5.5, -0.69, 0.35], [3, -1.2, 0.25], [2.5, -0.77, 0.35], [2, -0.72, 0.35], [3, -1.1, 0.15], [2, -1.2, 0.15],
  [5.5, -0.85, 0.35], [2.5, -1.2, 0.3], [5, -0.61, 0.45], [2.5, -1.2, 0.2], [2, -0.8, 0.35],
];
/** The ball gets this much smaller, and a lid lies this much above it, or its flat triangles would cut into the ball. */
const SMALLER = 0.0012,
  LIFT = 0.001;
/** So far from the middle of an eye a point of the skin can belong to its lids. */
export const LID_REACH = 0.024;
const SKIN = 0,
  EYE = 16,
  HAIR = 9;
const settled = new WeakSet<ArmyData>();

const material = (v: Uint32Array, o: number) => (v[o + 5] >>> 16) & 31;
export function place(v: Uint32Array, o: number, range: number, p: readonly number[]) {
  const q = (n: number) => Math.max(0, Math.min(65535, Math.round((p[n] / range / 2 + 0.5) * 65535)));
  v[o] = (q(0) | (q(1) << 16)) >>> 0;
  v[o + 1] = ((v[o + 1] & 0xffff0000) | q(2)) >>> 0;
}
export const point = (v: Uint32Array, o: number, range: number) => [v[o] & 0xffff, v[o] >>> 16, v[o + 1] & 0xffff].map((q) => ((q / 65535) * 2 - 1) * range);
/** Expressions are ten bits an axis over 4 cm each way. */
const STEP = 0.04 / 511.5;
const morph = (w: number) => [0, 10, 20].map((s) => (((w >>> s) & 1023) - 511.5) * STEP);
const pack = (d: number[]) => d.reduce((w, x, i) => w | (Math.max(0, Math.min(1023, Math.round(x / STEP + 511.5))) << (i * 10)), 0) >>> 0;

/** Skin without anything on it. */
const PLAIN: [number, number] = [896 / 1024, 1270 / 1408];

/** Hands and feet from the body's own layout into the right column of the skin atlas, as `skin_uv` in tools/characters/army/kit_heads.py. */
export function onSkin(u: number, w: number): [number, number] {
  const x = u * 2048,
    y = 2048 - w * 2048;
  if (x >= 778 && x < 1562 && y >= 1628) return [(768 + ((y - 1628) * 256) / 420) / 1024, ((x - 778) * 478) / 784 / 1408];
  if (x < 742 && y >= 1756) return [(768 + ((y - 1756) * 256) / 284) / 1024, (490 + ((x - 40) * 633) / 702) / 1408];
  return PLAIN;
}

export const normal = (v: Uint32Array, o: number) => {
  const x = ((v[o + 1] >>> 16) & 255) / 127.5 - 1,
    y = (v[o + 1] >>> 24) / 127.5 - 1,
    z = 1 - Math.abs(x) - Math.abs(y);
  return z >= 0 ? [x, y, z] : [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1), z];
};

/**
 * Eyeballs stood so far forward that they came through the lids: every man stared, and nobody could close his eyes. They go back, the
 * lids get a new place to rest and lie on the ball, and the vertex stage keeps them on it while they move (`eyes`). Bare hands and feet
 * wore pieces of a scalp, because their coordinates were never carried over into the atlas.
 */
export function settleFlesh(data: ArmyData) {
  if (settled.has(data)) return;
  settled.add(data);
  const { vertices: v, morphs: m, range } = data,
    eyes: number[][] = (data.eyes = []);
  for (const part of data.parts) {
    const from = part.vertexBase * 6,
      to = from + part.vertexCount * 6,
      half = (o: number) => DataUtils.fromHalfFloat(v[o + 2] & 0xffff),
      other = (o: number) => DataUtils.fromHalfFloat(v[o + 2] >>> 16);
    if (/^(hands_bare|feet_barefoot)$/.test(part.name)) {
      const bare: number[] = [],
        drawn: number[] = [];
      for (let o = from; o < to; o += 6) {
        if (material(v, o) !== SKIN) continue;
        const [a, b] = onSkin(half(o), other(o));
        (a === PLAIN[0] && b === PLAIN[1] ? bare : drawn).push(o);
        v[o + 2] = (DataUtils.toHalfFloat(a) | (DataUtils.toHalfFloat(b) << 16)) >>> 0;
      }
      // The arm above the wrist has no picture of its own. Its plain patch lies at the other end of the atlas, so the triangles between
      // the two ran through everything in it: a line round the wrist. It goes on with the colour of the nearest point of the hand.
      const places = drawn.map((o) => point(v, o, range));
      for (const o of bare) {
        const p = point(v, o, range);
        let best = Infinity,
          at = -1;
        places.forEach((q, i) => {
          const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
          if (d < best) [best, at] = [d, drawn[i]];
        });
        if (at >= 0) v[o + 2] = v[at + 2];
      }
      continue;
    }
    const name = /^head_(\d+)$/.exec(part.name);
    if (!name || part.morphBase < 0) continue;
    const head = Number(name[1]),
      [back, rest, shut] = EYES[head] ?? [2, -0.7, 0.35];
    // Where the balls are: an eye's coordinates are the way it looks from its middle. The two mirror each other.
    const least = [9, 9, 9],
      most = [-9, -9, -9];
    for (let o = from; o < to; o += 6) {
      if (material(v, o) !== EYE) continue;
      const p = point(v, o, range);
      p[0] = Math.abs(p[0]);
      p.forEach((x, n) => {
        least[n] = Math.min(least[n], x);
        most[n] = Math.max(most[n], x);
      });
    }
    if (least[0] > most[0]) continue;
    const old = (most[1] - least[1]) / 2 / 0.994,
      radius = old - SMALLER,
      middle = [(least[0] + most[0]) / 2, (least[1] + most[1]) / 2, least[2] + old * 1.045 + back * 0.001],
      over = radius + LIFT;
    eyes[head] = [...middle, over];
    for (let o = from, at = part.morphBase * 6; o < to; o += 6, at += 6) {
      const kind = material(v, o);
      if (kind === EYE) {
        const x = half(o),
          y = other(o),
          z = Math.sqrt(Math.max(0, 1 - x * x - y * y)),
          side = point(v, o, range)[0] < 0 ? -1 : 1,
          // The packed cornea stands out a little.
          r = radius * (z > 0.97 ? 1.045 : 1 + 0.045 * Math.max(0, (z - 0.86) / 0.11));
        place(v, o, range, [middle[0] * side + x * r, middle[1] + y * r, middle[2] - z * r]);
        continue;
      }
      if (kind !== SKIN) continue;
      const p = point(v, o, range),
        lid = morph(m[at]);
      if (Math.abs(lid[0]) + Math.abs(lid[1]) + Math.abs(lid[2]) >= 0.0004) {
        p.forEach((_, n) => (p[n] += lid[n] * rest));
        m[at] = pack(lid.map((x) => x * (shut - rest)));
      }
      const c = [middle[0] * (p[0] < 0 ? -1 : 1), middle[1], middle[2]],
        q = p.map((x, n) => x - c[n]),
        far = Math.hypot(q[0], q[1], q[2]),
        n = normal(v, o);
      // The outside of the lids lies on the ball. Their lining, which looks at the ball, stays behind them.
      if (far < over && q[2] < 0.004 && q[0] * n[0] + q[1] * n[1] + q[2] * n[2] > 0) q.forEach((x, k) => (p[k] = c[k] + (x / far) * over));
      place(v, o, range, p);
    }
  }
}

/**
 * Brows and lashes are cards on the head, and the opaque pass cannot see through a card: where no hair is, it was a pale strip across
 * the brow and a pale hook under the eye. Here they shrink to a point inside the skull, and the material paints both on the skin.
 */
export function paintedBrows(data: ArmyData) {
  const { vertices: v, morphs: m, range } = data,
    still = pack([0, 0, 0]);
  for (const part of data.parts) {
    if (!part.name.startsWith('head_') || part.morphBase < 0) continue;
    for (let i = 0; i < part.vertexCount; i++) {
      const o = (part.vertexBase + i) * 6;
      if (material(v, o) !== HAIR) continue;
      place(v, o, range, [0, 1.66, -0.02]);
      m.fill(still, (part.morphBase + i) * 6, (part.morphBase + i) * 6 + 6);
    }
  }
}
