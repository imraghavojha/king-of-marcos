import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import type { Instances, PlantData } from './data.ts';
import type { Particles } from './particles.ts';
import { girthOf, nearTrunks, type Trunks } from './trunks.ts';
import type { Travels } from '../inside.ts';

const SLOTS = 254;
interface Limb { base: Vec3; mid: Vec3; low: number }
interface TreeState { tree: number; slot: number; stump: number; cut: number; angle: number; speed: number; toward: number; rest: number; falling: boolean; settled: number; loss: number; burnt: number; fire: number; mask: number; knock: number; /** Metres it is pressed into the ground by what slides over it. */ under?: number }
interface Piece { tree: number; slot: number; mask: number; pivot: Vec3; offset: Vec3; velocity: Vec3; angle: number; spin: number; toward: number; floor: number; radius: number; resting: boolean }

/** Everything that can happen to a tree after the match starts. Which one lies the rules decide (shared/trunks.ts, `felled` in the snapshot): here it is only shown. State lives in a small texture the plant shader reads. */
export class Damage {
  readonly slotOf: Uint8Array;
  readonly texture = new THREE.DataTexture(new Float32Array(256 * 4 * 4), 256, 4, THREE.RGBAFormat, THREE.FloatType);
  /** Called when a tree needs its own drawing from now on. */
  onTouched: (tree: number) => void = () => {};
  /** Called as a tree lands: trunk line on the ground, for sound, dust and collision. */
  onFallen: (tree: number, from: Vec3, to: Vec3, radius: number) => void = () => {};
  /** Called when something changed shape, with its centre and reach, so cached shadows can be redrawn. */
  onMoved: (x: number, y: number, z: number, radius: number) => void = () => {};
  /** Makes a light for a burning tree, if the renderer offers lights. */
  lamp: (options: object) => { set(o: object): void; remove(): void } | null = () => null;
  private readonly lamps = new Map<number, { set(o: object): void; remove(): void }>(); private redraw = 0;
  private readonly trees = new Map<number, TreeState>(); private readonly pieces: Piece[] = []; private free: number[] = []; private readonly limbs = new Map<number, Limb[]>(); private hitVehicles = new Map<number, number>();
  private readonly plants: PlantData; private readonly instances: Instances; private readonly trunks: Trunks; private readonly particles: Particles; private readonly ground: (x: number, z: number) => number;

  constructor(plants: PlantData, instances: Instances, trunks: Trunks, particles: Particles, ground: (x: number, z: number) => number) {
    this.plants = plants; this.instances = instances; this.trunks = trunks; this.particles = particles; this.ground = ground;
    this.slotOf = new Uint8Array(instances.trees); for (let i = SLOTS; i > 0; i--) this.free.push(i); this.texture.needsUpdate = true;
  }

  /** Tree damage is local, like bullet holes. No detached pieces or fire carry across a restore. */
  reset(restore: (tree: number, width: number) => void): void {
    for (const lamp of this.lamps.values()) lamp.remove();
    this.lamps.clear();
    for (const tree of this.trees.keys()) {
      const r = this.row(tree);
      this.slotOf[tree] = 0;
      restore(tree, r.wide);
      this.onMoved(r.x, r.y, r.z, r.variant.height * r.tall + 4);
    }
    this.trees.clear();
    this.hitVehicles.clear();
    this.pieces.length = this.free.length = 0;
    for (let i = SLOTS; i > 0; i--) this.free.push(i);
  }

  private row(i: number) { const d = this.instances.data, o = i * 8; return { x: d[o], y: d[o + 1], z: d[o + 2], turn: d[o + 3], wide: d[o + 4], tall: d[o + 5], variant: this.plants.variants[d[o + 7]], index: d[o + 7] }; }

