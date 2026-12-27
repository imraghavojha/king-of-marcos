import * as T from 'three/webgpu';
import { surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { pixelNoise } from '../../render/gpu.ts';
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
  /**
   * Where a corner of a skin lies on the animal: metres from its spine, metres down, half its width there, and which animal.
   * The same for wood: metres from the middle of the face, metres along the grain, half the width of the face, and which piece (over 100: round, no edges).
   */
  private on: [number, number, number, number] = [0, 0, 0, 0];
  /** Links go by the lens in the fight on the tower: they dissolve there. */
  private links = false;
  get triangles() { return this.idx.length / 3; }
  private vert(p: T.Vector3, n: T.Vector3, c: T.Color, kind: number, sway = 0, glow = 0) {
    this.lay.push(...this.on); this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b); this.fin.push(kind, sway, glow);
    return this.pos.length / 3 - 1;
  }
  /** a to b goes across the grain, b to c along it. `wood`: where the grain begins, and which piece this is. */
  private quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, color: T.Color, kind: number, glow = 0, wood?: [start: number, piece: number]) {
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), half = wood ? a.distanceTo(b) / 2 : 0, long = wood ? b.distanceTo(c) : 0, i = this.pos.length / 3;
    for (const [k, p] of [a, b, c, d].entries()) { if (wood) this.on = [k === 1 || k === 2 ? half : -half, wood[0] + (k > 1 ? long : 0), half, wood[1]]; this.vert(p, n, color, kind, 0, glow); }
    this.on = [0, 0, 0, 0];
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** A box between two points on its long axis. `lean` turns it about that axis. The ends are hacked, never sawn square. */
  beam(kind: Kind, color: number, a: Vec3, b: Vec3, w: number, h: number, lean = 0, rough = 0, glow = 0) {
    const A = v(a), B = v(b), axis = B.clone().sub(A).normalize(), side = Math.abs(axis.y) > 0.93 ? new T.Vector3(1, 0, 0) : UP.clone().cross(axis).normalize(), top = axis.clone().cross(side).normalize();
    side.applyAxisAngle(axis, lean); top.applyAxisAngle(axis, lean);
    const c = new T.Color(color), k = KIND[kind], r = rand(a[0] * 31 + a[1] * 17 + b[2] * 13 + b[1] * 7 + 99), at = (o: T.Vector3, s: number, t: number, e: number) => o.clone().addScaledVector(side, (s * w) / 2).addScaledVector(top, (t * h) / 2).addScaledVector(axis, e);
    const chip = () => (rough ? (r() - 0.5) * rough : 0), p = [at(A, -1, -1, chip()), at(A, 1, -1, chip()), at(A, 1, 1, chip()), at(A, -1, 1, chip())], q = [at(B, -1, -1, chip()), at(B, 1, -1, chip()), at(B, 1, 1, chip()), at(B, -1, 1, chip())];
    const start = r() * 40, piece = 1 + Math.floor(r() * 90);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(p[i], p[j], q[j], q[i], c, k, glow, [start, piece + i]); }
    const end = c.clone().multiplyScalar(kind === 'wood' ? 1.5 : 1);
    this.quad(p[3], p[2], p[1], p[0], end, k, glow, [start, piece]); this.quad(q[0], q[1], q[2], q[3], end, k, glow, [start, piece]);
  }
  /** Round timber, iron bars, ropes: any line of points with a thickness. */
  rod(kind: Kind, color: number, points: Vec3[], d: number, taper = 1, sides = this.fine ? 4 : 7, glow = 0) {
    const c = new T.Color(color), k = KIND[kind], n = points.length, ring: number[][] = [];
    // The bark side closes with a second row of corners where it began, so that the grain does not run back across the last strip.
    const wide = Math.PI * d, seed = rand(points[0][0] * 31 + points[0][1] * 17 + points[n - 1][2] * 13 + points[n - 1][1] * 7 + 5), piece = (this.links ? 301 : 101) + Math.floor(seed() * 90); let side = new T.Vector3(), run = seed() * 40;
    points.forEach((p, i) => {
      if (i) run += v(p).distanceTo(v(points[i - 1]));
      const axis = v(points[Math.min(n - 1, i + 1)]).sub(v(points[Math.max(0, i - 1)])).normalize();
      side = i ? side.addScaledVector(axis, -side.dot(axis)).normalize() : (Math.abs(axis.y) > 0.9 ? new T.Vector3(1, 0, 0) : UP.clone()).cross(axis).normalize();
      const top = axis.clone().cross(side), rad = (d / 2) * (1 + (taper - 1) * (i / Math.max(1, n - 1)));
      ring.push(Array.from({ length: sides + 1 }, (_, j) => { const a = (j / sides) * Math.PI * 2, m = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(top, Math.sin(a)); this.on = [(j / sides - 0.5) * wide, run, wide / 2, piece]; return this.vert(v(p).addScaledVector(m, rad), m, c, k, 0, glow); }));
    });
    this.on = [0, 0, 0, 0];
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sides; j++) { const m = j + 1; this.idx.push(ring[i][j], ring[i][m], ring[i + 1][m], ring[i][j], ring[i + 1][m], ring[i + 1][j]); }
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
    this.links = true;
    const A = v(a), B = v(b), n = Math.max(2, Math.round(A.distanceTo(B) / (d * 3.1))), at = (t: number) => A.clone().lerp(B, t).add(new T.Vector3(0, -4 * sag * t * (1 - t), 0));
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), axis = q.clone().sub(p).normalize(), side = UP.clone().cross(axis); if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize(); if (i % 2) side.cross(axis).normalize();
      const w = d * 0.8, l = p.distanceTo(q) * 0.68, m = p.clone().add(q).multiplyScalar(0.5), pt = (x: number, y: number): Vec3 => { const o = m.clone().addScaledVector(axis, x * l).addScaledVector(side, y * w); return [o.x, o.y, o.z]; };
      this.rod('iron', 0x2a2725, [pt(-0.8, 0.7), pt(-1, 0), pt(-0.8, -0.7), pt(0.8, -0.7), pt(1, 0), pt(0.8, 0.7), pt(-0.8, 0.7)], d * 0.42, 1, 4);
    }
    this.links = false;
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
    // Marked as cloth, not as iron: they go with the skin they hold. As iron they hung in the air in two rows after the fire had eaten it.
    if (nails && !this.fine) for (let i = 0; i < 4; i++) { const q = o.clone().addScaledVector(R, (i / 3 - 0.5) * w * 0.86).addScaledVector(D, 0.04 + 0.05 * r()).addScaledVector(N, 0.03); this.beam('cloth', 0x5a5148, [q.x - N.x * 0.02, q.y - N.y * 0.02, q.z - N.z * 0.02], [q.x + N.x * 0.008, q.y + N.y * 0.008, q.z + N.z * 0.008], 0.024, 0.024); }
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
  const { attribute, positionLocal, normalLocal, vec2, vec3, float, mix, smoothstep, uniform, transformNormalToView, negateOnBackSide, specularColor, specularColorBlended, specularF90, dFdx, dFdy, positionWorld, normalWorldGeometry, positionGeometry } = tsl;
  const m = new T.MeshStandardNodeMaterial(), part: Node = attribute('part', 'vec3'), own: Node = attribute('color', 'vec3'), lay: Node = attribute('lay', 'vec4'), kind: Node = part.x, is = (n: number): Node => smoothstep(0.5, 0.4, kind.sub(n).abs());
  const p: Node = positionLocal, n: Node = normalLocal.abs(), plane: Node = mix(mix(p.xy, p.zy, smoothstep(0.4, 0.6, n.x)), p.xz, smoothstep(0.4, 0.6, n.y)).toConst();
  const hide: Node = is(1).toConst(), cloth: Node = is(2).toConst(), iron: Node = is(3).toConst(), paint: Node = is(4).toConst(), wood: Node = is(0).toConst();
  const fine: Node = surfaceNoise(mix(plane, lay.xy.add(lay.w.mul(1.37)), hide).mul(1.7)).toConst(), broad: Node = surfaceNoise(plane.mul(0.23)).toConst(), timber: Node = vec2(lay.y, lay.x.add(lay.w.mul(0.37))).toConst(), grain: Node = surfaceNoise(mix(plane, timber, wood).mul(vec2(0.42, 3.1))).toConst(), run: Node = surfaceNoise(vec2(plane.x.mul(1.9), plane.y.mul(0.09))).toConst();
  // --- The skin, in its own metres, so that nothing swims or stretches where it folds.
  // Wood has none of this, so one of the four looks into the pattern bends the cracks of its char instead. No triangle is both.
  const q: Node = lay.xy.add(vec2(lay.w.mul(7.31), lay.w.mul(3.17))).toConst(), blotch: Node = surfaceNoise(q.mul(0.31)).toConst(), hair: Node = surfaceNoise(q.mul(vec2(5.2, 0.5))).toConst(), pore: Node = surfaceNoise(mix(timber.mul(1.9), q.mul(2.6), hide)).toConst(), fold: Node = surfaceNoise(q.mul(vec2(0.42, 0.95)).add(3.7)).toConst();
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
  // --- Fire. It starts low and climbs, faster in one place than in another. `eaten` is above 0 where it has been.
  const burn: Node = uniform(0).onObjectUpdate(({ object }: { object: T.Object3D }) => (object.userData.burn as number | undefined) ?? 0), cool: Node = uniform(0).onObjectUpdate(({ object }: { object: T.Object3D }) => (object.userData.cool as number | undefined) ?? 0), lit: Node = burn.greaterThan(0.001).select(1, 0);
  const order: Node = positionGeometry.y.sub(4).div(15).clamp().mul(0.66).add(surfaceNoise(vec2(p.x.add(p.z.mul(0.83)), p.y.add(p.z.mul(0.31))).mul(0.07)).g.mul(0.3)).add(fine.r.sub(0.5).mul(0.1)).sub(0.02).toConst(), eaten: Node = burn.mul(0.95).add(burn.mul(10).min(1).mul(0.1)).sub(order).add(lit.sub(1)).toConst();
  const thin: Node = hide.max(cloth).toConst(), holds: Node = fine.g.sub(0.5).mul(0.03).add(fine.b.sub(0.5).mul(0.012)).add(0.05).toConst();
  // A line of fire is as wide as it is, however slowly the pattern under it changes. So it is measured in metres on the surface, not in
  // parts of the fire: that is what made whole hides glow like paint.
  const pixel: Node = dFdx(p).length().mul(dFdy(p).length()).sqrt().max(1e-5).toConst(), metres = (value: Node): Node => value.div(vec2(dFdx(value), dFdy(value)).length().div(pixel).max(0.1));
  const past: Node = metres(eaten).toConst(), left: Node = metres(holds.sub(eaten)).toConst();
  const coal: Node = smoothstep(-0.004, 0.012, eaten).mul(lit).toConst(), singed: Node = smoothstep(-0.06, 0, eaten).mul(lit).toConst();
  // Char breaks across the grain and along it into plates, 3 by 5 cm, no two alike, some never parted. Seen from so far that a plate is
  // hardly a pixel, only their average is left. What bends the cracks moves them by less than half a plate: by more than one, neighbours ran
  // together into islands as large as a hand, and in firelight a post looked like tortoise shell.
  const near: Node = smoothstep(0.016, 0.005, pixel).toConst(), bend: Node = pore.rg.sub(0.5).toConst(), any = (n: Node): Node => n.sin().mul(43758.5453).fract();
  const rows: Node = lay.x.div(0.036).add(bend.x.mul(0.9)).add(bend.y.mul(0.3)).add(lay.w.mul(3.3)).toConst(), row: Node = rows.floor().toConst(), step: Node = any(row.mul(12.99)).toConst(), files: Node = lay.y.div(step.mul(0.045).add(0.035)).add(step.mul(17)).add(bend.y.mul(0.8)).toConst(), file: Node = files.floor().toConst(), dice: Node = any(row.mul(7.13).add(file.mul(3.71))).toConst();
  const sideways: Node = rows.fract().sub(0.5).toConst(), lengthways: Node = files.fract().sub(0.5).toConst(), open: Node = smoothstep(0.36, 0.62, fine.r).mul(0.0034).add(0.0008).toConst(), rough: Node = pore.b.sub(0.5).mul(0.007).toConst();
  const toRow: Node = float(0.5).sub(sideways.abs()).mul(0.036).add(rough).add(smoothstep(0.52, 0.4, fine.b).mul(0.004)).toConst(), toFile: Node = float(0.5).sub(lengthways.abs()).mul(0.055).add(rough).add(any(file.mul(5.3).add(row)).lessThan(0.3).select(0.02, 0)).toConst();
  const gap: Node = mix(0.16, smoothstep(open.add(0.0022), open.mul(0.5), toRow.min(toFile)), near).mul(wood).toConst(), round: Node = smoothstep(99, 100, lay.w).toConst();
  const wander: Node = lay.y.mul(1.7).add(lay.w).sin().mul(0.3).add(lay.y.mul(4.3).add(lay.w.mul(2)).sin().mul(0.12)).mul(lay.z).toConst();
  const split: Node = smoothstep(0.009, 0.002, lay.x.sub(wander).add(fine.b.sub(0.5).mul(0.03)).abs()).mul(smoothstep(0.46, 0.56, grain.r)).mul(wood).toConst(), edge: Node = smoothstep(0.03, 0.004, rim.add(pore.g.sub(0.5).mul(0.03))).mul(round.oneMinus()).mul(wood).toConst();
  const down: Node = normalWorldGeometry.y.negate().toConst(), old: Node = smoothstep(0.03, 0.2, eaten).max(cool).toConst();
  const bloom: Node = smoothstep(0.42, 0.62, broad.r.add(fine.g.sub(0.5).mul(0.5)).add(dice.sub(0.5).mul(0.16).mul(near)).add(down.mul(-0.06)).add(edge.mul(0.08))).mul(old).mul(gap.oneMinus()).toConst();
  const char: Node = mix(vec3(0.0085, 0.008, 0.0078), vec3(0.019, 0.0182, 0.018), dice.mul(near).mul(0.5).add(0.25).mul(grain.r.mul(1.4).add(0.2))).mul(gap.max(split).mul(-0.62).add(1)).toConst();
  // A burnt skin is grey with ash and shows its grain. As black as char it was a hole in the picture, with a glowing rim round it, right before the player.
  const burnt: Node = mix(char, vec3(0.056, 0.054, 0.052).mul(pore.g.add(0.4)), bloom.mul(mix(0.12, 0.7, wood)).max(hide.mul(old).mul(pore.b.mul(0.5).add(0.45)).mul(broad.r.add(0.35).min(1))));
  m.colorNode = mix(color.mul(mix(vec3(1), vec3(0.34, 0.24, 0.17), singed)), burnt, coal.mul(0.97));
  // What glows, from hot to nearly out. On a skin the rim that is being eaten, broken here and there. On wood the line where the fire goes on.
  const breath: Node = frame.time.mul(0.9).add(broad.r.mul(23)).sin().mul(0.22).add(frame.time.mul(2.3).add(broad.g.mul(31)).sin().mul(0.13)).add(0.65).toConst();
  const rimmed: Node = smoothstep(0.02, 0.003, left.abs()).mul(smoothstep(0.4, 0.52, fine.r.add(broad.g.sub(0.5).mul(0.6)))).mul(thin).toConst(), creeps: Node = smoothstep(0, 0.004, past).mul(smoothstep(0.03, 0.008, past)).mul(smoothstep(0.46, 0.6, fine.a.mul(0.5).add(fine.g.mul(0.5)))).mul(wood).toConst();
  // Embers: only in a few places a metre wide and in groups there, only in the depth of the cracks and along edges, more of them on undersides and close behind the line. They go out with `cool`.
  const group: Node = smoothstep(0.61, 0.78, broad.g.add(down.mul(0.05)).add(edge.mul(0.05)).add(smoothstep(0.5, 0, past).mul(0.07)).sub(cool.mul(0.16))).mul(smoothstep(0.45, 0.6, broad.r.add(down.mul(0.04)).add(smoothstep(0.6, 0, past).mul(0.12)))).toConst();
  const embers: Node = gap.max(split.max(edge.mul(smoothstep(0.45, 0.6, fine.g)).mul(0.8)).mul(near.mul(0.75).add(0.25))).mul(group).mul(coal).mul(wood).mul(cool.mul(-0.55).add(1)).toConst();
  const heat: Node = rimmed.max(creeps.mul(0.8)).max(embers.mul(0.5)).mul(breath).mul(lit).toConst(), glow: Node = mix(vec3(1, 0.1, 0.006), vec3(1, 0.4, 0.085), smoothstep(0.1, 0.75, heat));
  m.emissiveNode = own.mul(part.z).add(glow.mul(heat.mul(heat).mul(heat).mul(1500).add(heat.mul(20))));
  // Holes from arrows and years, and later from the fire.
  const hole: Node = pore.b.mul(0.1).add(blotch.a.mul(0.75)).greaterThan(0.735).and(rim.greaterThan(0.12)).and(hide.greaterThan(0.5));
  const passes: Node = lay.w.greaterThan(300).and(smoothstep(0.9, 1.9, positionWorld.sub(frame.cameraPosition).length()).lessThan(pixelNoise().mul(0.98).add(0.01)));
  m.maskNode = hole.not().and(passes.not()).and(thin.greaterThan(0.5).and(eaten.greaterThan(holds)).not());
  // Only running water shines, and only a little. Loose fibre swallows light that comes in low.
  const drip: Node = smoothstep(0.6, 0.72, run.r).mul(hide).mul(coat.oneMinus()).toConst();
  const dry: Node = wood.mul(0.86).add(hide.mul(0.95)).add(cloth.mul(0.95)).add(iron.mul(0.55)).add(paint.mul(0.42)), damp: Node = wood.mul(0.56).add(hide.mul(0.9)).add(cloth.mul(0.88)).add(iron.mul(0.34)).add(paint.mul(0.24));
  m.roughnessNode = mix(mix(dry.add(fine.g.sub(0.5).mul(0.2)), damp, wet), 0.5, drip).max(coal.mul(mix(0.95, bloom.mul(0.16).add(0.82), wood))).clamp(0.2, 1);
  m.metalnessNode = iron.mul(0.75).mul(mud.oneMinus()).mul(coal.oneMinus());
  const matt: Node = hide.max(cloth).mul(drip.oneMinus()).toConst();
  (m as unknown as { setupSpecular(): void }).setupSpecular = () => {
    const f0: Node = vec3(0.04).mul(matt.mul(-0.7).add(1));
    specularColor.assign(f0); specularColorBlended.assign(mix(f0, tsl.diffuseColor.rgb, tsl.metalness)); specularF90.assign(matt.mul(-0.86).add(1).mul(wood.mul(-0.5).add(1)));
  };
  // Relief: folds, hair and grain. The noise carries slopes in two of its channels.
  const across: Node = vec3(normalLocal.z, 0, normalLocal.x.negate()).add(vec3(0.0001, 0, 0)).normalize(), upward: Node = normalLocal.cross(across);
  // On wood they follow the grain. Its direction is where the metres along it grow, wherever the timber points.
  const px: Node = dFdx(p).toConst(), py: Node = dFdy(p).toConst(), fx: Node = dFdx(lay.xy).toConst(), fy: Node = dFdy(lay.xy).toConst(), ox: Node = py.cross(normalLocal).toConst(), oy: Node = normalLocal.cross(px).toConst(), turned: Node = px.cross(py).dot(normalLocal).sign().toConst();
  const unit = (d: Node): Node => d.div(d.length().max(1e-9)), over: Node = unit(ox.mul(fx.x).add(oy.mul(fy.x))).mul(turned), along: Node = unit(ox.mul(fx.y).add(oy.mul(fy.y))).mul(turned);
  const lean: Node = mix(grain.rg.sub(0.5).mul(vec2(0.2, 0.72)), vec2(lengthways.sign().mul(smoothstep(0.009, 0.001, toFile)), sideways.sign().mul(smoothstep(0.009, 0.001, toRow))).mul(0.3).add(vec2(grain.g, pore.g).sub(0.5).mul(vec2(0.3, 0.9))).add(dice.sub(0.5).mul(0.16)).mul(near), coal).mul(wood).toConst();
  const slope: Node = mix(vec2(0), fold.gb.sub(0.5).mul(1.5).add(pore.rg.sub(0.5).mul(0.5)).add(vec2(hair.r.sub(0.5).mul(coat).mul(1.1), 0)).add(vec2(lay.x.sign().mul(pucker).mul(0.35), 0)), hide).toConst();
  m.normalNode = negateOnBackSide(transformNormalToView(normalLocal.add(across.mul(slope.x)).add(upward.mul(slope.y)).add(along.mul(lean.x)).add(over.mul(lean.y)).normalize()));
  // What is not nailed down moves.
  const gust: Node = frame.time.mul(5.1).add(p.x.mul(1.3)).add(p.y.mul(0.9)).sin().mul(0.6).add(frame.time.mul(8.7).add(p.z.mul(2.1)).add(p.x).sin().mul(0.4));
  m.positionNode = p.add(normalLocal.mul(gust.mul(part.y))).add(float(0));
  m.side = T.DoubleSide;
  return surface(m as never, { porosity: 1, puddles: 0, sheltered: true }) as unknown as T.MeshStandardNodeMaterial;
}
