import * as THREE from 'three/webgpu';
import type { Car, Surroundings } from './car.ts';

/** Seconds a mark stays, and from when on it fades. */
const STAYS = 45, FADES = 25;
/** Metres between two pieces of a mark, and so far over the road that the two never flicker. */
const PIECE = 0.35, OVER = 0.022;
interface End { x: number; y: number; z: number; ax: number; az: number; dark: number; on: boolean }
const p = new THREE.Vector3(), clamp = (v: number): number => Math.max(0, Math.min(1, v));

/** How hard each tyre is dragged over the road, metres a second, front left, front right, rear left, rear right. Cars with tyres know it; the others tell it by their slide and their brakes. */
export class Drags {
  private readonly held = new WeakMap<Car, number>(); private readonly out = [0, 0, 0, 0];
  of(car: Car, dt: number): readonly number[] {
    if (car.tyres) return car.rub;
    const { out } = this, speed = Math.abs(car.speed), slide = Math.abs(car.velocity.dot(p.set(1, 0, 0).applyQuaternion(car.spin))), along = -car.push.dot(car.forward) * Math.sign(car.speed);
    // Wheels lock a quarter of a second after the foot goes down. A blow stops the car too, but is over before that.
    const held = along > 12 && speed > 3 ? Math.min(1, (this.held.get(car) ?? 0) + dt) : 0; this.held.set(car, held);
    const locked = clamp((held - 0.25) * 6) * Math.min(speed, 6);
    // The handbrake holds the rear wheels alone, and at once.
    const hand = car.handbrake && speed > 1.5 ? Math.min(speed, 6) : 0;
    // In an ordinary bend the car moves a metre a second to the side, and that is no slide. With the wheel hard over it pulls more than one and a half
    // times its weight: there the tyres scrub, those outside the most. And the driven ones spin for a moment when it sets off with the foot down.
    const bend = Math.abs(car.across), scrub = speed > 4 ? Math.min(5.6, Math.max(0, bend - 17) * 0.66 + (bend > 17 ? 2.4 : 0)) : 0, outer = car.across > 0 ? 0 : 1, spins = car.occupied && speed < 6 && car.push.dot(car.forward) * Math.sign(car.speed) > 5.5 ? 5.4 - speed * 0.5 : 0;
    out[0] = out[1] = Math.max(locked, slide > 2 ? slide * 0.6 : 0); out[2] = out[3] = Math.max(hand, locked * 0.7, slide > 2 ? slide : 0, spins);
    for (let i = 0; i < 4; i++) out[i] = Math.max(out[i], scrub * (i % 2 === outer ? 1 : 0.5) * (i < 2 ? 0.8 : 1));
    return out;
  }
}
/** Black marks of tyres on a dry road. One draw call for all cars, the oldest pieces go first. */
export class Skids {
  readonly mesh: THREE.Mesh; private readonly most: number; private next = 0; private used = 0; private now = 0; private due = 0;
  private readonly at: THREE.BufferAttribute; private readonly tint: THREE.BufferAttribute; private readonly born: Float32Array; private readonly dark: Float32Array; private readonly ends = new WeakMap<Car, End[]>();
  constructor(low: boolean) {
    this.most = low ? 500 : 1600; const g = new THREE.BufferGeometry(), index = new Uint16Array(this.most * 6), up = new Float32Array(this.most * 12);
    for (let i = 0; i < this.most; i++) index.set([0, 2, 1, 1, 2, 3].map((k) => i * 4 + k), i * 6);
    for (let i = 1; i < up.length; i += 3) up[i] = 1;
    this.at = new THREE.BufferAttribute(new Float32Array(this.most * 12), 3); this.tint = new THREE.BufferAttribute(new Float32Array(this.most * 16), 4); this.at.setUsage(THREE.DynamicDrawUsage); this.tint.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.most * 4; i++) this.tint.setXYZW(i, 0.012, 0.011, 0.01, 0);
    g.setIndex(new THREE.BufferAttribute(index, 1)); g.setAttribute('position', this.at); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setAttribute('color', this.tint);
    this.born = new Float32Array(this.most).fill(-1e9); this.dark = new Float32Array(this.most * 2);
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide }); m.name = 'tyre marks';
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'Tyre marks'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; this.mesh.visible = false;
  }
  /** `rub`: see Drags. */
  follow(car: Car, rub: readonly number[], around: Surroundings, wet: number, soft: boolean): void {
    const wheels = car.spec.wheels; if (wheels.length < 4) return;
    let ends = this.ends.get(car); if (!ends) this.ends.set(car, ends = wheels.map(() => ({ x: 0, y: 0, z: 0, ax: 0, az: 0, dark: 0, on: false })));
    wheels.forEach((hub, i) => {
      const c = hub.center, end = ends[i], drags = rub[(c[2] < 0 ? 0 : 2) + (c[0] < 0 ? 0 : 1)], dark = car.grounded && wet < 0.3 && !soft ? clamp((drags - 2.2) / 4) * 0.62 : 0;
      if (dark < 0.03) { end.on = false; return; }
      p.set(c[0], 0, c[2]).applyMatrix4(car.body); const { x, z } = p, y = around.height(x, z, car.position.y + 0.7) + OVER, dx = x - end.x, dz = z - end.z, far = Math.hypot(dx, dz);
      if (!end.on || far > 4) { Object.assign(end, { x, y, z, ax: 0, az: 0, dark: 0, on: true }); return; }
      if (far < PIECE) return;
      // As broad as the tyre is across the way it is dragged: a car going sideways leaves broad ones.
      const go = Math.abs((dx * car.forward.x + dz * car.forward.z) / far), half = 0.11 + 0.1 * (1 - go), ax = -dz / far * half, az = dx / far * half;
      if (!end.ax && !end.az) { end.ax = ax; end.az = az; }
      const n = this.next, o = n * 4; this.next = (n + 1) % this.most; this.used = Math.max(this.used, n + 1);
      this.at.setXYZ(o, end.x + end.ax, end.y, end.z + end.az); this.at.setXYZ(o + 1, end.x - end.ax, end.y, end.z - end.az); this.at.setXYZ(o + 2, x + ax, y, z + az); this.at.setXYZ(o + 3, x - ax, y, z - az);
      this.dark[n * 2] = end.dark; this.dark[n * 2 + 1] = dark; this.born[n] = this.now; this.shade(n); this.at.needsUpdate = this.tint.needsUpdate = true;
      Object.assign(end, { x, y, z, ax, az, dark });
    });
  }
  private shade(n: number): void { const left = clamp((STAYS - (this.now - this.born[n])) / (STAYS - FADES)), o = n * 4; for (let k = 0; k < 4; k++) this.tint.setW(o + k, this.dark[n * 2 + (k >> 1)] * left); }
  update(dt: number): void {
    this.now += dt; this.due -= dt; this.mesh.visible = this.used > 0;
    // The fade runs twice a second, but the number of strips can change every frame.
    this.mesh.geometry.setDrawRange(0, this.used * 6);
    if (!this.used || this.due > 0) return;
    this.due = 0.5; let old = false, left = false;
    for (let n = 0; n < this.used; n++) { const age = this.now - this.born[n]; if (age < STAYS + 1) left = true; if (age > FADES && age < STAYS + 1) { this.shade(n); old = true; } }
    if (old) this.tint.needsUpdate = true; if (!left) this.used = this.next = 0;
  }
  clear(): void { this.used = this.next = 0; this.born.fill(-1e9); this.mesh.visible = false; }
}
