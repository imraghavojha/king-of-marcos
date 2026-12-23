import * as THREE from 'three/webgpu';
import { GRAVITY } from '../../shared/constants.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import type { HitReport } from './api.ts';
import type { Car } from './car.ts';
import type { Marks } from './marks.ts';
import type { Parked } from './parked.ts';
import { outline, paneAt, strike } from './shape.ts';

const o = new THREE.Vector3(), d = new THREE.Vector3(), at = new THREE.Vector3(), normal = new THREE.Vector3(), best = new THREE.Vector3(), side = new THREE.Vector3(), t = new THREE.Vector3(), m = new THREE.Matrix4();
type Spot = Parameters<Parameters<Parked['near']>[3]>[0];
interface Flight { at: THREE.Vector3; v: THREE.Vector3; age: number; heavy: boolean }
const PELLETS: Record<string, number> = { pumpShotgun: 7, doubleBarrel: 9, autoShotgun: 6 }, SILENT = new Set(['knife', 'poleaxe', 'grenade', 'dynamite', 'propane', 'firework', 'grenadeLauncher']);

/** Turns shots, arrows, blasts and crashes into lasting harm on every vehicle, driven or parked. */
export class Impacts {
  private readonly cars: Map<number, Car>; private readonly parked: Parked; private readonly marks: Marks; private readonly flights: Flight[] = []; private readonly boxes = new Map<Car, THREE.Box3[]>(); private readonly speeds = new WeakMap<Car, THREE.Vector3>();
  constructor(cars: Map<number, Car>, parked: Parked, marks: Marks) { this.cars = cars; this.parked = parked; this.marks = marks; }
  private shape(car: Car): THREE.Box3[] { let b = this.boxes.get(car); if (!b) this.boxes.set(car, b = outline(car.model)); return b; }

  /** Follows a line and marks the first vehicle on it. */
  private trace(origin: THREE.Vector3, way: THREE.Vector3, reach: number, energy: number, arrow: boolean): boolean {
    let near = reach, car: Car | null = null, spot: Spot | null = null;
    for (const c of this.cars.values()) { if (t.copy(c.position).sub(origin).length() > reach + 8) continue; const far = strike(this.shape(c), c.body, origin, way, at, normal); if (far < near && far > 0.4) { near = far; car = c; best.copy(at); side.copy(normal); } }
    const steps = Math.ceil(Math.min(near, 90) / 14), seen = new Set<Spot>();
    for (let i = 0; i <= steps; i++) this.parked.near(origin.x + way.x * i * 14, origin.z + way.z * i * 14, 8, (s) => { if (seen.has(s)) return; seen.add(s); const far = strike(this.parked.boxes(s), s.body, origin, way, at, normal); if (far < near && far > 0.4) { near = far; car = null; spot = s; best.copy(at); side.copy(normal); } });
    if (car) this.wound(car, best, side, way, energy, arrow); else if (spot) this.scar(spot, best, side, way, energy, arrow);
    return !!(car || spot);
  }
  private wound(car: Car, point: THREE.Vector3, face: THREE.Vector3, way: THREE.Vector3, energy: number, arrow: boolean): void {
    const pane = paneAt(car.model, point);
    if (pane >= 0) { car.crack(pane, 0.22 + energy / 9000, point); if (!arrow && car.model.parts[pane].name !== 'glassWS') return; }
    const local = t.copy(way).transformDirection(m.copy(car.body).invert());
    if (arrow) this.marks.arrows.add(car.row, 0, point, local.negate(), 0.5); else { this.marks.holes.add(car.row, 0, point, face, 0.03 + Math.min(0.03, energy / 110000)); if (energy > 2500) car.dent(point, 0.16); }
    car.spec.wheels.forEach((w, i) => { if (Math.hypot(point.y - w.center[1], point.z - w.center[2]) < w.radius && point.x * w.center[0] > 0 && point.y < w.radius * 1.7) car.puncture(i); });
  }
  private scar(spot: Spot, point: THREE.Vector3, face: THREE.Vector3, way: THREE.Vector3, energy: number, arrow: boolean): void {
    const pane = this.parked.glass(spot, point);
    if (pane >= 0) { this.parked.crack(spot, pane, 0.3 + energy / 9000); if (!arrow && spot.model.parts[pane].name !== 'glassWS') return; }
    const local = t.copy(way).transformDirection(m.copy(spot.body).invert());
    this.parked.mark(spot, point, arrow ? local.negate() : face, arrow, arrow ? 0.5 : 0.03 + Math.min(0.03, energy / 110000));
  }

  report(r: HitReport): void {
    if (r.kind === 'blast') { this.blast(r.point, Math.sqrt(r.energy) / 40 + 2); return; }
    d.fromArray(r.direction).normalize(); this.trace(o.fromArray(r.point).addScaledVector(d, -1), d, 2.5, r.energy, r.kind === 'arrow');
  }

