import * as THREE from 'three/webgpu';
import { render } from '../render/api.ts';
import type { ClientContext } from '../core/context.ts';
import type { Library, Model } from './library.ts';
import { GONE, LIVE, STILL } from './material.ts';
import type { Marks } from './marks.ts';
import { linear, random } from './paint.ts';
import type { Pool } from './pool.ts';
import { outline, paneAt } from './shape.ts';

export const Mood = { looted: 1, roof: 2, side: 4, burnt: 8, crashed: 16 } as const;
const CELL = 16, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), n = new THREE.Matrix4();
/** What drives around a Texas college town: share, sRGB, metallic. */
const COLOURS: [number, number, number][] = [[25, 0xdcdcd8, 0], [6, 0xd9d5c8, 0.2], [18, 0x141517, 0.4], [15, 0x55585b, 0.9], [14, 0x9fa3a5, 1], [4, 0x23344f, 0.8], [3, 0x3d5f86, 0.8], [4, 0x7a1a1c, 0.6], [3, 0x9c2420, 0], [3, 0x8a7c62, 0.8], [2, 0x2d4034, 0.7], [1, 0x5b2a36, 0.7], [1, 0x7e4a20, 0.7], [1, 0xb8a135, 0]];
const total = COLOURS.reduce((s, c) => s + c[0], 0);

interface Spot { row: number; model: Model; body: THREE.Matrix4; loose: Loose | null; seed: number; mood: number; heat: number }
/** A parked car on the move: a box with weight that slides, spins, rolls over and comes to rest. */
class Loose {
  readonly position = new THREE.Vector3(); readonly turn = new THREE.Quaternion(); readonly velocity = new THREE.Vector3(); readonly spin = new THREE.Vector3(); quiet = 0; row = -1; fresh = true;
  readonly corners: THREE.Vector3[]; readonly middle: THREE.Vector3; readonly inertia: THREE.Vector3; readonly mass: number;
  constructor(model: Model) {
    const { min, max } = model, x = max.x - 0.14; this.middle = new THREE.Vector3(0, max.y * 0.36, 0);
    this.corners = [[-x, 0.02, min.z + 0.7], [x, 0.02, min.z + 0.7], [-x, 0.02, max.z - 0.7], [x, 0.02, max.z - 0.7], [-x, max.y * 0.6, min.z], [x, max.y * 0.6, min.z], [-x, max.y * 0.6, max.z], [x, max.y * 0.6, max.z], [-x * 0.72, max.y, min.z * 0.2], [x * 0.72, max.y, min.z * 0.2], [-x * 0.72, max.y, max.z * 0.45], [x * 0.72, max.y, max.z * 0.45]].map(([a, b, c]) => new THREE.Vector3(a, b, c).sub(this.middle));
    const L = max.z - min.z, W = x * 2, H = max.y; this.mass = L * W * H * 105; this.inertia = new THREE.Vector3((H * H + L * L) / 12, (W * W + L * L) / 12, (W * W + H * H) / 12);
  }
  push(at: THREE.Vector3, change: THREE.Vector3): void { // change of velocity at a world point
    this.velocity.add(change); v.copy(at).sub(this.position).cross(change).applyQuaternion(q.copy(this.turn).invert()); v.divide(this.inertia).applyQuaternion(this.turn); this.spin.addScaledVector(v, 0.8); this.spin.clampLength(0, 7); this.quiet = 0;
  }
  step(dt: number, height: (x: number, z: number) => number): void {
    const steps = Math.ceil(dt / 0.006), h = dt / steps, share = 0.25;
    for (let s = 0; s < steps; s++) {
      this.velocity.y -= 9.81 * h;
      for (const c of this.corners) {
        const arm = u.copy(c).applyQuaternion(this.turn), x = this.position.x + arm.x, y = this.position.y + arm.y, z = this.position.z + arm.z, deep = height(x, z) - y;
        if (deep <= 0) continue;
        const speed = w.copy(this.spin).cross(arm).add(this.velocity), lift = Math.max(0, Math.min(deep, 0.25) * 620 - speed.y * 22) * h * share;
        // Tyres roll a little along the car. Everything else only scrapes.
        const grip = Math.min(1, (0.75 * lift) / Math.max(1e-4, Math.hypot(speed.x, speed.z) * share)) * share, change = new THREE.Vector3(-speed.x * grip, lift, -speed.z * grip);
        this.velocity.add(change); v.copy(arm).cross(change).applyQuaternion(q.copy(this.turn).invert()).divide(this.inertia).applyQuaternion(this.turn); this.spin.add(v);
      }
      this.spin.multiplyScalar(1 - 0.5 * h); this.position.addScaledVector(this.velocity, h);
      const a = this.spin.length(); if (a > 1e-5) this.turn.premultiply(q.setFromAxisAngle(v.copy(this.spin).divideScalar(a), a * h)).normalize();
    }
    this.quiet = this.velocity.lengthSq() + this.spin.lengthSq() < 0.05 ? this.quiet + dt : 0;
  }
  matrix(out: THREE.Matrix4): THREE.Matrix4 { return out.makeRotationFromQuaternion(this.turn).setPosition(this.position).multiply(m.makeTranslation(-this.middle.x, -this.middle.y, -this.middle.z)); }
}

