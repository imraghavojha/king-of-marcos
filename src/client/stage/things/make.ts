import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';

// The bench on which the things of the missions are made. It knows a few shapes with rounded edges and what a thing is
// made of: wood has grain along its length, cloth has threads, and paint wears off where edges and hands are, down to
// what is under it. Everything comes from numbers, so a thing is the same on every machine and in every run.
// Local metres. What stands has its foot at the origin. The front looks towards -z.

/** [roughness, metal, coarse mottling, fine mottling, stretched along the grain, threads, bumps] */
const STUFFS = {
  wood: [0.72, 0, 0.8, 0.5, 6, 0, 0.1],
  cloth: [0.95, 0, 0.42, 0.25, 1, 1, 0.12],
  /** Size paint on canvas or board, put on with a broad brush. */
  scenic: [0.92, 0, 0.62, 0.32, 3, 0.45, 0.07],
  lacquer: [0.42, 0, 0.2, 0.16, 1, 0, 0.02],
  plastic: [0.52, 0, 0.13, 0.14, 1, 0, 0.02],
  metal: [0.36, 0.9, 0.34, 0.28, 7, 0, 0.03],
  /** Bundles of nylon: light and dark along their length. */
  bristle: [0.5, 0, 0.75, 0.7, 9, 0, 0.14],
  rubber: [0.86, 0, 0.2, 0.3, 1, 0, 0.06],
  paper: [0.93, 0, 0.16, 0.12, 1, 0, 0.05],
  leather: [0.58, 0, 0.4, 0.3, 1, 0, 0.12],
  earth: [0.97, 0, 0.9, 0.75, 1, 0, 0.4],
  snow: [0.8, 0, 0.13, 0.1, 1, 0, 0.22],
  glass: [0.07, 0, 0.08, 0.05, 1, 0, 0],
} as const;
export type Stuff = keyof typeof STUFFS;
type Point = (x: number, y: number, z: number) => number;
export interface Look {
  of: Stuff;
  /** One colour, or one for every place, in the coordinates of the shape before it is turned. */
  c: number | Point;
  /** What shows where it is worn. */
  under: number;
  underMetal: number;
  /** 0 to 1. `wear` everywhere, `edge` only along the rounded edges. */
  wear: number | Point;
  edge: number;
  rough?: number;
  /** Times the colour, as in the older kits: 145 for a screen, 400 for a small flame. */
  glow?: number;
}
export const look = (of: Stuff, c: number | Point, more: Partial<Look> = {}): Look => {
  const base = new T.Color(typeof c === 'number' ? c : 0x808080), pale = base.clone().lerp(new T.Color(0xd8cfc0), of === 'metal' ? 0.45 : 0.3).getHex();
  return { of, c, under: pale, underMetal: of === 'metal' ? 1 : 0, wear: 0, edge: of === 'snow' || of === 'earth' || of === 'glass' ? 0 : 0.6, ...more };
};
/** A steady wobble from -1 to 1, so that nothing made by hand is straight. */
export const w = (i: number, k = 1): number => Math.sin(i * 12.9898 * k + 4.1) * 0.5 + Math.sin(i * 4.1 * k + 1.3) * 0.5;
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (x: number): number => Math.min(1, Math.max(0, x));
/** Between two colours. */
export const blend = (a: number, b: number, t: number): number => new T.Color(a).lerp(new T.Color(b), clamp(t)).getHex();
/** 1 at `at`, 0 from `reach` metres on: where a hand goes. */
export const near = (at: Vec3, reach: number, much = 1): Point => (x, y, z) => much * clamp(1 - Math.hypot(x - at[0], y - at[1], z - at[2]) / reach);
export const sides = [-1, 1] as const;
export type P2 = readonly [number, number];

const v = new T.Vector3(), color = new T.Color(), up = new T.Vector3(0, 1, 0);
const smoothed = (at: number[], index: number[], same?: (i: number) => number): number[] => {
  const n = new Array<number>(at.length).fill(0), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), of = same ?? ((i: number) => i);
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = [index[i], index[i + 1], index[i + 2]];
    a.fromArray(at, p * 3); b.fromArray(at, q * 3).sub(a); c.fromArray(at, r * 3).sub(a); b.cross(c);
    for (const k of [p, q, r]) { const m = of(k) * 3; n[m] += b.x; n[m + 1] += b.y; n[m + 2] += b.z; }
  }
  for (let i = 0; i < at.length / 3; i++) { const m = of(i) * 3; a.set(n[m], n[m + 1], n[m + 2]); if (a.lengthSq() < 1e-20) a.set(0, 1, 0); a.normalize(); if (m === i * 3) a.toArray(n, m); }
  for (let i = 0; i < at.length / 3; i++) { const m = of(i); if (m !== i) for (let k = 0; k < 3; k++) n[i * 3 + k] = n[m * 3 + k]; }
  return n;
};