  private limbsOf(variant: number): Limb[] {
    let list = this.limbs.get(variant); if (list) return list; list = Array.from({ length: 32 }, () => ({ base: [0, 0, 0] as Vec3, mid: [0, 0, 0] as Vec3, low: 1e9 })); const count = new Array(32).fill(0);
    const g = this.plants.bark, [start, n] = this.plants.variants[variant].lods[0].bark, index = g.index!.array, pos = g.attributes.position.array, info = g.attributes.info.array;
    for (let k = start; k < start + n; k++) { const q = index[k], l = info[q * 4 + 1], b = list[l]; if (!count[l]) b.base = [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]]; count[l]++; for (let a = 0; a < 3; a++) b.mid[a] += pos[q * 3 + a]; }
    list.forEach((l, i) => { if (count[i]) l.mid = l.mid.map((x) => x / count[i]) as Vec3; else l.low = -1; }); this.limbs.set(variant, list); return list;
  }

  /** A point on the model turned into metres from the trunk base, in world directions. */
  private place(i: number, p: Vec3): Vec3 { const t = this.row(i), c = Math.cos(t.turn), s = Math.sin(t.turn), x = p[0] * t.wide, z = p[2] * t.wide; return [x * c + z * s, p[1] * t.tall, z * c - x * s]; }

  /** Room in the texture that is kept for trees that fall: whatever the rules lay down can always be shown, it needs two places. */
  private get spare() { return Math.max(0, 220 - 2 * this.lies.size); }
  private state(i: number, falls = false): TreeState | null {
    let s = this.trees.get(i); if (s) return s; const slot = falls || this.free.length > this.spare ? this.free.pop() : undefined; if (slot === undefined) return null;
    s = { tree: i, slot, stump: 0, cut: 0, angle: 0, speed: 0, toward: 0, rest: 0, falling: false, settled: 0, loss: 0, burnt: 0, fire: 0, mask: 0, knock: 0 };
    this.trees.set(i, s); this.slotOf[i] = slot; this.onTouched(i); this.write(s); return s;
  }
  private put(slot: number, v: number[]): void { const a = this.texture.image.data as Float32Array; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) a[(r * 256 + slot) * 4 + c] = v[r * 4 + c]; this.texture.needsUpdate = true; }
  private write(s: TreeState): void {
    const lo = s.mask & 0xffff, hi = s.mask >>> 16, r = this.row(s.tree), sink = s.settled * (s.cut - girthOf(r.variant, r.wide, r.tall) * 0.8);
    this.put(s.slot, [s.cut, s.angle, s.toward, 0, lo, hi, s.loss, s.burnt, 0, -sink - (s.under ?? 0), 0, 0, 0, s.cut, 0, s.cut ? Math.max(0, 1 - s.settled) * 0.6 : 1]);
    if (s.stump) this.put(s.stump, [s.cut, 0, 0, 0, 0, 0, 1, s.burnt, 0, 0, 0, 2, 0, 0, 0, 0]);
  }

  /** Visits what must be drawn individually: damaged trees, stumps and broken limbs. */
  forEachDrawn(visit: (tree: number, mode: number, x: number, y: number, z: number, radius: number, slot: number) => void): void {
    for (const s of this.trees.values()) { const r = this.row(s.tree), h = r.variant.boundHeight * r.tall; visit(s.tree, 0, r.x, r.y + h * 0.5 * Math.cos(s.angle), r.z, h * (s.cut ? 1.3 : 0.6) + 4, s.slot); if (s.stump) visit(s.tree, 2, r.x, r.y, r.z, 2, s.stump); }
    for (const p of this.pieces) { const r = this.row(p.tree); visit(p.tree, 1, r.x + p.pivot[0] + p.offset[0], r.y + p.pivot[1] + p.offset[1], r.z + p.pivot[2] + p.offset[2], p.radius, p.slot); }
  }

  /** Knocks a tree over. `toward` is the heading it falls in: 0 is +z, a quarter turn is +x. */
  fell(tree: number, toward: number, cut = 0.35, push = 0.35): void {
    const s = this.state(tree, true); if (!s || s.cut) return; const r = this.row(tree), top = r.variant.height * r.tall;
    s.cut = Math.min(cut, top * 0.4); s.toward = toward; s.speed = push; s.falling = true; s.stump = this.free.pop() ?? 0;
    const reach = top * 0.8, tip = this.ground(r.x + Math.sin(toward) * reach, r.z + Math.cos(toward) * reach) - r.y; s.rest = Math.PI / 2 - Math.atan2(tip - s.cut * 0.2, reach) - 0.06;
    this.particles.chips([r.x, r.y + s.cut, r.z], [Math.sin(toward), 0.6, Math.cos(toward)], 26, girthOf(r.variant, r.wide, r.tall)); this.write(s);
  }

  private readonly lies = new Set<number>(); private seen = false;
  /** Shows exactly what the rules say, two numbers for each: which one, and where it fell in hundredths of a radian. What lay there before anybody looked lies still. */
  show(felled: readonly number[] = []): void {
    if (felled.length !== this.lies.size * 2) for (let k = 0; k < felled.length; k += 2) {
      const i = felled[k]; if (this.lies.has(i)) continue; this.lies.add(i); if (i >= this.instances.trees) continue;
      this.fell(i, felled[k + 1] / 100, 0.35, 1); const s = this.trees.get(i);
      if (s?.cut && !this.seen) { s.angle = s.rest; s.speed = 0; s.falling = false; s.settled = 1; s.knock = 1; this.write(s); }
    }
    this.seen = true;
  }

  /** Breaks limbs off and lets them drop. */
  strip(tree: number, from: Vec3, reach: number, share: number): void {
    const s = this.state(tree); if (!s) return; const r = this.row(tree);
    this.limbsOf(r.index).forEach((l, k) => {
      if (!k || l.low < 0 || s.mask & (1 << k)) return; const mid = this.place(tree, l.mid), d = Math.hypot(r.x + mid[0] - from[0], r.y + mid[1] - from[1], r.z + mid[2] - from[2]); if (d > reach || Math.random() > share * (1.3 - d / reach)) return;
      s.mask |= 1 << k; const slot = this.pieces.length < 90 && this.free.length > this.spare ? this.free.pop() : undefined; if (slot === undefined) return;
      const base = this.place(tree, l.base), out = Math.hypot(mid[0], mid[2]) || 1, away: Vec3 = [mid[0] / out, 0.35, mid[2] / out], kick = 2.5 * (1.4 - d / reach), size = Math.hypot(mid[0] - base[0], mid[1] - base[1], mid[2] - base[2]);
      this.pieces.push({ tree, slot, mask: 1 << k, pivot: mid, offset: [0, 0, 0], velocity: [away[0] * kick, kick * 0.5, away[2] * kick], angle: 0, spin: (Math.random() - 0.3) * 1.6, toward: Math.atan2(mid[0], mid[2]), floor: this.ground(r.x + mid[0], r.z + mid[2]) - r.y + size * 0.28 + 0.1, radius: size * 2 + 2, resting: false });
    });
    s.loss = Math.min(0.92, s.loss + share * 0.5); this.write(s); this.onMoved(r.x, r.y, r.z, r.variant.height * r.tall);
  }

  ignite(tree: number): void { const s = this.state(tree); if (s && !s.fire) s.fire = 0.01; }

  impact(point: Vec3, normal: Vec3, energy: number, wood: boolean): void {
    let done = false;
    nearTrunks(this.trunks, point[0], point[2], 0.3, (i) => {
      if (done || point[1] > this.trunks.data[i * 6 + 1] + this.trunks.data[i * 6 + 4] * 0.6) return; done = true;
      const r = this.row(i), n = Math.min(4 + energy / 260, 22) | 0; this.particles.chips(point, normal, n, 0.06); this.particles.scar(point, normal, 0.05 + Math.min(energy / 60000, 0.09)); this.shake(i, Math.min(2 + energy / 500, 26) | 0); void r;
    }, point[1]);
    if (!done && !wood) this.particles.leaves(point, 0.4, 7, null);
  }

  /** Loosens leaves from the crown of one tree. */
  shake(i: number, count: number): void { const r = this.row(i), h = r.variant.height * r.tall; if (r.variant.name === 'sabal') return; this.particles.leaves([r.x, r.y + h * 0.62, r.z], r.variant.radius * r.wide * 0.75, count, r.variant.name); }

  explosion(at: Vec3, radius: number, fire: boolean): void {
    nearTrunks(this.trunks, at[0], at[2], radius * 1.6, (i, d) => {
      const q = i * 6, t = this.trunks.data, near = Math.max(0, 1 - d / (radius * 1.6)), strips = near > 0.15; this.shake(i, 20 + near * 60);
      if (strips) this.strip(i, at, radius * 1.35, 0.25 + near * 0.6);
      if (fire && near > 0.35) this.ignite(i);
    });
  }

  /** A moving heavy thing touched a tree here: it shakes and loses bark. */
  ram(id: number, at: Vec3, velocity: Vec3, mass: number, halfWidth: number): void {
    const v = Math.hypot(velocity[0], velocity[2]); if (v < 2) return; const now = performance.now();
    nearTrunks(this.trunks, at[0], at[2], halfWidth, (i) => {
      const s = this.trees.get(i); if (s?.cut) return; const key = id * 65536 + i; if (now - (this.hitVehicles.get(key) ?? 0) < 700) return; this.hitVehicles.set(key, now); const t = this.trunks.data, r = t[i * 6 + 3], e = 0.5 * mass * v * v;
      this.shake(i, Math.min(e / 2500, 60) | 0); this.particles.chips([t[i * 6], t[i * 6 + 1] + 0.6, t[i * 6 + 2]], [-velocity[0] / v, 0.3, -velocity[2] / v], 14, r);
    });
  }

  /** A whole room slides over the ground towards its own -z. Trees in its way go down in front of it, those at its corners to the side. What it has long passed lies there already, and what it slides over goes under it: the crowns stood out of its roof. */
  plough({ r, p, low, high }: Travels): void {
    const t = this.trunks.data, half = Math.hypot(high[0], low[2]);
    nearTrunks(this.trunks, p[0], p[2], half + 4, (i) => {
      const q = i * 6, dx = t[q] - p[0], dy = t[q + 1] - p[1], dz = t[q + 2] - p[2], x = r[0] * dx + r[1] * dy + r[2] * dz, y = r[3] * dx + r[4] * dy + r[5] * dz, z = r[6] * dx + r[7] * dy + r[8] * dz;
      if (y > high[1] || y + t[q + 4] < low[1] || x < low[0] - 2.3 || x > high[0] + 2.3 || z < low[2] - 3 || z > high[2]) return;
      const side = x < low[0] || x > high[0], there = this.trees.get(i);
      if (there?.cut) {
        const under = side ? 0 : 6 * Math.max(0, Math.min(1, (z - low[2]) / 4));
        if (under > (there.under ?? 0)) { there.under = under; this.write(there); }
        return;
      }
    });
  }

  update(dt: number, wet: number, wind: number): void {
    this.redraw -= dt; const again = this.redraw <= 0; if (again) this.redraw = 0.12;
    for (const s of this.trees.values()) {
      if (s.falling) {
        const r = this.row(s.tree), top = r.variant.height * r.tall; s.speed += ((1.5 * 9.81) / Math.max(top, 3)) * Math.sin(Math.max(s.angle, 0.05)) * dt * 0.85; s.angle += s.speed * dt;
        if (s.angle >= s.rest) {
          s.angle = s.rest;
          if (s.speed > 0.35) {
            if (!s.knock) this.land(s, top); s.knock++; s.speed *= -0.16;
          } else { s.speed = 0; s.falling = false; }
        }
        this.write(s); if (again || !s.falling) this.onMoved(r.x, r.y, r.z, top + 4);
      } else if (s.cut && s.settled < 1) { s.settled = Math.min(1, s.settled + dt * 1.6); this.write(s); }
      if (s.fire > 0 && s.burnt < 1) {
        const pace = (1 - wet * 0.85) * (0.6 + wind * 0.8); s.fire = Math.min(1, s.fire + dt * 0.08 * pace); s.burnt = Math.min(1, s.burnt + dt * 0.018 * s.fire * pace); s.loss = Math.min(1, s.loss + dt * 0.03 * s.fire * pace); this.write(s);
        const r = this.row(s.tree), limbs = this.limbsOf(r.index), strength = s.fire * (1 - s.burnt * 0.8);
        let lamp = this.lamps.get(s.tree); if (!lamp && this.lamps.size < 12) { lamp = this.lamp({ position: [r.x, r.y + r.variant.height * r.tall * 0.4, r.z], color: 0xff8a3c, candela: 0, radius: 24, flicker: 0.4 }) ?? undefined; if (lamp) this.lamps.set(s.tree, lamp); } if (again) lamp?.set({ candela: 3000 * strength }); if (s.burnt >= 1) { lamp?.remove(); this.lamps.delete(s.tree); } let n = strength * dt * 26;
        while (n > 0) { if (Math.random() < n) { const l = limbs[(Math.random() * 32) | 0]; if (l.low >= 0 && !s.cut) { const a = this.place(s.tree, l.base), b = this.place(s.tree, l.mid), t = Math.random() * 1.3; this.particles.flame([r.x + a[0] + (b[0] - a[0]) * t, r.y + (a[1] + (b[1] - a[1]) * t) * Math.min(1, s.fire * 2.2), r.z + a[2] + (b[2] - a[2]) * t], 0.6 + strength); } } n--; }
      }
    }
    for (const p of this.pieces) if (!p.resting) {
      p.velocity[1] -= 9.81 * dt; for (let a = 0; a < 3; a++) p.offset[a] += p.velocity[a] * dt; p.angle += p.spin * dt; const y = p.pivot[1] + p.offset[1];
      if (y < p.floor) { p.offset[1] = p.floor - p.pivot[1]; if (p.velocity[1] < -1.5) { p.velocity = [p.velocity[0] * 0.4, -p.velocity[1] * 0.18, p.velocity[2] * 0.4]; p.spin *= 0.4; } else p.resting = true; }
      this.put(p.slot, [0, p.angle, p.toward, 0, p.mask & 0xffff, p.mask >>> 16, 0.15, this.trees.get(p.tree)?.burnt ?? 0, ...p.offset, 1, ...p.pivot, 0]);
    }
  }

  private land(s: TreeState, top: number): void {
    const r = this.row(s.tree), dx = Math.sin(s.toward), dz = Math.cos(s.toward), radius = girthOf(r.variant, r.wide, r.tall); s.loss = Math.min(0.9, s.loss + 0.22);
    // Limbs under the trunk are crushed.
    this.limbsOf(r.index).forEach((l, k) => { if (!k || l.low < 0) return; const m = this.place(s.tree, l.mid), side = m[0] * dx + m[2] * dz; if (side > r.variant.radius * r.wide * 0.38 && m[1] > s.cut) s.mask |= 1 << k; });
    for (let k = 1; k <= 6; k++) { const d = (top * k) / 7, x = r.x + dx * d, z = r.z + dz * d, y = this.ground(x, z); this.particles.leaves([x, y + 1, z], 1.6 + r.variant.radius * r.wide * 0.4, 14, r.variant.name); this.particles.dust([x, y + 0.3, z], 1.4); }
    this.onFallen(s.tree, [r.x, r.y + s.cut, r.z], [r.x + dx * top, this.ground(r.x + dx * top, r.z + dz * top) + radius, r.z + dz * top], radius);
  }
}