/** Every ordinary car in town. They stand in one cheap pool, and move to the live one only while something shoves them. */
export class Parked {
  readonly spots: Spot[] = []; private readonly cells = new Map<number, Spot[]>(); private readonly moving = new Set<Spot>(); private readonly byRow = new Map<number, Spot>();
  private readonly still: Pool; private readonly live: Pool; private readonly stillMarks: Marks; private readonly liveMarks: Marks; private dirty = true; private touched = false;
  private readonly height: (x: number, z: number) => number;
  constructor(still: Pool, live: Pool, stillMarks: Marks, liveMarks: Marks, height: (x: number, z: number) => number) { this.still = still; this.live = live; this.stillMarks = stillMarks; this.liveMarks = liveMarks; this.height = height; }

  fill(library: Library, file: ParkedFile, share: number, keep: (x: number, z: number) => boolean): void {
    const count = Math.floor(file.cars.length * share);
    for (let i = 0; i < count; i++) {
      const [kind, x, z, yaw, seed, mood] = file.cars[i], model = library.models.get(file.models[kind]);
      if (!model || !keep(x, z)) continue;
      const row = this.still.take(model.name); if (row < 0) break;
      const spot: Spot = { row, model, body: new THREE.Matrix4(), loose: null, seed, mood, heat: 0 };
      this.stand(spot, x, z, yaw); this.dress(spot); this.spots.push(spot); this.byRow.set(row, spot); this.index(spot);
    }
  }
  private cell(x: number, z: number): number { return (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096; }
  private index(spot: Spot): void { const k = this.cell(spot.body.elements[12], spot.body.elements[14]), list = this.cells.get(k); if (list) list.push(spot); else this.cells.set(k, [spot]); }
  private unindex(spot: Spot): void { const list = this.cells.get(this.cell(spot.body.elements[12], spot.body.elements[14])), i = list?.indexOf(spot) ?? -1; if (i >= 0) list!.splice(i, 1); }

  /** Sets a car on the slope it stands on. */
  private stand(spot: Spot, x: number, z: number, yaw: number): void {
    const s = Math.sin(yaw), c = Math.cos(yaw), ground = (a: number, b: number): number => this.height(x + a * c + b * s, z - a * s + b * c), { model, mood } = spot;
    const f = ground(0, -1.35), b = ground(0, 1.35), l = ground(-0.75, 0), r = ground(0.75, 0), slope = (d: number, span: number): number => Math.max(-0.35, Math.min(0.35, d / span));
    q.setFromAxisAngle(UP, yaw); q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(slope(f - b, 2.7), 0, slope(r - l, 1.5), 'YXZ')));
    v.set(x, (f + b + l + r) / 4, z);
    if (mood & Mood.roof) { q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0, Math.PI - 0.05))); v.y += model.max.y - 0.1; }
    else if (mood & Mood.side) { q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 - 0.06))); v.y += model.max.x - 0.16; }
    spot.body.compose(v, q, w.set(1, 1, 1));
  }
  /** Colour, age and what has already happened to it. */
  private dress(spot: Spot): void {
    const d = this.still.data, o = spot.row * STILL.width * 4, rnd = random(spot.seed), { model, mood } = spot;
    let pick = rnd() * total, colour = COLOURS[0]; for (const c of COLOURS) { pick -= c[0]; if (pick < 0) { colour = c; break; } }
    const old = /90$|^economy|^estate/.test(model.name) ? 0.45 + rnd() * 0.5 : rnd() * 0.45, looted = !!(mood & Mood.looted), burnt = mood & Mood.burnt ? 0.8 + rnd() * 0.2 : 0, paint = linear(colour[1]).map((c) => c * (0.88 + rnd() * 0.24)) as [number, number, number];
    d.set([...paint, old, ...linear(rnd() < 0.5 ? 0x2a2b2c : colour[1]), old * old * 0.4, rnd() < 0.12 ? 0.35 + rnd() * 0.3 : rnd() * 0.15, 0.25 + rnd() * 0.65, looted && rnd() < 0.15 ? 0.45 : 0, burnt, 0, 0, 0, 0, Math.floor(rnd() * 16), 0, colour[2], model.index * 4 + rnd()], o);
    this.place(spot);
    const parts = new Float32Array(MOST); const door = (name: string, a: number): void => { const p = model.part.get(name); if (p !== undefined) parts[p] = a; };
    if (looted) {
      model.parts.forEach((p, i) => { if (p.kind === 'glass' && rnd() < (burnt ? 1 : 0.4)) parts[i] = rnd() < 0.7 || burnt ? GONE : 0.7; });
      if (rnd() < 0.55) door('doorFL', 0.4 + rnd() * 0.75); if (rnd() < 0.35) door('doorFR', 0.3 + rnd() * 0.8); if (rnd() < 0.3) door('doorRL', 0.3 + rnd() * 0.7);
      if (rnd() < 0.3) door('trunk', 1.0); if (rnd() < 0.22) door('hood', 0.85); if (rnd() < 0.12) door('wheelFL', GONE); if (rnd() < 0.18) door('bumperR', GONE);
    }
    if (mood & Mood.crashed || burnt) { door('bumperF', rnd() < 0.5 ? GONE : 0.12); door('glassWS', burnt ? GONE : 0.8); for (let i = 0; i < 3; i++) d.set([(rnd() - 0.5) * 1.5, 0.5 + rnd() * 0.3, i < 2 ? model.min.z + 0.05 : model.max.z - 0.1, 0.35 + rnd() * 0.35], o + (8 + i) * 4); }
    this.pack(parts, o);
  }
  private pack(parts: Float32Array, o: number): void { this.still.data.set(parts, o + STILL.parts * 4); }
  private place(spot: Spot): void {
    const d = this.still.data, o = (spot.row * STILL.width + 5) * 4, e = spot.body.elements, s = this.still.spheres, k = spot.row * 4;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) d[o + i * 4 + j] = e[i + j * 4];
    v.set(0, spot.model.max.y / 2, (spot.model.min.z + spot.model.max.z) / 2).applyMatrix4(spot.body); s[k] = v.x; s[k + 1] = v.y; s[k + 2] = v.z; s[k + 3] = spot.model.radius; this.dirty = true;
  }

  near(x: number, z: number, radius: number, each: (spot: Spot) => void): void {
    const from = Math.floor((x - radius - 3) / CELL), to = Math.floor((x + radius + 3) / CELL), a = Math.floor((z - radius - 3) / CELL), b = Math.floor((z + radius + 3) / CELL);
    for (let i = from; i <= to; i++) for (let j = a; j <= b; j++) for (const spot of [...this.cells.get((i + 4096) * 8192 + j + 4096) ?? []]) if (Math.hypot(spot.body.elements[12] - x, spot.body.elements[14] - z) < radius + 3) each(spot);
  }
  private row(spot: Spot): [Pool, number, Marks] { return spot.loose ? [this.live, spot.loose.row, this.liveMarks] : [this.still, spot.row, this.stillMarks]; }
  value(spot: Spot, part: number): number { const [pool, row] = this.row(spot); return spot.loose ? pool.data[(row * pool.width + LIVE.parts + part * LIVE.stride + 6) * 4] : pool.data[(row * pool.width + STILL.parts) * 4 + part]; }
  private swings = new WeakMap<Loose, Float32Array>();
  private set(spot: Spot, part: number, value: number): void { if (spot.loose) this.swings.get(spot.loose)![part] = value; else { this.still.data[(spot.row * STILL.width + STILL.parts) * 4 + part] = value; this.dirty = true; } }
  private get(spot: Spot, part: number): number { return spot.loose ? this.swings.get(spot.loose)![part] : this.still.data[(spot.row * STILL.width + STILL.parts) * 4 + part]; }
  crack(spot: Spot, pane: number, amount: number): void { const had = this.get(spot, pane); if (had >= GONE) return; const now = had + amount; this.set(spot, pane, now >= 1 && spot.model.parts[pane].name !== 'glassWS' ? GONE : Math.min(now, 0.98)); }
  dent(spot: Spot, at: THREE.Vector3, radius: number): void {
    const [pool, row] = this.row(spot), most = spot.loose ? LIVE.dents : STILL.dents, o = (row * pool.width + 8) * 4; let slot = 0, least = Infinity;
    for (let i = 0; i < Math.min(most, 4); i++) { const r = pool.data[o + i * 4 + 3], close = r > 0 && Math.hypot(pool.data[o + i * 4] - at.x, pool.data[o + i * 4 + 2] - at.z) < 0.4; if (close) { slot = i; radius = Math.hypot(r, radius * 0.7); break; } if (r < least) { least = r; slot = i; } }
    pool.data.set([at.x, at.y, at.z, Math.min(0.8, radius)], o + slot * 4); if (!spot.loose) { this.dirty = true; }
  }
  mark(spot: Spot, at: THREE.Vector3, normal: THREE.Vector3, arrow: boolean, size: number): void { const [, row, marks] = this.row(spot); (arrow ? marks.arrows : marks.holes).add(row, 0, at, normal, size); }
  boxes(spot: Spot): THREE.Box3[] { return outline(spot.model); }

  /** Wakes a car so that it can be thrown about. */
  shove(spot: Spot, at: THREE.Vector3, change: THREE.Vector3): void {
    if (!spot.loose) {
      const loose = new Loose(spot.model); loose.row = this.live.take(spot.model.name); if (loose.row < 0) return;
      const from = this.still.data, a = spot.row * STILL.width * 4, to = this.live.data, b = loose.row * LIVE.width * 4;
      to.set(from.subarray(a, a + 20), b); to[b + 19] %= 4; to.set([0, 0, 1, 0], b + 20); to.set(from.subarray(a + 32, a + 48), b + LIVE.dents * 4);
      this.swings.set(loose, from.slice(a + STILL.parts * 4, a + STILL.width * 4));
      loose.turn.setFromRotationMatrix(spot.body); loose.position.copy(loose.middle).applyMatrix4(spot.body);
      this.stillMarks.move(spot.row, this.liveMarks, loose.row); this.changed(spot);
      this.still.data[(spot.row * STILL.width + 5) * 4 + 3] = 1e7; this.still.spheres[spot.row * 4 + 3] = -1e6; this.dirty = true; spot.loose = loose; this.moving.add(spot);
    }
    spot.loose.push(at, change);
  }
  private changed(spot: Spot): void { const p = v.setFromMatrixPosition(spot.body); render.staticChanged(new THREE.Box3(p.clone().subScalar(4), p.clone().addScalar(4))); }

  update(dt: number): void {
    for (const spot of this.moving) {
      const loose = spot.loose!; loose.step(Math.min(dt, 0.05), this.height); this.unindex(spot); loose.matrix(spot.body); this.index(spot);
      if (loose.velocity.lengthSq() > 1) this.near(loose.position.x, loose.position.z, 1.6, (other) => {
        if (other === spot || this.moving.has(other) && other.loose!.velocity.lengthSq() > loose.velocity.lengthSq()) return;
        v.setFromMatrixPosition(other.body).sub(loose.position).setY(0); const gap = v.length(); if (gap > 3.4 || gap < 0.01) return; v.divideScalar(gap); const closing = loose.velocity.dot(v); if (closing < 1.2 || gap > 2.1 + Math.abs(v.dot(w.set(0, 0, 1).applyQuaternion(loose.turn))) * 2) return;
        const kick = v.clone().multiplyScalar(closing * 0.5), at = loose.position.clone().addScaledVector(v, gap / 2); loose.push(at, kick.clone().negate()); this.shove(other, at, kick); this.dent(other, at.clone().applyMatrix4(n.copy(other.body).invert()), Math.min(0.6, closing * 0.08));
      });
      this.write(spot);
      if (loose.quiet > 0.6 || loose.position.y < -200) this.settle(spot);
    }
    if (this.dirty) { this.still.texture.needsUpdate = true; this.dirty = false; }
    this.touched = this.moving.size > 0;
  }
  get busy(): boolean { return this.touched; }
  private write(spot: Spot): void {
    const { model, body } = spot, loose = spot.loose!, d = this.live.data, start = loose.row * LIVE.width * 4, swing = this.swings.get(loose)!;
    for (let i = 0; i < model.parts.length; i++) {
      const o = start + (LIVE.parts + i * LIVE.stride) * 4, leader = model.parent[i], own = swing[i], angle = leader >= 0 ? swing[leader] : model.parts[i].kind === 'glass' ? 0 : own, p = model.parts[leader >= 0 ? leader : i];
      n.copy(body); if (angle && angle < GONE) n.multiply(m.makeTranslation(...p.pivot)).multiply(m.makeRotationAxis(v.fromArray(p.axis), angle)).multiply(m.makeTranslation(-p.pivot[0], -p.pivot[1], -p.pivot[2]));
      const e = n.elements; if (!loose.fresh) d.copyWithin(o + 12, o, o + 12);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { d[o + k * 4 + j] = e[k + j * 4]; if (loose.fresh) d[o + 12 + k * 4 + j] = e[k + j * 4]; }
      d[o + 24] = angle >= GONE ? GONE : own; d[o + 25] = 0; d[o + 26] = 1.1; d[o + 27] = -0.9;
    }
    loose.fresh = false; const s = this.live.spheres, k = loose.row * 4; s[k] = loose.position.x; s[k + 1] = loose.position.y; s[k + 2] = loose.position.z; s[k + 3] = model.radius + 0.5;
  }
  /** Back to the cheap pool, wherever and however it came to rest. */
  private settle(spot: Spot): void {
    const loose = spot.loose!, a = spot.row * STILL.width * 4, b = loose.row * LIVE.width * 4;
    this.still.data.set(this.live.data.subarray(b, b + 12), a); this.still.data.set(this.live.data.subarray(b + LIVE.dents * 4, b + LIVE.dents * 4 + 16), a + 32); this.pack(this.swings.get(loose)!, a);
    this.place(spot); this.liveMarks.move(loose.row, this.stillMarks, spot.row); this.live.release(loose.row); this.moving.delete(spot); spot.loose = null; this.changed(spot);
  }
  scorch(spot: Spot, amount: number): void { const [pool, row] = this.row(spot), o = (row * pool.width + 2) * 4 + 3; pool.data[o] = Math.min(1, pool.data[o] + amount); this.dirty = true; }
  breakPart(spot: Spot, name: string): void { const p = spot.model.part.get(name); if (p !== undefined) this.set(spot, p, GONE); }
  openPart(spot: Spot, name: string, angle: number): void { const p = spot.model.part.get(name); if (p !== undefined && this.get(spot, p) < GONE) this.set(spot, p, angle); }
  glass(spot: Spot, at: THREE.Vector3): number { return paneAt(spot.model, at); }
}
const MOST = 40;
export interface ParkedFile { models: string[]; cars: [number, number, number, number, number, number][] }
export async function loadParked(ctx: ClientContext): Promise<ParkedFile | null> { try { return await ctx.assets.json<ParkedFile>('vehicles/parked.json'); } catch { console.warn('No parked cars. Run tools/models/vehicles/parked.py.'); return null; } }
