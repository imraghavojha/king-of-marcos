import * as THREE from 'three/webgpu';
import { render, type LocalLight } from '../render/api.ts';
import type { Car, Surroundings } from './car.ts';
import type { Blaze, Puffs } from './puffs.ts';
import { Drags, Skids } from './skids.ts';

const p = new THREE.Vector3(), v = new THREE.Vector3(), way = new THREE.Vector3();
const jitter = (n: number): number => (Math.random() - 0.5) * n;
interface Beams { front: LocalLight; back: LocalLight }

/** What a running, skidding or burning vehicle gives off, and the light of its lamps. */
export class Trail {
  private readonly beams = new Map<Car, Beams>(); private readonly due = new WeakMap<Car, number[]>(); private readonly puffs: Puffs; private readonly blaze: Blaze;
  private readonly drags = new Drags(); /** Black marks on the road. */ readonly skids: Skids; /** Is the ground soft here? Grass takes no rubber and gives no smoke. */ soft: (x: number, z: number) => boolean = () => false;
  constructor(puffs: Puffs, blaze: Blaze, low = false) { this.puffs = puffs; this.blaze = blaze; this.skids = new Skids(low); }
  drop(car: Car): void { const b = this.beams.get(car); if (b) { b.front.remove(); b.back.remove(); this.beams.delete(car); } }

