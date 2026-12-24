import * as T from 'three/webgpu';
import { surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import type { Vec3 } from '../../../shared/types.ts';

// What the army's great machines are built from: sawn and hewn wood, wet hides, cloth, rope, iron and whatever the town had.
// Everything of one part goes into one mesh with one material. `kind` tells the shader what it is looking at.
export type Kind = 'wood' | 'hide' | 'cloth' | 'iron' | 'paint';
const KIND: Record<Kind, number> = { wood: 0, hide: 1, cloth: 2, iron: 3, paint: 4 };
export type Rand = () => number;
export const rand = (seed: number): Rand => { let s = (seed * 7919 + 17) >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const v = (a: Vec3) => new T.Vector3(...a);
const UP = new T.Vector3(0, 1, 0);

/** Collects triangles. `fine` 0 is for the eye at two metres, 1 at forty, 2 for a shape in the haze. */
export class Build {
  private readonly pos: number[] = []; private readonly nor: number[] = []; private readonly col: number[] = []; private readonly fin: number[] = []; private readonly lay: number[] = []; private readonly idx: number[] = [];
  readonly fine: 0 | 1 | 2;
  constructor(fine: 0 | 1 | 2) { this.fine = fine; }
  /** Where a corner of a skin lies on the animal: metres from its spine, metres down, half its width there, and which animal. */
  private on: [number, number, number, number] = [0, 0, 0, 0];
  get triangles() { return this.idx.length / 3; }
  private vert(p: T.Vector3, n: T.Vector3, c: T.Color, kind: number, sway = 0, glow = 0) {
    this.lay.push(...this.on); this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.fin.push(kind, sway, glow);
    return this.pos.length / 3 - 1;
  }
  private quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, color: T.Color, kind: number, glow = 0) {
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), i = this.vert(a, n, color, kind, 0, glow);
    this.vert(b, n, color, kind, 0, glow); this.vert(c, n, color, kind, 0, glow); this.vert(d, n, color, kind, 0, glow);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** A box between two points on its long axis. `lean` turns it about that axis. The ends are hacked, never sawn square. */
  beam(kind: Kind, color: number, a: Vec3, b: Vec3, w: number, h: number, lean = 0, rough = 0, glow = 0) {
    const A = v(a), B = v(b), axis = B.clone().sub(A).normalize(), side = Math.abs(axis.y) > 0.93 ? new T.Vector3(1, 0, 0) : UP.clone().cross(axis).normalize(), top = axis.clone().cross(side).normalize();
    side.applyAxisAngle(axis, lean); top.applyAxisAngle(axis, lean);
    const c = new T.Color(color), k = KIND[kind], r = rand(a[0] * 31 + a[1] * 17 + b[2] * 13 + b[1] * 7 + 99), at = (o: T.Vector3, s: number, t: number, e: number) => o.clone().addScaledVector(side, (s * w) / 2).addScaledVector(top, (t * h) / 2).addScaledVector(axis, e);
    const chip = () => (rough ? (r() - 0.5) * rough : 0), p = [at(A, -1, -1, chip()), at(A, 1, -1, chip()), at(A, 1, 1, chip()), at(A, -1, 1, chip())], q = [at(B, -1, -1, chip()), at(B, 1, -1, chip()), at(B, 1, 1, chip()), at(B, -1, 1, chip())];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(p[i], p[j], q[j], q[i], c, k, glow); }
    const end = c.clone().multiplyScalar(kind === 'wood' ? 1.5 : 1);
    this.quad(p[3], p[2], p[1], p[0], end, k, glow); this.quad(q[0], q[1], q[2], q[3], end, k, glow);
  }
  /** Round timber, iron bars, ropes: any line of points with a thickness. */
  rod(kind: Kind, color: number, points: Vec3[], d: number, taper = 1, sides = this.fine ? 4 : 7, glow = 0) {
    const c = new T.Color(color), k = KIND[kind], n = points.length, ring: number[][] = [];
    let side = new T.Vector3();
    points.forEach((p, i) => {
      const axis = v(points[Math.min(n - 1, i + 1)]).sub(v(points[Math.max(0, i - 1)])).normalize();
      side = i ? side.addScaledVector(axis, -side.dot(axis)).normalize() : (Math.abs(axis.y) > 0.9 ? new T.Vector3(1, 0, 0) : UP.clone()).cross(axis).normalize();
      const top = axis.clone().cross(side), rad = (d / 2) * (1 + (taper - 1) * (i / Math.max(1, n - 1)));
      ring.push(Array.from({ length: sides }, (_, j) => { const a = (j / sides) * Math.PI * 2, m = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(top, Math.sin(a)); return this.vert(v(p).addScaledVector(m, rad), m, c, k, 0, glow); }));
    });
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sides; j++) { const m = (j + 1) % sides; this.idx.push(ring[i][j], ring[i][m], ring[i + 1][m], ring[i][j], ring[i + 1][m], ring[i + 1][j]); }
    if (d > 0.05) for (const [e, dir] of [[0, 1], [n - 1, 0]] as const) for (let j = 1; j + 1 < sides; j++) this.idx.push(ring[e][0], ring[e][dir ? j + 1 : j], ring[e][dir ? j : j + 1]);
  }
  /** A filled sack lying along `along`: flat below, pinched at both ends, sagging over what is under it. */
  sack(color: number, at: Vec3, along: Vec3, l: number, w: number, h: number, seed: number) {
    const r = rand(seed), axis = v(along).normalize(), side = UP.clone().cross(axis).normalize(), c = new T.Color(color), dark = c.clone().multiplyScalar(0.5), sides = [12, 7, 4][this.fine], n = [8, 4, 2][this.fine], ring: number[][] = [], tilt = (r() - 0.5) * 0.14, q = Array.from({ length: 3 }, () => r() * 6.28), k = new T.Color();
    for (let i = 0; i <= n; i++) {
      const t = i / n, fat = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.985, Math.max(0.03, t)))), 0.2), end = Math.abs(t - 0.5) * 2;
      ring.push(Array.from({ length: sides }, (_, j) => {
        const a = (j / sides) * 6.2832, ca = Math.cos(a), sa = Math.sin(a), sq = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.62), lump = 1 + 0.06 * Math.sin(a * 3 + q[0] + t * 5) + 0.05 * Math.sin(t * 13 + q[1] + a);
        const y = sq(sa) * (h / 2) * fat * lump * (sa < 0 ? 0.86 : 1) - 0.03 * h * Math.sin(Math.PI * t), x = sq(ca) * (w / 2) * (0.55 + 0.45 * fat) * lump;
        const p = v(at).addScaledVector(axis, (t - 0.5) * l).addScaledVector(side, x).add(new T.Vector3(0, y + tilt * (t - 0.5) * l, 0)), m = side.clone().multiplyScalar(ca * h).addScaledVector(UP, sa * w).addScaledVector(axis, (t - 0.5) * end * end * 1.6 * h).normalize();
        k.copy(c).lerp(dark, Math.min(1, 0.55 * end ** 6 + (sa < -0.3 ? 0.45 : 0) + 0.18 * Math.abs(Math.sin(a * 2 + q[2])))); return this.vert(p, m, k, KIND.cloth);
      }));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const m = (j + 1) % sides; this.idx.push(ring[i][j], ring[i][m], ring[i + 1][m], ring[i][j], ring[i + 1][m], ring[i + 1][j]); }
  }
  /** A rope between two points that hangs through by `sag` metres. */
  rope(color: number, a: Vec3, b: Vec3, d: number, sag = 0.1) {
    const n = this.fine === 2 ? 1 : this.fine ? 4 : 9;
    this.rod('cloth', color, Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t] as Vec3; }), d, 1, this.fine ? 3 : 5);
  }
  /** Links, every second one turned. */
  chain(a: Vec3, b: Vec3, d: number, sag = 0.1) {
    if (this.fine) return this.rope(0x1d1b19, a, b, d * 0.8, sag);
    const A = v(a), B = v(b), n = Math.max(2, Math.round(A.distanceTo(B) / (d * 3.1))), at = (t: number) => A.clone().lerp(B, t).add(new T.Vector3(0, -4 * sag * t * (1 - t), 0));
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), axis = q.clone().sub(p).normalize(), side = UP.clone().cross(axis); if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize(); if (i % 2) side.cross(axis).normalize();
      const w = d * 0.8, l = p.distanceTo(q) * 0.68, m = p.clone().add(q).multiplyScalar(0.5), pt = (x: number, y: number): Vec3 => { const o = m.clone().addScaledVector(axis, x * l).addScaledVector(side, y * w); return [o.x, o.y, o.z]; };
      this.rod('iron', 0x2a2725, [pt(-0.8, 0.7), pt(-1, 0), pt(-0.8, -0.7), pt(0.8, -0.7), pt(1, 0), pt(0.8, 0.7), pt(-0.8, 0.7)], d * 0.42, 1, 4);
    }
  }
  /** A flat plate with any outline, seen from both sides. For signs, car doors, shields. */
  plate(kind: Kind, color: number, at: Vec3, right: Vec3, up: Vec3, outline: [number, number][], thick = 0.02, edge = color) {
    const o = v(at), r = v(right).normalize(), u = v(up).normalize(), n = r.clone().cross(u).normalize(), c = new T.Color(color), e = new T.Color(edge), k = KIND[kind], pt = (p: [number, number], s: number) => o.clone().addScaledVector(r, p[0]).addScaledVector(u, p[1]).addScaledVector(n, (s * thick) / 2);
    for (const s of [1, -1]) { const f = outline.map((p) => this.vert(pt(p, s), n.clone().multiplyScalar(s), c, k)); for (let i = 1; i + 1 < f.length; i++) this.idx.push(f[0], f[s > 0 ? i : i + 1], f[s > 0 ? i + 1 : i]); }
    outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; this.quad(pt(p, -1), pt(q, -1), pt(q, 1), pt(p, 1), e, k); });
  }
  /**
   * A skin, nailed on at its upper edge. It bulges, its rim is ragged, its lower edge has come loose and curls, and the wind moves
   * what is not held. `top` is the middle of the upper edge, `right` and `down` its directions, `out` the side that faces the world.
   */
  sheet(kind: 'hide' | 'cloth', color: number, top: Vec3, right: Vec3, down: Vec3, w: number, h: number, seed: number, { bulge = 0.09, curl = 0.16, ragged = 0.09, sway = 0.05, stripe = 0, nails = true }: { bulge?: number; curl?: number; ragged?: number; sway?: number; stripe?: number; nails?: boolean } = {}) {
    const r = rand(seed), R = v(right).normalize(), D = v(down).normalize(), N = D.clone().cross(R).normalize(), o = v(top), nx = [10, 5, 2][this.fine], ny = [9, 5, 2][this.fine], k = KIND[kind], base = new T.Color(color), dark = base.clone().multiplyScalar(0.42), pale = new T.Color(0xc9bda2), start = this.pos.length / 3;
    const wave = (t: number, f: number, p: number) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.3 + p * 1.7) * 0.4, phase = Array.from({ length: 8 }, () => r() * 6.28), lift = r(), p = new T.Vector3(), c = new T.Color();
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const s = i / nx - 0.5, t = j / ny, rim = Math.min(1, Math.min(i, nx - i, ny - j) / (this.fine ? 1 : 2));
      const side = 1 + ragged * 1.6 * wave(t, 9, phase[0] + (s > 0 ? 3 : 0)) * Math.abs(s) * 2 - 0.06 * t, low = j === ny && !this.fine ? 1 - ragged * 0.9 * r() * r() : 1;
      const x = s * w * side, y = t * h * low + (j === ny ? ragged * h * 0.55 * wave(s, 13, phase[1]) : 0) + 0.02 * wave(s, 7, phase[2]) * h * t;
      const loose = Math.max(0, t - 0.72) / 0.28, z = 0.012 + bulge * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - 2.4 * s * s) * (0.7 + 0.5 * wave(s * 2 + t, 5, phase[3])) + curl * loose * loose * (0.35 + lift + 0.9 * wave(s, 8, phase[4])) + 0.018 * wave(s * 3 + t * 2, 17, phase[5]);
      p.copy(o).addScaledVector(R, x).addScaledVector(D, y).addScaledVector(N, z);
      c.copy(base); if (stripe && Math.floor((s + 0.5) * stripe) % 2) c.copy(pale);
      c.lerp(dark, 0.75 * (1 - rim) + 0.25 * t * r());
      this.on = [x, y, Math.max(0.05, (w * side) / 2), (seed % 61) + 1];
      this.vert(p, N, c, k, sway * t * t * (0.4 + 0.6 * Math.abs(s) * 2));
      this.on = [0, 0, 0, 0];
      if (i < nx && j < ny) { const q = start + j * (nx + 1) + i; this.idx.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
    }
    this.normals(start, nx, ny, N);
    if (nails && !this.fine) for (let i = 0; i < 4; i++) { const q = o.clone().addScaledVector(R, (i / 3 - 0.5) * w * 0.86).addScaledVector(D, 0.04 + 0.05 * r()).addScaledVector(N, 0.03); this.beam('iron', 0x5a5148, [q.x - N.x * 0.02, q.y - N.y * 0.02, q.z - N.z * 0.02], [q.x + N.x * 0.008, q.y + N.y * 0.008, q.z + N.z * 0.008], 0.024, 0.024); }
  }
  private normals(start: number, nx: number, ny: number, out: T.Vector3) {
    const at = (i: number, j: number) => { const q = (start + j * (nx + 1) + i) * 3; return new T.Vector3(this.pos[q], this.pos[q + 1], this.pos[q + 2]); };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const n = at(Math.min(nx, i + 1), j).sub(at(Math.max(0, i - 1), j)).cross(at(i, Math.max(0, j - 1)).sub(at(i, Math.min(ny, j + 1)))).normalize(); if (n.dot(out) < 0) n.negate();
      const q = (start + j * (nx + 1) + i) * 3; this.nor[q] = n.x; this.nor[q + 1] = n.y; this.nor[q + 2] = n.z;
    }
  }
  /** Darkens what lies within `r` of a place: fire has been here. */
  scorch(at: Vec3, r: number) {
    for (let i = 0; i < this.pos.length; i += 3) { const d = Math.hypot(this.pos[i] - at[0], (this.pos[i + 1] - at[1]) * 0.6, this.pos[i + 2] - at[2]) / r; if (d < 1) { const k = 0.1 + 0.9 * d * d; this.col[i] *= k; this.col[i + 1] *= k; this.col[i + 2] *= k; } }
  }
  bake() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3)); g.setAttribute('part', new T.Float32BufferAttribute(this.fin, 3)); g.setAttribute('lay', new T.Float32BufferAttribute(this.lay, 4)); g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * One material for all of it. Rain runs down the wood, mud climbs up from the wheels, and the hides are leather: matt, creased, with
 * hair left on some of them, sewn to each other with thongs. `userData.burn` of a mesh, 0 to 1, is how far fire has eaten it from
 * below: the edge glows, wood turns to coal, and skins and cloth are gone where it has passed.
 */