  events(events: SimEvent[], reach: (origin: Vec3, way: Vec3) => number): void {
    for (const e of events) {
      if (e.type === 'shot' && !SILENT.has(e.weapon)) {
        const many = PELLETS[e.weapon] ?? 1, big = e.weapon === 'fiftyCal' ? 16000 : /Rifle|lever|belt/.test(e.weapon) ? 3500 : many > 1 ? 350 : 700;
        o.fromArray(e.origin); const far = Math.min(120, reach(e.origin, e.direction));
        for (let i = 0; i < many; i++) { d.fromArray(e.direction); if (many > 1) d.add(t.set(Math.sin(e.seed + i * 7.1), Math.sin(e.seed * 1.7 + i * 3.3), Math.sin(e.seed * 2.3 + i * 5.7)).multiplyScalar(0.045)); this.trace(o, d.normalize(), far, big, e.weapon === 'crossbow'); }
      } else if (e.type === 'projectile' && (e.kind === 'arrow' || e.kind === 'bolt') && this.flights.length < 220) this.flights.push({ at: new THREE.Vector3(...e.origin), v: new THREE.Vector3(...e.velocity), age: 0, heavy: e.kind === 'bolt' });
      else if (e.type === 'explosion') this.blast(e.position, e.radius);
      else if (e.type === 'soldierDeath' && e.cause === 'vehicle') { for (const c of this.cars.values()) if (Math.hypot(c.position.x - e.position[0], c.position.z - e.position[2]) < 5.5) { c.blood = Math.min(0.95, c.blood + 0.11); at.fromArray(e.position); at.y += 0.75; c.toLocal(at); at.x = THREE.MathUtils.clamp(at.x, -0.8, 0.8); at.y = THREE.MathUtils.clamp(at.y, 0.5, 0.85); at.z = c.model.min.z + 0.06; c.dent(at, 0.24 + Math.random() * 0.12); if (Math.random() < 0.25) c.crack(c.part('glassWS'), 0.2, at.set(at.x * 0.7, 1.3, c.model.min.z * 0.4)); } }
    }
  }
  private blast([x, y, z]: Vec3, radius: number): void {
    const reach = radius + 2.5;
    for (const c of this.cars.values()) {
      const far = Math.hypot(c.position.x - x, c.position.z - z); if (far > reach) continue; const force = 1 - far / reach;
      at.set(x, y, z); c.toLocal(at); at.x = THREE.MathUtils.clamp(at.x, -0.85, 0.85); at.y = THREE.MathUtils.clamp(at.y, 0.45, 1.1); at.z = THREE.MathUtils.clamp(at.z, c.model.min.z + 0.1, c.model.max.z - 0.1); c.dent(at, 0.35 + force * 0.45);
      c.model.parts.forEach((p, i) => { if (p.kind === 'glass' && Math.random() < 0.35 + force) c.crack(i, 0.4 + force, t.fromArray(p.pivot).clone()); });
      if (force > 0.6) { const list = ['bumperF', 'bumperR', 'fenderFL', 'fenderFR', 'hood', 'trunk']; c.lose(c.part(list[Math.floor(Math.random() * list.length)])); }
    }
    this.parked.near(x, z, reach, (s) => {
      const p = new THREE.Vector3().setFromMatrixPosition(s.body), far = Math.hypot(p.x - x, p.z - z), force = Math.max(0, 1 - far / (reach + 2)); if (force <= 0.05) return;
      const local = new THREE.Vector3(x, y, z).applyMatrix4(m.copy(s.body).invert()); local.set(THREE.MathUtils.clamp(local.x, -0.85, 0.85), THREE.MathUtils.clamp(local.y, 0.45, 1.1), THREE.MathUtils.clamp(local.z, s.model.min.z + 0.1, s.model.max.z - 0.1));
      this.parked.dent(s, local, 0.3 + force * 0.5); s.model.parts.forEach((part, i) => { if (part.kind === 'glass' && Math.random() < 0.3 + force) this.parked.crack(s, i, 0.5 + force); });
      if (force > 0.45) { this.parked.scorch(s, force * 0.6); if (Math.random() < 0.6) this.parked.breakPart(s, ['bumperF', 'bumperR', 'doorFL', 'hood'][Math.floor(Math.random() * 4)]); }
      if (force > 0.2) { const away = p.clone().sub(t.set(x, y - 0.8, z)).normalize().multiplyScalar(force * force * 9 * (1200 / (1200 + 250 * s.model.max.y))); away.y = Math.min(6, away.y + force * 3.2); this.parked.shove(s, local.applyMatrix4(s.body), away); }
    });
  }