  update(car: Car, dt: number, around: Surroundings, wet: number, eye: THREE.Vector3): void {
    this.lamps(car, around);
    if (car.position.distanceToSquared(eye) > 110 * 110) return;
    let due = this.due.get(car); if (!due) this.due.set(car, due = [0, 0, 0, 0]);
    /** True as often as `rate` per second. */
    const now = (i: number, rate: number): boolean => { due[i] += dt * rate; if (due[i] < 1) return false; due[i] %= 1; return true; };
    const speed = Math.abs(car.speed), { puffs } = this;
    if (car.kind === 'glassBoat') { this.wash(car, now, speed); return; }
    // A crash: dust off the wall and the wings, at full speed higher than the car and gone after a second, as in GTA IV.
    if (car.crash > 0.12) {
      const hard = car.crash, end = car.struck <= 0 ? car.model.min.z : car.model.max.z;
      for (let i = 0; i < 4 + hard * 22; i++) { p.set(jitter(1.7), 0.35 + Math.random() * 0.7, end).applyMatrix4(car.body); way.copy(car.forward).multiplyScalar(jitter(3)); puffs.add({ at: p, velocity: v.set(jitter(8 * hard + 1), 0.6 + Math.random() * 3.4 * hard, jitter(8 * hard + 1)).add(way).clone(), size: 0.35, grow: 1 + hard * 2.6, life: 0.7 + hard * (0.6 + Math.random() * 0.8), color: i % 3 ? 0x9a9186 : 0x6b645c, alpha: 0.25 + hard * 0.45, lift: 0.15 }); }
    }
    car.crash = 0;
    // Cold December air turns the exhaust white.
    if (car.engine && car.kind !== 'golfCart' && now(0, speed < 12 ? 9 : 0) && car.point('exhaust', p)) { way.copy(car.forward).multiplyScalar(-1.1); puffs.add({ at: p, velocity: v.set(way.x + jitter(0.3), 0.15, way.z + jitter(0.3)).add(car.velocity).clone(), size: 0.14, grow: around.cold ? 0.85 : 0.4, life: around.cold ? 1.3 : 0.7, color: 0xd8dadd, alpha: (around.cold ? 0.26 : 0.09) + car.throttle * 0.16, lift: 0.25 }); }
    const slide = Math.abs(car.velocity.dot(p.set(1, 0, 0).applyQuaternion(car.spin)));
    if (car.grounded && speed > 4 && now(1, Math.min(46, speed * (wet > 0.3 ? 2.6 : 0.5) + slide * 7))) {
      const all = car.spec.wheels, back = wet > 0.3 && Math.random() < 0.8 ? all.filter((w) => w.center[2] > 0) : all, wheels = back.length ? back : all, w = wheels[Math.floor(Math.random() * wheels.length)], heavy = Math.min(1, speed / 22);
      p.set(w.center[0], 0.12, w.center[2] + w.radius).applyMatrix4(car.body);
      if (wet <= 0.3) puffs.add({ at: p, velocity: v.copy(car.velocity).multiplyScalar(0.3).add(way.set(jitter(0.9), 0.35, jitter(0.9))).clone(), size: 0.35, grow: 1.6, life: 1.1, color: slide > 3 ? 0xc9c7c4 : 0xa28e6e, alpha: slide > 3 ? 0.24 : 0.09, lift: 0.1 });
      // On a wet street two plumes stand behind the rear wheels, and behind a fast car it hangs in the air as mist.
      else puffs.add({ at: p, velocity: v.copy(car.velocity).multiplyScalar(0.5).add(way.set(jitter(1.4), 1 + heavy * 1.6, jitter(1.4))).clone(), size: 0.3, grow: 2.6 * heavy + 0.5, life: 0.5 + heavy * 0.45, color: 0xc4cbcf, alpha: 0.15 + heavy * 0.2, lift: -2.2 });
    }
    // A tyre dragged over a dry road smokes and leaves a black mark, in the rain it only throws water.
    const drags = this.drags.of(car, dt), soft = car.wrecked || this.soft(car.position.x, car.position.z);
    this.skids.follow(car, drags, around, wet, soft);
    if (wet < 0.3 && !soft && car.grounded && car.spec.wheels.length > 3) for (let i = 0; i < car.spec.wheels.length; i++) {
      const hub = car.spec.wheels[i], c = hub.center, rub = drags[(c[2] < 0 ? 0 : 2) + (c[0] < 0 ? 0 : 1)], burns = car.tyres ? 7 : 4.5;
      // A hard bend squeals at three or four metres a second. It takes a tyre dragged twice as fast to burn.
      if (rub < burns || Math.random() > dt * Math.min(40, (rub - burns + 1) * 11)) continue;
      p.set(c[0], 0.1, c[2] + hub.radius * 0.6).applyMatrix4(car.body);
      puffs.add({ at: p, velocity: v.copy(car.velocity).multiplyScalar(0.22).add(way.set(jitter(0.8), 0.5, jitter(0.8))).clone(), size: 0.45, grow: 2.6, life: 1.7, color: 0xd6d5d3, alpha: 0.34, lift: 0.4 });
    }
    // Steam, then smoke, then flames. After that the combat module burns the wreck. Smoke keeps most of the car's own speed at first,
    // so that it pours over the bonnet and trails behind instead of appearing where the car used to be.
    if (car.health < 0.7 && now(2, car.wrecked ? 6 : car.health < 0.4 ? 11 : 12) && car.point('engine', p)) {
      const dark = car.health < 0.4 || car.wrecked; p.x += jitter(0.7); p.z += jitter(0.7);
      puffs.add({ at: p, velocity: v.copy(car.velocity).multiplyScalar(0.93).add(way.set(jitter(0.5), dark ? 2.3 : 1.2, jitter(0.5))).clone(), size: dark ? 0.3 : 0.45, grow: dark ? 3.6 : 1.5, life: dark ? 3.2 : 1.1, color: dark ? 0x2b2724 : 0xd9dadb, alpha: dark ? 0.3 : 0.34, lift: dark ? 2.4 : 0.9 });
    }
    // Of a bike and a golf cart only the smoke: their engine is under whoever rides them, and he sat in the fire without a scratch.
    if (car.health < 0.15 && !car.wrecked && car.kind !== 'dirtBike' && car.kind !== 'golfCart' && car.point('engine', p)) {
      // Combat's flames burn where they were lit. Fine for a car that stands; a moving one takes its own along.
      if (speed > 3 || !this.blaze(p, 0.75, 60000 + car.id)) for (due[3] += Math.min(dt, 0.1) * 34; due[3] >= 1; due[3]--) { car.point('engine', p); p.x += jitter(0.8); p.z += jitter(0.8); puffs.add({ at: p, velocity: v.copy(car.velocity).multiplyScalar(0.95).add(way.set(0, 1.7, 0)).clone(), size: 0.5, grow: 0.4, life: 0.42, color: 0xffa040, alpha: 0.85, lift: 1.5, fire: true }); }
    }
  }
  private wash(car: Car, now: (i: number, rate: number) => boolean, speed: number): void {
    if (speed < 0.4 || car.wrecked) return;
    const heavy = Math.min(1, speed / 6);
    if (now(0, 5 + speed * 3.2)) { p.set(jitter(0.7), -0.045, 5.2).applyMatrix4(car.body); this.puffs.add({ at: p, velocity: v.copy(car.forward).multiplyScalar(-0.9 * heavy).add(way.set(jitter(0.5), 0, jitter(0.5))).clone(), size: 0.7, grow: 2.2, life: 3.4, color: 0xdfe9e8, alpha: 0.16 + heavy * 0.24, flat: true }); }
    if (now(1, speed * 3.4)) { const side = Math.random() < 0.5 ? -1 : 1; p.set(side * 0.95, -0.045, -3.9).applyMatrix4(car.body); v.set(side * (0.5 + heavy), 0, 0.2).applyQuaternion(car.spin); this.puffs.add({ at: p, velocity: v.clone(), size: 0.4, grow: 1.5, life: 2.2, color: 0xe6efee, alpha: 0.15 + heavy * 0.24, flat: true }); }
  }
  private lamps(car: Car, around: Surroundings): void {
    const on = car.engine && (around.night > 0.4 || car.lamps); let b = this.beams.get(car);
    if (!on) { if (b) { b.front.set({ candela: 0 }); b.back.set({ candela: 0 }); } return; }
    if (!b) this.beams.set(car, b = { front: render.lights.add({ position: [0, 0, 0], color: 0xffe2bd, candela: 0, radius: 60, direction: [0, 0, -1], angle: 0.7, softness: 0.85 }), back: render.lights.add({ position: [0, 0, 0], color: 0xff2412, candela: 0, radius: 8, direction: [0, 0, 1], angle: 1.25, softness: 1 }) });
    const { points } = car.spec, l = points.headL ?? [0, 1, -1], t = points.tailL ?? [0, 1, 1];
    // One lamp out: half the light, from the side that still has it, and it squints.
    const lost = car.part('glassHeadFL') >= 0 && !car.has('glassHeadFL') ? 1 : 0;
    p.set(lost * 0.7, l[1], l[2] - 0.25).applyMatrix4(car.body); way.set(lost * 0.05, -0.075, -1).transformDirection(car.body);
    b.front.set({ position: [p.x, p.y, p.z], direction: [way.x, way.y, way.z], candela: car.kind === 'glassBoat' ? 5200 : car.kind === 'dirtBike' || car.kind === 'golfCart' ? 12000 : 38000 * (1 - lost * 0.45) });
    p.set(0, t[1], t[2] + 0.3).applyMatrix4(car.body); way.set(0, -0.25, 1).transformDirection(car.body); b.back.set({ position: [p.x, p.y, p.z], direction: [way.x, way.y, way.z], candela: car.braking ? 130 : 28 });
  }
}