export function material() {
  const { attribute, positionLocal, normalLocal, vec2, vec3, float, mix, smoothstep, uniform, transformNormalToView, negateOnBackSide, specularColor, specularColorBlended, specularF90 } = tsl;
  const m = new T.MeshStandardNodeMaterial(), part: Node = attribute('part', 'vec3'), own: Node = attribute('color', 'vec3'), lay: Node = attribute('lay', 'vec4'), kind: Node = part.x, is = (n: number): Node => smoothstep(0.5, 0.4, kind.sub(n).abs());
  const p: Node = positionLocal, n: Node = normalLocal.abs(), plane: Node = mix(mix(p.xy, p.zy, smoothstep(0.4, 0.6, n.x)), p.xz, smoothstep(0.4, 0.6, n.y)).toConst();
  const hide: Node = is(1).toConst(), cloth: Node = is(2).toConst(), iron: Node = is(3).toConst(), paint: Node = is(4).toConst(), wood: Node = is(0).toConst();
  const fine: Node = surfaceNoise(plane.mul(1.7)).toConst(), broad: Node = surfaceNoise(plane.mul(0.23)).toConst(), grain: Node = surfaceNoise(plane.mul(vec2(0.42, 3.1))).toConst(), run: Node = surfaceNoise(vec2(plane.x.mul(1.9), plane.y.mul(0.09))).toConst();
  // --- The skin, in its own metres, so that nothing swims or stretches where it folds.
  const q: Node = lay.xy.add(vec2(lay.w.mul(7.31), lay.w.mul(3.17))).toConst(), blotch: Node = surfaceNoise(q.mul(0.31)).toConst(), hair: Node = surfaceNoise(q.mul(vec2(5.2, 0.5))).toConst(), pore: Node = surfaceNoise(q.mul(2.6)).toConst(), fold: Node = surfaceNoise(q.mul(vec2(0.42, 0.95)).add(3.7)).toConst();
  const crease: Node = smoothstep(0.075, 0, fold.r.sub(0.5).abs()).max(smoothstep(0.05, 0, fold.g.sub(0.47).abs()).mul(0.7)).toConst();
  const coat: Node = smoothstep(0.5, 0.64, blotch.g.add(hair.g.sub(0.5).mul(0.4))).toConst(), stain: Node = smoothstep(0.5, 0.72, run.g.mul(0.6).add(blotch.b.mul(0.5))).toConst(), spine: Node = smoothstep(0.24, 0, lay.x.abs()).toConst();
  // Sewn along both sides: a thong that goes in and out, and the pucker beside it.
  const rim: Node = lay.z.sub(lay.x.abs()).toConst(), seam: Node = smoothstep(0.02, 0.008, rim.sub(0.058).add(pore.g.sub(0.5).mul(0.03)).abs()).mul(hide).toConst(), stitch: Node = seam.mul(smoothstep(0.3, 0.45, lay.y.mul(11).add(rim.mul(9)).add(lay.w).add(blotch.g.mul(2)).fract().sub(0.5).abs().mul(2).oneMinus())).mul(smoothstep(0.36, 0.44, pore.r)).toConst(), pucker: Node = smoothstep(0.13, 0.05, rim).mul(hide).toConst();
  let leather: Node = own.mul(blotch.r.mul(0.95).add(pore.g.mul(0.35)).add(0.3)).mul(spine.mul(0.28).add(1));
  leather = mix(leather, own.mul(0.34).mul(hair.r.mul(1.5).add(0.35)), coat.mul(0.85));
  leather = leather.mul(crease.mul(-0.42).add(1)).mul(stain.mul(-0.4).add(1)).mul(pucker.mul(-0.3).add(1));
  leather = mix(leather, vec3(0.1, 0.072, 0.043).mul(pore.r.mul(0.9).add(0.5)), stitch.mul(0.8));
  // --- Everything else.
  const oak: Node = grain.g.mul(0.9).add(fine.b.mul(0.35)).add(broad.b.mul(0.35)).add(0.12);
  const tone: Node = wood.mul(oak).add(cloth.mul(fine.r.mul(0.4).add(0.72))).add(iron.mul(fine.g.mul(0.6).add(0.6))).add(paint.mul(broad.g.mul(0.5).add(0.68)));
  const wet: Node = smoothstep(0.42, 0.66, run.r.add(broad.a.sub(0.5).mul(0.4))).toConst();
  const rust: Node = iron.add(paint.mul(smoothstep(0.6, 0.72, broad.r.add(fine.b.sub(0.5).mul(0.4))))).clamp();
  const mud: Node = smoothstep(2.1, 0.2, p.y.add(broad.g.sub(0.5).mul(1.6))).mul(0.8).toConst();
  let color: Node = mix(own.mul(tone).mul(1.9), leather.mul(1.35), hide).mul(wet.mul(mix(float(-0.26), -0.14, hide)).add(1));
  color = mix(mix(color, vec3(0.075, 0.03, 0.013).mul(fine.r.add(0.5)), rust.mul(0.55)), vec3(0.05, 0.036, 0.023).mul(fine.r.mul(0.6).add(0.7)), mud);
  // --- Fire. It starts low and climbs, faster in one place than in another.
  const burn: Node = uniform(0).onObjectUpdate(({ object }: { object: T.Object3D }) => (object.userData.burn as number | undefined) ?? 0);
  const order: Node = p.y.sub(4).div(15).clamp().mul(0.58).add(surfaceNoise(plane.mul(0.13)).g.mul(0.3)).add(fine.r.sub(0.5).mul(0.12)).add(0.03).toConst(), eaten: Node = burn.mul(1.12).sub(order).toConst();
  const coal: Node = smoothstep(0, 0.1, eaten).toConst(), thin: Node = hide.max(cloth).toConst();
  m.colorNode = mix(color, vec3(0.012, 0.0105, 0.0095).mul(grain.r.add(0.5)), coal.mul(0.94));
  // What glows is a thin line: white-yellow where the skin is being eaten, dark red a hand's breadth behind it. Between them it is black.
  // Broad patches of one orange look like paint.
  const cut: Node = fine.g.mul(0.07).add(0.115).toConst(), rimmed: Node = thin.mul(smoothstep(0.03, 0.002, cut.sub(eaten).abs())).toConst(), creeps: Node = smoothstep(0, 0.008, eaten).mul(smoothstep(0.026, 0.01, eaten)).mul(smoothstep(0.42, 0.6, fine.a)).toConst();
  const cracks: Node = wood.mul(coal).mul(smoothstep(0.66, 0.74, grain.b.add(fine.a.sub(0.5).mul(0.3)))).mul(smoothstep(0.45, 0.62, broad.b)).toConst();
  const breath: Node = frame.time.mul(2.3).add(p.x.mul(3)).add(p.y.mul(2)).sin().mul(0.25).add(0.75), heat: Node = rimmed.max(creeps.mul(0.6)).max(cracks.mul(0.4)).toConst();
  m.emissiveNode = own.mul(part.z).add(mix(vec3(1, 0.09, 0.008), vec3(1, 0.44, 0.1), heat.mul(heat)).mul(heat.mul(heat).mul(1500).add(heat.mul(130))).mul(breath).mul(burn.greaterThan(0.001).select(1, 0)));
  // Holes from arrows and years, and later from the fire.
  const hole: Node = pore.b.mul(0.35).add(blotch.a.mul(0.75)).greaterThan(0.86).and(rim.greaterThan(0.12)).and(hide.greaterThan(0.5));
  m.maskNode = hole.not().and(thin.greaterThan(0.5).and(eaten.greaterThan(cut)).not());
  // Only running water shines, and only a little. Loose fibre swallows light that comes in low.
  const drip: Node = smoothstep(0.6, 0.72, run.r).mul(hide).mul(coat.oneMinus()).toConst();
  const dry: Node = wood.mul(0.86).add(hide.mul(0.95)).add(cloth.mul(0.95)).add(iron.mul(0.55)).add(paint.mul(0.42)), damp: Node = wood.mul(0.56).add(hide.mul(0.9)).add(cloth.mul(0.88)).add(iron.mul(0.34)).add(paint.mul(0.24));
  m.roughnessNode = mix(mix(dry.add(fine.g.sub(0.5).mul(0.2)), damp, wet), 0.5, drip).max(coal.mul(0.9)).clamp(0.2, 1);
  m.metalnessNode = iron.mul(0.75).mul(mud.oneMinus()).mul(coal.oneMinus());
  const matt: Node = hide.max(cloth).mul(drip.oneMinus()).toConst();
  (m as unknown as { setupSpecular(): void }).setupSpecular = () => {
    const f0: Node = vec3(0.04).mul(matt.mul(-0.7).add(1));
    specularColor.assign(f0); specularColorBlended.assign(mix(f0, tsl.diffuseColor.rgb, tsl.metalness)); specularF90.assign(matt.mul(-0.86).add(1).mul(wood.mul(-0.5).add(1)));
  };
  // Relief: folds, hair and grain. The noise carries slopes in two of its channels.
  const across: Node = vec3(normalLocal.z, 0, normalLocal.x.negate()).add(vec3(0.0001, 0, 0)).normalize(), upward: Node = normalLocal.cross(across);
  const slope: Node = mix(grain.rg.sub(0.5).mul(vec2(0.25, 0.9)).mul(wood.mul(0.8)), fold.gb.sub(0.5).mul(1.5).add(pore.rg.sub(0.5).mul(0.5)).add(vec2(hair.r.sub(0.5).mul(coat).mul(1.1), 0)).add(vec2(lay.x.sign().mul(pucker).mul(0.35), 0)), hide).toConst();
  m.normalNode = negateOnBackSide(transformNormalToView(normalLocal.add(across.mul(slope.x)).add(upward.mul(slope.y)).normalize()));
  // What is not nailed down moves.
  const gust: Node = frame.time.mul(5.1).add(p.x.mul(1.3)).add(p.y.mul(0.9)).sin().mul(0.6).add(frame.time.mul(8.7).add(p.z.mul(2.1)).add(p.x).sin().mul(0.4));
  m.positionNode = p.add(normalLocal.mul(gust.mul(part.y))).add(float(0));
  m.side = T.DoubleSide;
  return surface(m as never, { porosity: 1, puddles: 0, sheltered: true }) as unknown as T.MeshStandardNodeMaterial;
}
