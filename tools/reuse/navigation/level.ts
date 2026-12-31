// Experiment D (docs/audit/reuse-navigation.md): a real level, and what is solid in it as triangles, for libraries that want a mesh.
import { performance } from 'node:perf_hooks';
import { Session } from '../../../src/lab/session.ts';
import { levelFor } from '../../lab/level.ts';
import { panelShapes } from '../../../src/physics/shapes.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { World } from '../../../src/sim/world.ts';

export async function open(mission: string, act?: string, seed = 3): Promise<Game> {
  const level = (await levelFor(mission as never))();
  return new Session({ mission, seed, act, players: [{ id: 0, name: '', character: 'raghav' }] } as never, level).game;
}
export const ms = (f: () => void) => { const t = performance.now(); f(); return performance.now() - t; };

export class Mesh {
  positions: number[] = [];
  indices: number[] = [];
  /** Corners of a prism: top and bottom of each point of a convex outline, in turn. Wound so that the top looks up. */
  prism(p: ArrayLike<number>, n: number) {
    const b = this.positions.length / 3, { indices: t } = this;
    for (let i = 0; i < n * 6; i++) this.positions.push(p[i]);
    let a = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) a += p[j * 6 + 2] * p[i * 6] - p[j * 6] * p[i * 6 + 2];
    const up = a > 0, tri = (x: number, y: number, z: number) => up ? t.push(b + x, b + y, b + z) : t.push(b + x, b + z, b + y);
    for (let i = 1; i + 1 < n; i++) { tri(0, i * 2, i * 2 + 2); tri(1, i * 2 + 3, i * 2 + 1); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(i * 2, i * 2 + 1, j * 2 + 1); tri(i * 2, j * 2 + 1, j * 2); }
  }
  box(h: { x: number; y: number; z: number }, at: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number }) {
    const c: number[] = [], put = (x: number, y: number, z: number) => {
      const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
      c.push(at.x + x + q.w * tx + q.y * tz - q.z * ty, at.y + y + q.w * ty + q.z * tx - q.x * tz, at.z + z + q.w * tz + q.x * ty - q.y * tx);
    };
    const b = this.positions.length / 3;
    for (const x of [-h.x, h.x]) for (const y of [-h.y, h.y]) for (const z of [-h.z, h.z]) put(x, y, z);
    this.positions.push(...c);
    for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) this.indices.push(b + f[0], b + f[1], b + f[2], b + f[0], b + f[2], b + f[3]);
  }
}
type Any = any;
/** One panel, the same solids that Rapier gets. */
export function panel(w: World, m: Mesh, i: number) {
  const { panel: p, rail } = w.boxes[i];
  for (const d of panelShapes(p, rail) as Any[]) {
    const s = d.shape, v = s.vertices as Float32Array | undefined;
    if (!v) { m.box(s.halfExtents, d.translation, d.rotation); continue; }
    if (rail && p.pitch) {
      // Eight corners in the order u, v, h: made a ring of four with top and bottom.
      const o: number[] = [];
      for (const k of [0, 2, 6, 4]) o.push(v[k * 3 + 3], v[k * 3 + 4], v[k * 3 + 5], v[k * 3], v[k * 3 + 1], v[k * 3 + 2]);
      m.prism(o, 4);
    } else hull(m, v);
  }
}
/** The outline of a panel cut to a shape: pairs of points, one on each side of it. A wall lies on its side, so the faces are taken as they come, both ways round. */
function hull(m: Mesh, v: Float32Array) {
  const b = m.positions.length / 3, n = v.length / 6, t = m.indices, mid = [0, 0, 0];
  for (let i = 0; i < v.length; i++) { m.positions.push(v[i]); mid[i % 3] += (v[i] * 3) / v.length; }
  const face = (x: number, y: number, z: number) => {
    const P = (k: number) => [v[k * 3], v[k * 3 + 1], v[k * 3 + 2]], [a, c, d] = [P(x), P(y), P(z)], e = c.map((q, k) => q - a[k]), f = d.map((q, k) => q - a[k]),
      N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (N[0] * (a[0] - mid[0]) + N[1] * (a[1] - mid[1]) + N[2] * (a[2] - mid[2]) >= 0) t.push(b + x, b + y, b + z); else t.push(b + x, b + z, b + y);
  };
  for (let i = 1; i + 1 < n; i++) { face(0, i * 2, i * 2 + 2); face(1, i * 2 + 3, i * 2 + 1); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(i * 2, i * 2 + 1, j * 2 + 1); face(i * 2, j * 2 + 1, j * 2); }
}
/** Everything solid in a rectangle. `cars`: parked ones too (else they are obstacles that come and go). */
export function solids(w: World, x0: number, z0: number, x1: number, z1: number, cars = true) {
  const m = new Mesh(), g = w.ground;
  if (g) {
    const s = 1, X0 = Math.floor(x0), Z0 = Math.floor(z0), nx = Math.ceil(x1) - X0 + 1, nz = Math.ceil(z1) - Z0 + 1, b = m.positions.length / 3;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) m.positions.push(X0 + i * s, g.terrainHeight(X0 + i * s, Z0 + j * s), Z0 + j * s);
    for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) { const a = b + j * nx + i; m.indices.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
    const seen = new Set<number>(), a = g.solids;
    for (let x = x0; x <= x1 + 16; x += 16) for (let z = z0; z <= z1 + 16; z += 16) for (const p of g.nearby(Math.min(x, x1), Math.min(z, z1))) {
      if (seen.has(p)) continue;
      seen.add(p);
      const d = Math.max(0.01, a[p + 12]), o: number[] = [];
      for (let k = 0; k < 12; k += 3) o.push(a[p + k], a[p + k + 1], a[p + k + 2], a[p + k], a[p + k + 1] - d, a[p + k + 2]);
      m.prism(o, 4);
    }
  }
  const { bounds } = w, STRIDE = bounds.length / Math.max(1, w.boxes.length);
  for (let i = 0; i < w.boxes.length; i++) {
    const o = i * STRIDE, r = Math.sqrt(bounds[o + 2]);
    if (bounds[o] + r < x0 || bounds[o] - r > x1 || bounds[o + 1] + r < z0 || bounds[o + 1] - r > z1 || !w.active(i)) continue;
    panel(w, m, i);
  }
  const t = w.trees;
  if (t) for (const i of t.near(x0, z0, x1, z1)) {
    const o = i * 6, d = t.data, r = d[o + 3];
    if (r <= 0 || !t.solid(i)) continue;
    const ring: number[] = [];
    for (let k = 0; k < 8; k++) { const x = d[o] + Math.cos((k * Math.PI) / 4) * r, z = d[o + 2] - Math.sin((k * Math.PI) / 4) * r; ring.push(x, d[o + 1] + d[o + 4] * 0.6, z, x, d[o + 1] - 0.5, z); }
    m.prism(ring, 8);
  }
  if (cars && w.lot) for (const c of w.lot.bodies.values()) {
    const { x, y, z, yaw } = c.state;
    if (x < x0 - 4 || x > x1 + 4 || z < z0 - 4 || z > z1 + 4) continue;
    for (const h of c.hulls) {
      const f = (h.front + h.back) / 2;
      m.box({ x: h.width, y: (h.top - h.bottom) / 2, z: Math.abs(h.back - h.front) / 2 }, { x: x + Math.sin(yaw) * f, y: y + (h.top + h.bottom) / 2, z: z + Math.cos(yaw) * f }, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
    }
  }
  return m;
}
/** The squares of `size` metres that hold ground of our map. The regions of the acts are the same question for everybody. */
export function tiles(g: Game, size: number) {
  const l = g.land, set = new Set<string>();
  for (let i = 0; i < l.count; i++) set.add(Math.floor(l.x[i] / size) + ',' + Math.floor(l.z[i] / size));
  return [...set].map((k) => k.split(',').map(Number) as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