export interface Buffers { position: number[]; normal: number[]; color: number[]; under: number[]; finish: number[]; grain: number[]; feel: number[]; index: number[] }
export class Make {
  readonly out: Buffers = { position: [], normal: [], color: [], under: [], finish: [], grain: [], feel: [], index: [] };
  /** First vertex of every shape, so that a test can see whether one of them hangs in the air. */
  readonly starts: number[] = [];
  /** Only for the cloth of tents, four numbers for each vertex: how far it moves in the wind (metres), how much lamplight comes through, whose shadow is on it, and 1 + how wet it is. See tent.ts. */
  readonly air: number[] = [];
  private m = new T.Matrix4();
  private count = 0;
  get triangles(): number { return this.out.index.length / 3; }

  /** Everything drawn in `then` is moved and turned as one. */
  at(at: Vec3, turn: Vec3, then: () => void, size: number | Vec3 = 1): void {
    const before = this.m.clone(), s = typeof size === 'number' ? [size, size, size] : size;
    this.m.multiply(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(...s as Vec3)));
    then();
    this.m = before;
  }

  /** `uv` in metres with u along the grain. `edge` 0 to 1 for every vertex. */
  private add(l: Look, position: number[], normal: number[], uv: number[], index: number[], edge?: (i: number) => number): void {
    const o = this.out, start = o.position.length / 3, normals = new T.Matrix3().getNormalMatrix(this.m), [rough, metal, coarse, fine, long, threads, bump] = STUFFS[l.of], n = this.count++;
    const under = new T.Color(l.under), flip = this.m.determinant() < 0;
    this.starts.push(start);
    for (let i = 0; i < position.length / 3; i++) {
      const [x, y, z] = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
      v.set(x, y, z).applyMatrix4(this.m); o.position.push(v.x, v.y, v.z);
      v.set(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]).applyMatrix3(normals).normalize(); o.normal.push(v.x, v.y, v.z);
      color.set(typeof l.c === 'number' ? l.c : l.c(x, y, z)); o.color.push(color.r, color.g, color.b); o.under.push(under.r, under.g, under.b);
      o.finish.push(l.rough ?? rough, metal, l.glow ?? 0, l.underMetal);
      // No two boards from the same tree.
      o.grain.push(uv[i * 2] / long + n * 0.37, uv[i * 2 + 1] + n * 0.71, threads, bump);
      o.feel.push(coarse, fine, clamp(Math.max(typeof l.wear === 'number' ? l.wear : l.wear(x, y, z), l.edge * (edge?.(i) ?? 0))));
    }
    for (let i = 0; i < index.length; i += 3) o.index.push(start + index[i], start + index[i + (flip ? 2 : 1)], start + index[i + (flip ? 1 : 2)]);
  }

  /** A block with rounded edges: 44 triangles, or 12 when `round` is 0. */
  box(l: Look, at: Vec3, size: Vec3, turn: Vec3 = [0, 0, 0], round = 0.004): void {
    const h = size.map((s) => s / 2), b = Math.min(round, ...h.map((x) => x * 0.8)), long = size.indexOf(Math.max(...size));
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], worn: number[] = [];
    const vertex = (p: number[], n: number[], e: number) => { const f = n.findIndex((c) => Math.abs(c) === 1), rest = [0, 1, 2].filter((k) => k !== f), along = rest.includes(long) ? long : rest[0], cross = rest.find((k) => k !== along)!; pos.push(...p); nor.push(...n); uv.push(p[along], p[cross] + f * 0.3); worn.push(e); return worn.length - 1; };
    // The corner of a face: axis `f` on side `s`, the others inside by the width of the edge.
    const corner = (f: number, s: number, t: number[], e: number) => { const p = t.map((k, i) => (i === f ? s * h[i] : k * (h[i] - b))), n = [0, 0, 0]; n[f] = s; return vertex(p, n, e); };
    const facing = (a: number, c: number, d: number, out: number[]) => {
      const g = (i: number) => new T.Vector3().fromArray(pos, i * 3), n = g(c).sub(g(a)).cross(g(d).sub(g(a)));
      idx.push(...(n.dot(new T.Vector3(...out as Vec3)) >= 0 ? [a, c, d] : [a, d, c]));
    };
    for (let f = 0; f < 3; f++) for (const s of sides) {
      const [j, k] = [(f + 1) % 3, (f + 2) % 3], q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([p, r]) => { const t = [0, 0, 0]; t[f] = s; t[j] = p; t[k] = r; return corner(f, s, t, 0); }), out = [0, 0, 0]; out[f] = s;
      facing(q[0], q[1], q[2], out); facing(q[0], q[2], q[3], out);
    }
    if (b > 0) {
      for (let k = 0; k < 3; k++) for (const s of sides) for (const r of sides) {
        const [f, g] = [(k + 1) % 3, (k + 2) % 3], t = (e: number) => { const x = [0, 0, 0]; x[f] = s; x[g] = r; x[k] = e; return x; }, out = t(0);
        const q = [corner(f, s, t(-1), 1), corner(f, s, t(1), 1), corner(g, r, t(1), 1), corner(g, r, t(-1), 1)];
        facing(q[0], q[1], q[2], out); facing(q[0], q[2], q[3], out);
      }
      for (const x of sides) for (const y of sides) for (const z of sides) facing(corner(0, x, [x, y, z], 1), corner(1, y, [x, y, z], 1), corner(2, z, [x, y, z], 1), [x, y, z]);
    }
    this.at(at, turn, () => this.add(l, pos, nor, uv, idx, (i) => worn[i]));
  }

  /** Any surface over a grid. `closed` joins the last column to the first, or the last row. `f` runs from 0 to 1 both ways; its outside is du × dv. */
  sheet(l: Look, nu: number, nv: number, f: (u: number, v: number) => Vec3, closed: 'u' | 'v' | '' = '', edge?: (u: number, v: number) => number): void {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], row = nu + 1;
    const a = new T.Vector3(), b = new T.Vector3();
    for (let j = 0; j <= nv; j++) { let s = 0; for (let i = 0; i <= nu; i++) { const p = f(closed === 'u' && i === nu ? 0 : i / nu, closed === 'v' && j === nv ? 0 : j / nv); pos.push(...p); b.set(...p); if (i) s += a.distanceTo(b); a.copy(b); uv.push(s, 0); } }
    for (let i = 0; i <= nu; i++) { let s = 0; for (let j = 0; j <= nv; j++) { b.fromArray(pos, (j * row + i) * 3); if (j) s += a.distanceTo(b); a.copy(b); uv[(j * row + i) * 2 + 1] = s; } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const p = j * row + i, q = p + 1, r = p + row + 1, s = p + row, same = (x: number, y: number) => Math.hypot(pos[x * 3] - pos[y * 3], pos[x * 3 + 1] - pos[y * 3 + 1], pos[x * 3 + 2] - pos[y * 3 + 2]) < 1e-7;
      if (!same(p, q)) idx.push(p, q, r); if (!same(r, s)) idx.push(p, r, s);
    }
    const first = (i: number) => {
      let j = Math.floor(i / row), k = i % row; if (closed === 'u' && k === nu) k = 0; if (closed === 'v' && j === nv) j = 0;
      // All points of a pole are one.
      if (closed !== 'v' && (j === 0 || j === nv)) { const p = j * row * 3; if (Math.hypot(pos[i * 3] - pos[p], pos[i * 3 + 1] - pos[p + 1], pos[i * 3 + 2] - pos[p + 2]) < 1e-7) k = 0; }
      return j * row + k;
    };
    this.add(l, pos, smoothed(pos, idx, first), uv, idx, edge && ((i) => edge((i % row) / nu, Math.floor(i / row) / nv)));
  }

  /** Turned on a lathe round y. The profile goes upwards on the outside, [radius, height]; a sharp bend stays sharp. */
  turn(l: Look, at: Vec3, profile: readonly P2[], n = 14, turn: Vec3 = [0, 0, 0]): void {
    const runs: P2[][] = [[profile[0]]];
    for (let i = 1; i < profile.length; i++) {
      runs.at(-1)!.push(profile[i]);
      if (i === profile.length - 1) break;
      const a = [profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]], b = [profile[i + 1][0] - profile[i][0], profile[i + 1][1] - profile[i][1]];
      if ((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1])) < 0.66) runs.push([profile[i]]);
    }
    this.at(at, turn, () => { for (const r of runs) this.sheet(l, n, r.length - 1, (u, t) => { const [d, y] = r[Math.round(t * (r.length - 1))], a = -u * Math.PI * 2; return [d * Math.cos(a), y, d * Math.sin(a)]; }, 'u', (_, t) => (r.length < 3 && Math.abs(r[0][1] - r[1][1]) + Math.abs(r[0][0] - r[1][0]) < 0.012 ? 1 : t === 0 || t === 1 ? 0.45 : 0)); });
  }

  /** A round bar from a to b. `d` at a, `e` at b. Its ends are rounded off a little. */
  rod(l: Look, a: Vec3, b: Vec3, d: number, e = d, n = 8): void {
    const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from), len = way.length(), q = new T.Quaternion().setFromUnitVectors(up, way.normalize()), t = new T.Euler().setFromQuaternion(q), c = Math.min(d, e) * 0.14;
    // The grain runs along it, so u and v change places.
    this.at(a, [t.x, t.y, t.z], () => {
      // On a thin one nobody sees the rounding.
      const thin = Math.max(d, e) < 0.022, ys = thin ? [0, len] : [0, c, len - c, len], rs = thin ? [d / 2, e / 2] : [d / 2 - c, d / 2, e / 2, e / 2 - c], k1 = ys.length - 1;
      this.sheet(l, k1, n, (u, k) => { const s = ys[Math.round(u * k1)], r = rs[Math.round(u * k1)], g = k * Math.PI * 2; return [r * Math.cos(g), s, r * Math.sin(g)]; }, 'v', (u) => (u === 0 || u === 1 ? 1 : 0));
      for (const top of [0, 1]) this.disc(l, [0, top * len, 0], top ? rs[k1] : rs[0], n, top ? [0, 0, 0] : [Math.PI, 0, 0]);
    });
  }
  /** A flat round, facing up. */
  disc(l: Look, at: Vec3, r: number, n = 10, turn: Vec3 = [0, 0, 0]): void {
    const pos = [0, 0, 0], nor = [0, 1, 0], uv = [0, 0], idx: number[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pos.push(r * Math.cos(a), 0, r * Math.sin(a)); nor.push(0, 1, 0); uv.push(r * Math.cos(a), r * Math.sin(a)); idx.push(0, 1 + ((i + 1) % n), 1 + i); }
    this.at(at, turn, () => this.add(l, pos, nor, uv, idx));
  }

  /** Rope, wire, pipe. `d` may change along the way. */
  tube(l: Look, points: readonly Vec3[], d: number | ((t: number) => number), n = 6, steps = (points.length - 1) * 3, closed = false): void {
    const c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), closed), frames = c.computeFrenetFrames(steps, closed), p = new T.Vector3();
    this.sheet(l, steps, n, (u, t) => {
      const i = Math.round(u * steps), a = -t * Math.PI * 2, r = (typeof d === 'number' ? d : d(u)) / 2; c.getPointAt(closed && i === steps ? 0 : u, p);
      p.addScaledVector(frames.normals[closed ? i % steps : i], r * Math.cos(a)).addScaledVector(frames.binormals[closed ? i % steps : i], r * Math.sin(a)); return [p.x, p.y, p.z];
    }, 'v');
    if (!closed) for (const end of [0, 1]) {
      const i = end * steps, q = new T.Quaternion().setFromUnitVectors(up, frames.tangents[i].clone().multiplyScalar(end ? 1 : -1)), e = new T.Euler().setFromQuaternion(q), r = (typeof d === 'number' ? d : d(end)) / 2; c.getPointAt(end, p);
      this.disc(l, [p.x, p.y, p.z], r * 0.98, n, [e.x, e.y, e.z]);
    }
  }

  /** A round lump, `size` across. `shape` gives a share of the radius for every direction. */
  ball(l: Look, at: Vec3, size: Vec3, turn: Vec3 = [0, 0, 0], nu = 12, nv = 8, shape: (x: number, y: number, z: number) => number = () => 1): void {
    this.at(at, turn, () => this.sheet(l, nu, nv, (u, t) => {
      const a = -u * Math.PI * 2, b = (t - 0.5) * Math.PI, x = t === 0 || t === 1 ? 0 : Math.cos(b) * Math.cos(a), y = Math.sin(b), z = t === 0 || t === 1 ? 0 : Math.cos(b) * Math.sin(a), k = shape(x, y, z) / 2;
      return [x * size[0] * k, y * size[1] * k, z * size[2] * k];
    }, 'u'));
  }

  /** Sawn out of a board: an outline seen from the front, counter-clockwise, `thick` metres, its front at z = 0 and looking towards +z. */
  board(l: Look, outline: readonly P2[], thick: number, more: { holes?: readonly (readonly P2[])[]; back?: Look; round?: number } = {}): void {
    const { holes = [], back = l, round = Math.min(0.004, thick / 3) } = more, loops = [outline, ...holes].map((o, i) => (T.ShapeUtils.area(o.map((p) => new T.Vector2(...p))) > 0) === (i === 0) ? [...o] : [...o].reverse());
    const inside = loops.map((o) => o.map((p, i) => {
      const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length], d = [p[0] - a[0], p[1] - a[1]], e = [c[0] - p[0], c[1] - p[1]], m = Math.hypot(d[0], d[1]), n = Math.hypot(e[0], e[1]);
      const s = [-(d[1] / m + e[1] / n), d[0] / m + e[0] / n], k = Math.max(0.5, (s[0] * s[0] + s[1] * s[1]) / 2); return [p[0] + (s[0] * round) / k, p[1] + (s[1] * round) / k] as P2;
    }));
    this.flat(l, inside[0], 0, inside.slice(1));
    this.at([0, 0, -thick], [0, Math.PI, 0], () => this.flat(back, inside[0].map(([x, y]) => [-x, y] as P2).reverse(), 0, inside.slice(1).map((h) => h.map(([x, y]) => [-x, y] as P2).reverse())));
    for (const [i, o] of loops.entries()) for (let k = 0; k < o.length; k++) {
      // Each side has its own corners, so that a sawn corner stays one. The rims lean over to the faces.
      const j = (k + 1) % o.length, [a, b, c, d] = [o[k], o[j], inside[i][k], inside[i][j]], e = [b[0] - a[0], b[1] - a[1]], m = Math.hypot(e[0], e[1]) || 1, n = [e[1] / m, -e[0] / m];
      const rows: [P2, P2, number, Vec3][] = [[c, d, 0, [n[0] * 0.3, n[1] * 0.3, 0.95]], [a, b, -round, [n[0], n[1], 0]], [a, b, -thick + round, [n[0], n[1], 0]], [c, d, -thick, [n[0] * 0.3, n[1] * 0.3, -0.95]]];
      const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
      for (const [p, q, z, normal] of rows) { pos.push(p[0], p[1], z, q[0], q[1], z); nor.push(...normal, ...normal); uv.push(0, z, m, z); }
      for (const r of [0, 2, 4]) idx.push(r, r + 2, r + 3, r, r + 3, r + 1);
      this.add({ ...l, c: typeof l.c === 'number' ? l.c : l.under, wear: 0.75 }, pos, nor, uv, idx, (x) => (x > 1 && x < 6 ? 0.9 : 0.6));
    }
  }
  /** A flat shape that looks towards +z: a patch of paint, a sheet of glass. */
  flat(l: Look, outline: readonly P2[], z: number, holes: readonly (readonly P2[])[] = []): void {
    const loops = [outline, ...holes].map((o) => o.map((p) => new T.Vector2(...p)));
    if (T.ShapeUtils.area(loops[0]) < 0) loops[0].reverse();
    const all = loops.flat(), idx: number[] = [];
    for (const t of T.ShapeUtils.triangulateShape(loops[0], loops.slice(1))) {
      const [a, b, c] = t.map((i) => all[i]), turn = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      if (Math.abs(turn) > 1e-12) idx.push(...(turn > 0 ? t : [t[0], t[2], t[1]]));
    }
    this.add(l, all.flatMap((p) => [p.x, p.y, z]), all.flatMap(() => [0, 0, 1]), all.flatMap((p) => [p.x, p.y]), idx);
  }
  /** One pull of a brush, lying flat at z and looking towards +z. `wide` may change along the way. */
  stroke(l: Look, points: readonly P2[], wide: number | ((t: number) => number), z = 0.002, steps = (points.length - 1) * 3): void {
    const c = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, z))), p = new T.Vector3(), d = new T.Vector3();
    this.sheet(l, steps, 1, (u, t) => { c.getPointAt(u, p); c.getTangentAt(u, d); const r = ((typeof wide === 'number' ? wide : wide(u)) / 2) * (t ? 1 : -1); return [p.x - d.y * r, p.y + d.x * r, z]; });
  }

  bake(): T.BufferGeometry {
    const g = new T.BufferGeometry(), o = this.out;
    for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['under', 3], ['finish', 4], ['grain', 4], ['feel', 3]] as const) g.setAttribute(k, new T.Float32BufferAttribute(o[k], n));
    if (this.air.length) { while (this.air.length < (o.position.length / 3) * 4) this.air.push(0); g.setAttribute('air', new T.Float32BufferAttribute(this.air, 4)); }
    g.setIndex(o.index); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
export type Draw = (m: Make) => void;
export interface Thing {
  draw: Draw;
  /** `hand`: under 1,500 triangles. `stand`: under 4,000. */
  held: 'hand' | 'stand';
  /** Width, height, depth in metres, as in the table of the README. */
  size: Vec3;
}
export const thing = (held: Thing['held'], size: Vec3, draw: Draw): Thing => ({ held, size, draw });
