import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { Build, material, rand } from './build.ts';
import { BURNT, PARTS, WHEELS, wheel } from './recipe.ts';

type Fine = 0 | 1 | 2;
const kept = new Map<string, T.BufferGeometry>();
function shape(key: string, fine: Fine, draw: (b: Build) => void) {
  const id = key + fine; let g = kept.get(id);
  if (!g) { const b = new Build(fine); draw(b); g = b.bake(); kept.set(id, g); }
  return g;
}
const burn = (b: Build) => { for (const [at, r] of BURNT) b.scorch(at, r); };
const part = (name: string, fine: Fine) => shape(name, fine, (b) => { PARTS[name](b); burn(b); });
/** All of it in one piece, for a tower that is far enough away. */
const whole = (fine: 1 | 2) => shape('whole', fine, (b) => { for (const draw of Object.values(PARTS)) draw(b); burn(b); });
let paint: T.MeshStandardNodeMaterial | undefined;
export const skin = () => (paint ??= material());

/** Seconds into its fall at which something lets go by itself. The rest comes apart when it hits the road. */
const EARLY: Record<string, number> = { bridgeTip: 6.2, chainL: 6.3, chainR: 6.5, back: 7.4, roof: 8.2, headSides: 9 };
export const LANDS = 9.8;
interface Loose { at: number; from: T.Matrix4; middle: T.Vector3; go: T.Vector3; axis: T.Vector3; spin: number; floor: number; end: number; flat: T.Quaternion; thin: number }

export interface Motion {
  /** Where it is, and where it was or will be at a second of its fall. */
  now: T.Matrix4; at(second: number, out: T.Matrix4): T.Matrix4;
  /** Seconds into its fall, below 0 while it stands. */
  fall: number;
  /** Seconds it has hung still in the middle of its fall. What had come loose before goes on falling meanwhile. */
  hung?: number;
  /** Metres it has rolled. */
  rolled: number;
  floor(x: number, z: number): number;
  /** Other seconds than EARLY for some of its parts. */
  early?: Record<string, number>;
  /** Nothing comes to rest further west than this between these two z: somebody stands there, and he would stand in it. */
  clear?: { west: number; from: number; to: number };
}