  /** Moving vehicles run into parked ones; arrows in the air reach whatever is in the way. */
  update(dt: number, ground: (x: number, z: number) => number): void {
    for (const c of this.cars.values()) {
      const last = this.speeds.get(c), speed = c.velocity.length();
      if (last && c.kind !== 'glassBoat') {
        const lost = last.length() - speed;
        // The simulation stops dead against a wall. That is a crash.
        if (lost > 4.5) { const front = last.dot(c.forward) > 0; at.set((Math.random() - 0.5) * 1.1, 0.62, front ? c.model.min.z + 0.05 : c.model.max.z - 0.05); c.dent(at, Math.min(0.75, lost * 0.045)); if (lost > 9) { c.lose(Math.random() < 0.5 ? c.part(front ? 'bumperF' : 'bumperR') : -1); c.crack(c.part('glassWS'), 0.5, at.set(0.2, 1.3, c.model.min.z * 0.35)); } }
        last.copy(c.velocity);
      } else this.speeds.set(c, c.velocity.clone());
      if (speed > 0.8) this.parked.near(c.position.x, c.position.z, c.model.radius, (s) => this.bump(c, s, speed));
    }
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i], step = f.v.length() * dt; f.age += dt; o.copy(f.at); d.copy(f.v).normalize();
      if (this.trace(o, d, step, f.heavy ? 1500 : 150, true) || f.age > 6 || f.at.y < ground(f.at.x, f.at.z) - 0.2) { this.flights.splice(i, 1); continue; }
      f.at.addScaledVector(f.v, dt); f.v.y += GRAVITY * dt;
    }
  }
  private bump(c: Car, s: Spot, speed: number): void {
    // Two boxes seen from above. The way out is along the axis where they overlap least.
    const a = c.body.elements, b = s.body.elements, dx = b[12] - a[12], dz = b[14] - a[14], half = (model: Car['model']): [number, number, number] => [model.max.x - 0.1, (model.max.z - model.min.z) / 2, (model.max.z + model.min.z) / 2], [aw, al, ac] = half(c.model), [bw, bl, bc] = half(s.model);
    const cx = dx + b[8] * bc - a[8] * ac, cz = dz + b[10] * bc - a[10] * ac; if (Math.abs(b[13] - a[13]) > 2) return;
    let least = Infinity, nx = 0, nz = 0;
    for (const [x, z] of [[a[0], a[2]], [a[8], a[10]], [b[0], b[2]], [b[8], b[10]]]) {
      const l = Math.hypot(x, z) || 1, ux = x / l, uz = z / l, reach = Math.abs(a[0] * ux + a[2] * uz) * aw + Math.abs(a[8] * ux + a[10] * uz) * al + Math.abs(b[0] * ux + b[2] * uz) * bw + Math.abs(b[8] * ux + b[10] * uz) * bl, gap = cx * ux + cz * uz, over = reach - Math.abs(gap);
      if (over <= 0) return; if (over < least) { least = over; const sign = gap < 0 ? -1 : 1; nx = ux * sign; nz = uz * sign; }
    }
    const own = s.loose?.velocity, closing = (c.velocity.x - (own?.x ?? 0)) * nx + (c.velocity.z - (own?.z ?? 0)) * nz;
    const contact = new THREE.Vector3(b[12] - nx * Math.min(bw, 1), b[13] + 0.55, b[14] - nz * Math.min(bl, 1.6)).addScaledVector(t.set(c.position.x - b[12], 0, c.position.z - b[14]), 0.35);
    if (closing > 0.3) {
      const heavy = c.spec.mass / (c.spec.mass + s.model.max.y * 900); this.parked.shove(s, contact, new THREE.Vector3(nx, 0.1, nz).multiplyScalar(closing * (0.55 + heavy * 0.6)));
      if (closing > 2.5) {
        at.copy(contact).applyMatrix4(m.copy(s.body).invert()); at.set(THREE.MathUtils.clamp(at.x, -0.88, 0.88), 0.6, THREE.MathUtils.clamp(at.z, s.model.min.z + 0.06, s.model.max.z - 0.06)); this.parked.dent(s, at, Math.min(0.75, 0.16 + closing * 0.035));
        at.copy(contact); c.toLocal(at); at.set(THREE.MathUtils.clamp(at.x, -0.85, 0.85), 0.62, THREE.MathUtils.clamp(at.z, c.model.min.z + 0.05, c.model.max.z - 0.05)); c.dent(at, Math.min(0.6, 0.1 + closing * 0.022));
        s.model.parts.forEach((p, i) => { if (p.kind === 'glass' && Math.random() < closing * 0.03) this.parked.crack(s, i, 0.4 + closing * 0.04); });
        if (closing > 8 && Math.random() < 0.5) this.parked.breakPart(s, Math.random() < 0.5 ? 'bumperF' : 'bumperR');
      }
    }
    if (s.loose) { s.loose.position.x += nx * least * 0.7; s.loose.position.z += nz * least * 0.7; s.loose.quiet = 0; }
    void speed;
  }
  clear(): void { this.flights.length = 0; }
}