/** One siege tower. Near the eye it is a dozen parts, each of which can go its own way; further off a single mesh. */
export class SiegeTower {
  readonly group = new T.Group(); private readonly near = new T.Group(); private readonly parts: { name: string; mesh: T.Mesh; middle: T.Vector3 }[] = []; private readonly wheels: T.Mesh[] = [];
  private readonly mid: T.Mesh; private readonly far: T.Mesh; private readonly bits: T.InstancedMesh | null; private readonly rags: T.InstancedMesh | null;
  private readonly loose = new Map<string, Loose>(); private readonly seed: number;
  private readonly m = new T.Matrix4(); private readonly n = new T.Matrix4(); private readonly q = new T.Quaternion(); private readonly r = new T.Quaternion(); private readonly v = new T.Vector3(); private readonly w = new T.Vector3(); private readonly one = new T.Vector3(1, 1, 1);
  constructor(scene: T.Scene | T.Object3D, { seed = 1, breaks = true, tier = 'high' }: { seed?: number; breaks?: boolean; tier?: string } = {}) {
    this.seed = seed;
    const mesh = (g: T.BufferGeometry, name: string) => { const o = new T.Mesh(g, skin()); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.name = 'siege/' + name; return o; };
    this.mid = mesh(whole(tier === 'low' ? 2 : 1), 'mid'); this.far = mesh(whole(2), 'far'); this.group.add(this.mid, this.far);
    this.bits = this.rags = null;
    if (breaks) {
      const fine: Fine = tier === 'low' ? 1 : 0;
      for (const name of Object.keys(PARTS)) { const o = mesh(part(name, fine), name), middle = new T.Vector3(); o.geometry.computeBoundingBox(); o.geometry.boundingBox!.getCenter(middle); this.parts.push({ name, mesh: o, middle }); this.near.add(o); }
      for (let i = 0; i < 4; i++) { const o = mesh(shape('wheel', fine, wheel), 'wheel' + i); this.wheels.push(o); this.near.add(o); }
      // Splinters and rags that nobody could tell apart before.
      const many = (g: T.BufferGeometry, count: number, name: string) => { const o = new T.InstancedMesh(g, skin(), count); o.castShadow = true; o.frustumCulled = false; o.visible = false; o.name = 'siege/' + name; this.group.add(o); return o; };
      this.bits = many(shape('plank', 1, (b) => b.beam('wood', 0x5a4029, [-0.8, 0, 0], [0.8, 0, 0], 0.22, 0.05, 0, 0.3)), tier === 'low' ? 40 : 150, 'splinters');
      this.rags = many(shape('rag', 1, (b) => b.sheet('hide', 0x5b2c1a, [0, 0, 0], [1, 0, 0], [0, 0, 1], 1.5, 1.7, 5, { nails: false, curl: 0.3, ragged: 0.2, sway: 0 })), tier === 'low' ? 8 : 26, 'rags');
    }
    this.group.add(this.near); this.group.name = 'Siege tower'; this.group.visible = false; scene.add(this.group);
  }
  reset() { this.loose.clear(); this.shoved?.fill(0); this.pushed.clear(); }
  /** How far fire has eaten it, and how far it has gone out again, 0 to 1. Splinters and scraps are charred, not gone. */
  burn(level: number, cool = 0) {
    for (const o of [this.mid, this.far, ...this.parts.map((p) => p.mesh), ...this.wheels]) { o.userData.burn = level; o.userData.cool = cool; }
    if (this.bits) { this.bits.userData.burn = level * 0.34; this.bits.userData.cool = Math.min(1, cool * 1.6); } if (this.rags) { this.rags.userData.burn = level * 0.07; this.rags.userData.cool = cool; }
  }
  /** Where a point of a part is now, on the tower or under it. */
  where(name: string, at: Vec3): Vec3 { const p = this.near.visible ? this.parts.find((q) => q.name === name) : undefined; return point(p ? p.mesh.matrix : this.mid.visible ? this.mid.matrix : this.far.matrix, at); }
  private readonly pushed = new Map<string, T.Vector3>(); private shoved: Float32Array | null = null;
  /** Something heavy drives through what is left of it. Calls back with every place where it has just hit something. */
  drive(cars: readonly { at: Vec3; yaw: number; half: [number, number] }[], dt: number, hit: (at: Vec3, big: boolean) => void) {
    if (!cars.length || !this.loose.size) return;
    const aside = (x: number, z: number, r: number): [number, number] | null => {
      for (const { at, yaw, half } of cars) {
        const dx = x - at[0], dz = z - at[2], c = Math.cos(yaw), s = Math.sin(yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, w = half[0] + r; if (Math.abs(lx) > w || Math.abs(lz) > half[1] + r) continue;
        // Out to the side it already is on, and a little along with the bumper.
        const out = Math.min(w - Math.abs(lx), dt * 9) * (lx < 0 ? -1 : 1), on = -dt * 1.6; return [out * c + on * s, -out * s + on * c];
      }
      return null;
    };
    for (const { name, mesh, middle } of this.parts) {
      const l = this.loose.get(name); if (!l || name === 'shot') continue;
      const c = this.v.copy(middle).applyMatrix4(mesh.matrix), by = aside(c.x, c.z, Math.min(1.7, 0.4 + l.thin * 0.5)); if (!by) continue;
      let p = this.pushed.get(name); if (!p) { this.pushed.set(name, (p = new T.Vector3())); hit([c.x, c.y, c.z], true); } p.x += by[0]; p.z += by[1];
    }
    if (!this.bits) return; this.shoved ??= new Float32Array((this.bits.count + (this.rags?.count ?? 0)) * 2); let n = 0;
    for (const set of [this.bits, this.rags]) { if (!set) continue; for (let i = 0; i < set.count; i++, n++) { set.getMatrixAt(i, this.n); const by = aside(this.n.elements[12], this.n.elements[14], 0.3); if (!by) continue; if (!this.shoved[n * 2] && !this.shoved[n * 2 + 1]) hit([this.n.elements[12], this.n.elements[13], this.n.elements[14]], false); this.shoved[n * 2] += by[0]; this.shoved[n * 2 + 1] += by[1]; } }
  }
  /** Everything follows from where it is and how far it has fallen, so a player who comes late sees the same wreck. */
  update(motion: Motion | null, eye: T.Vector3) {
    this.group.visible = !!motion;
    if (!motion) return void this.loose.clear();
    const { now, fall } = motion, d = Math.hypot(now.elements[12] - eye.x, now.elements[13] + 9 - eye.y, now.elements[14] - eye.z), close = !!this.parts.length && (d < 48 || fall > EARLY.bridgeTip - 0.1);
    this.near.visible = close; this.mid.visible = !close && d < 130; this.far.visible = !close && d >= 130;
    if (!close) { const o = this.mid.visible ? this.mid : this.far; o.matrix.copy(now); o.matrixWorldNeedsUpdate = true; if (fall < 0) this.loose.clear(); this.drop(motion); return; }
    if (fall < 0) this.loose.clear();
    for (const [i, { name, mesh, middle }] of this.parts.entries()) this.set(mesh, name, middle, null, motion, i);
    for (const [i, mesh] of this.wheels.entries()) {
      const at = WHEELS[i].at; this.n.makeRotationX(motion.rolled / WHEELS[i].r).setPosition(...at);
      this.set(mesh, 'wheel' + i, this.v.set(...at).clone(), this.n.clone(), motion, 20 + i);
    }
    this.drop(motion);
  }
  private set(mesh: T.Mesh, name: string, middle: T.Vector3, own: T.Matrix4 | null, motion: Motion, i: number) {
    const lets = motion.early?.[name] ?? EARLY[name] ?? LANDS - 0.02;
    // Arrows and lanterns are one piece with nothing between them. When the wood they were in is gone they are gone too, or they hang in the air above it.
    if (name === 'shot') mesh.visible = motion.fall < lets;
    if (motion.fall < lets) { mesh.matrix.copy(motion.now); if (own) mesh.matrix.multiply(own); mesh.matrixWorldNeedsUpdate = true; return; }
    let l = this.loose.get(name); if (!l) this.loose.set(name, (l = this.free(name, middle, lets, motion, i, mesh)));
    this.fly(l, motion.fall - lets, mesh.matrix); const by = this.pushed.get(name); if (by) { mesh.matrix.elements[12] += by.x; mesh.matrix.elements[14] += by.z; } if (own) mesh.matrix.multiply(this.m.makeTranslation(...WHEELS[i - 20].at)); mesh.matrixWorldNeedsUpdate = true;
  }
  /** What a part does from the moment it lets go: the speed it had, a push outwards, a fall, a short slide, and it lies flat. */
  private free(name: string, middle: T.Vector3, lets: number, motion: Motion, i: number, mesh: T.Mesh): Loose {
    const r = rand(this.seed * 101 + i * 13 + 7), from = motion.at(lets, new T.Matrix4()), before = motion.at(lets - 0.08, new T.Matrix4()), c = middle.clone().applyMatrix4(from), go = c.clone().sub(middle.clone().applyMatrix4(before)).divideScalar(0.08).multiplyScalar(0.55);
    go.x += (r() - 0.5) * 3.4; go.y = Math.max(go.y, -4) + r() * 2.6; go.z += (r() - 0.5) * 3.4;
    const { boundingBox: box } = mesh.geometry, size = box ? box.getSize(new T.Vector3()) : new T.Vector3(1, 1, 1), thin = Math.min(size.x, size.y, size.z), axisOf = size.x === thin ? new T.Vector3(1, 0, 0) : size.y === thin ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1);
    const q0 = new T.Quaternion().setFromRotationMatrix(from), up = axisOf.clone().applyQuaternion(q0), to = new T.Vector3((r() - 0.5) * 0.22, up.y < 0 ? -1 : 1, (r() - 0.5) * 0.22).normalize(), flat = new T.Quaternion().setFromUnitVectors(up, to).multiply(q0);
    const rest = () => { const guess = 0.55, floor = motion.floor(c.x + go.x * guess, c.z + go.z * guess) + Math.min(1.1, thin * 0.34) + 0.1, h = Math.max(0, c.y - floor); return { floor, end: (go.y + Math.sqrt(Math.max(0, go.y * go.y + 19.6 * h))) / 9.8 }; };
    let { floor, end } = rest();
    if (motion.clear && box) {
      const { west, from: a, to: b } = motion.clear, p = new T.Vector3(); let x0 = Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < 8; k++) { p.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).sub(middle).applyQuaternion(flat); x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      const t = end + 0.2, z = c.z + go.z * t, over = west - (c.x + go.x * t + x0);
      if (over > 0 && z + z1 > a && z + z0 < b) { go.x += over / Math.max(0.35, t); ({ floor, end } = rest()); }
    }
    return { at: lets, from, middle: middle.clone(), go, axis: new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), spin: (r() - 0.5) * 2.2, floor, end, flat, thin };
  }
  private fly(l: Loose, t: number, out: T.Matrix4) {
    const air = Math.min(t, l.end), slid = t > l.end ? (1 - Math.exp(-(t - l.end) * 3.4)) * 0.2 : 0, c = this.v.copy(l.middle).applyMatrix4(l.from);
    c.x += l.go.x * (air + slid); c.z += l.go.z * (air + slid); c.y = t < l.end ? c.y + l.go.y * air - 4.9 * air * air : l.floor + 0.12 * Math.max(0, 1 - (t - l.end) * 2.5) * Math.abs(Math.sin((t - l.end) * 9));
    this.q.setFromRotationMatrix(l.from); this.r.setFromAxisAngle(l.axis, l.spin * air); this.q.premultiply(this.r);
    const k = Math.min(1, Math.max(0, (t - l.end * 0.55) / (l.end * 0.45 + 0.35))); this.q.slerp(l.flat, k * k * (3 - 2 * k));
    out.compose(c, this.q, this.one).multiply(this.m.makeTranslation(-l.middle.x, -l.middle.y, -l.middle.z));
  }
  /** Splinters: a few with every crack, most of them when it lands. */
  private drop(motion: Motion) {
    for (const [k, set] of [this.bits, this.rags].entries()) {
      if (!set) continue;
      set.visible = motion.fall > 3.3; if (!set.visible) continue;
      const r = rand(this.seed * 7 + 31 + k * 5);
      for (let i = 0; i < set.count; i++) {
        const u = i / set.count, lets = u < 0.1 ? 3.4 : u < 0.24 ? 6.2 : u < 0.34 ? 8.2 : LANDS - 0.05 + 0.12 * r(), x = (r() - 0.5) * 5, y = lets < LANDS - 0.2 ? 11 + 7 * r() : 1 + 18 * r(), z = lets === 6.2 ? -5 - 6 * r() : (r() - 0.5) * 5.6, a = r() * 6.283, out = 1.5 + r() * 5.5, high = 1 + r() * (k ? 2 : lets > 9 ? 7 : 3), turn = r() * 6.283, spin = (r() - 0.5) * 14, t = motion.fall - lets + (lets < 4.8 ? (motion.hung ?? 0) : 0), size = k ? 0.6 + r() * 0.9 : 0.45 + r() * 1.2;
        if (t < 0) { set.setMatrixAt(i, this.m.makeScale(0, 0, 0)); continue; }
        const c = this.v.set(x, y, z).applyMatrix4(motion.at(Math.min(lets, LANDS), this.n)), drag = k ? 0.45 : 0.12, fallen = k ? 3.4 : 4.9;
        const long = (on: number) => (high + Math.sqrt(high * high + 4 * fallen * Math.max(0, c.y - on))) / (2 * fallen), far = (time: number) => (1 - Math.exp(-drag * time)) / drag;
        // The ground where it comes down, not where it set out: beyond the edge of a roof nothing lies at the height of the roof.
        const land = (on: number) => { const d = out * far(long(on)); return motion.floor(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d); };
        const floor = this.ground(i + k * 1000, () => { const low = land(motion.now.elements[13]); return Math.min(low, land(low)); }) + 0.05 + 0.02 * (i % 4), end = long(floor), air = Math.min(t, end), go = far(air) + (t > end ? 0.12 : 0);
        c.x += Math.cos(a) * out * go; c.z += Math.sin(a) * out * go; if (this.shoved) { const s = (i + k * (this.bits?.count ?? 0)) * 2; c.x += this.shoved[s]; c.z += this.shoved[s + 1]; } c.y = t < end ? c.y + high * air - fallen * air * air : floor;
        // In the air it turns about everything, on the ground it lies.
        const left = t < end ? 1 : 0; this.q.setFromAxisAngle(this.w.set(0, 1, 0), turn + spin * 0.2 * air); this.r.setFromAxisAngle(this.w.set(0.7, 0.1, 0.7).normalize(), left * spin * (end - air)); this.q.multiply(this.r);
        set.setMatrixAt(i, this.m.compose(c, this.q, this.w.set(size, k ? size : 1, 0.7 + size * 0.4)));
      }
      set.instanceMatrix.needsUpdate = true;
    }
  }
  private readonly floors = new Map<number, number>();
  private ground(i: number, find: () => number) { let y = this.floors.get(i); if (y === undefined) this.floors.set(i, (y = find())); return y; }
  dispose() { this.group.removeFromParent(); this.bits?.dispose(); this.rags?.dispose(); }
}
export const point = (m: T.Matrix4, [x, y, z]: Vec3): Vec3 => { const e = m.elements; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
