import * as THREE from 'three/webgpu';
import type { SiegeState } from './api.ts';
import type { Library, Model } from './library.ts';
import { LIVE } from './material.ts';
import { random } from './paint.ts';
import { BOARDS, FRAME } from '../../shared/mantlet.ts';
import type { Puffs } from './puffs.ts';
import type { Pool } from './pool.ts';

const m = new THREE.Matrix4(), n = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), ONE = new THREE.Vector3(1, 1, 1);
const between = (x: number, a: number, b: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type Posed = SiegeState & { phase: number; roll: number };
interface Fallen { at: THREE.Vector3; v: THREE.Vector3; turn: THREE.Quaternion; spin: THREE.Vector3; rest: boolean }
/** What gives way first. The rest follows in the order of the model. */
const FIRST: Record<string, string[]> = { wagon: ['cover', 'wheelFL', 'bedL', 'load'], cart: ['load', 'wheelL', 'bedR'], ram: ['roofL', 'sideR', 'roofR', 'ropeF'], siegeTower: ['front1', 'right2', 'front2', 'ramp', 'left1'], trebuchet: ['sling', 'winch', 'weight'], ballista: ['armR', 'bolt', 'stringR'], mantlet: [] };

/** One army machine: poses its moving parts for a moment in the firing cycle and drops timber as it breaks. */
class Machine {
  readonly row: number; readonly model: Model; private readonly parts: THREE.Matrix4[]; private readonly fallen = new Map<number, Fallen>(); private readonly order: number[]; private fresh = true; private readonly roll: () => number; private readonly body = new THREE.Matrix4();
  private readonly pool: Pool; readonly kind: string; private readonly tint: number;
  /** Seconds since the last shot or blow, and what was seen a frame ago. */
  private fired = Infinity; private drawn = 0; private readonly was = new THREE.Vector3(); private stopped = 0; private rolled = 0; private phase = 0; private open = 0; private knocks = 0; private fell = 0; private landed = false; hurt = 0;
  constructor(pool: Pool, model: Model, state: SiegeState) {
    this.pool = pool; this.model = model; this.kind = state.kind; this.row = pool.take(model.name); this.parts = model.parts.map(() => new THREE.Matrix4()); this.roll = random(state.id + 77); this.tint = this.roll();
    const first = (FIRST[state.kind] ?? []).map((p) => model.part.get(p) ?? -1).filter((i) => i > 0); this.order = [...first, ...model.parts.map((_, i) => i).filter((i) => i > 0 && !first.includes(i)).sort(() => this.roll() - 0.5)];
  }
  dispose(): void { this.pool.release(this.row); }
  distance(p: readonly number[]): number { return Math.hypot(this.was.x - p[0], this.was.z - p[2]); }
  private turn(out: THREE.Matrix4, i: number, axis: THREE.Vector3, angle: number): void { const p = this.model.parts[i].pivot; out.multiply(m.makeTranslation(...p)).multiply(m.makeRotationAxis(axis, angle)).multiply(m.makeTranslation(-p[0], -p[1], -p[2])); }

  /** How far a mantlet is built. Never back: between two blows of the hammer the number runs a little ahead. */
  private built = 0;
  shot(): void { if (this.fired > 0.4) this.fired = 0; }
  /** Where in the firing cycle this machine is. */
  private clock(dt: number, s: SiegeState): number {
    const step = w.fromArray(s.position).sub(this.was), along = -(step.x * Math.sin(2 * Math.atan2(s.rotation[1], s.rotation[3])) + step.z * Math.cos(2 * Math.atan2(s.rotation[1], s.rotation[3]))); this.was.fromArray(s.position);
    if (!this.fresh && step.length() < 3) this.rolled += along;
    this.stopped = step.length() > dt * 0.12 ? 0 : this.stopped + dt; this.fired += dt;
    if (s.phase !== undefined) return s.phase;
    const wind = s.windup ?? 0, let_go = !s.windup && this.drawn > 0.85; if (let_go && s.health > 0) this.shot(); this.drawn = wind;
    if (s.health <= 0) return this.phase;
    if (this.kind === 'trebuchet') return this.fired < 4.2 ? 0.115 + 0.885 * this.fired / 4.2 : Math.max(0, wind * 2 - 1) * 0.115;
    if (this.kind === 'ballista') return this.fired < 0.05 ? this.fired / 0.05 * 0.02 : this.fired < 4.2 ? 0.02 + 0.98 * (this.fired - 0.05) / 4.15 : 0;
    if (this.kind === 'ram') {
      if (wind) return wind * 0.62;
      if (this.fired < 0.7) return 0.62 + 0.38 * this.fired / 0.7;
      // Held up by a wall it swings about once a second, as the simulation does.
      this.knocks = s.pushing && this.stopped > 0.4 ? this.knocks + dt : 0; return this.knocks % 1;
    }
    if (this.kind === 'siegeTower') { const down = s.rampPitch !== undefined || wind > 0 || this.fired < 6 || (s.pushing && this.stopped > 0.7); this.open = this.fresh && s.rampPitch !== undefined ? 1 : Math.max(0, Math.min(1, this.open + (down ? dt / 1.1 : -dt / 2.5))); return 0.38 + this.open * 0.12; }
    return 0;
  }

  update(dt: number, state: SiegeState, time: number, ground: (x: number, z: number) => number, puffs: Puffs): void {
    this.phase = this.clock(Math.max(dt, 1e-4), state); const s: Posed = { ...state, phase: this.phase, roll: this.rolled, health: state.health <= 0 ? 0 : Math.max(0.3, state.health - this.hurt) };
    const { model, parts, body, pool } = this, d = pool.data, start = this.row * LIVE.width * 4;
    q.fromArray(s.rotation); body.compose(v.fromArray(s.position), q, ONE);
    // A tower without walls does not stay up. It goes over sideways, slowly at first.
    if (this.kind === 'siegeTower' && s.health <= 0) { this.fell = this.fresh ? 9 : this.fell + dt; const lean = Math.min(1.44, 0.03 * Math.exp(this.fell * 1.75) - 0.03); body.multiply(m.makeTranslation(2, 0, 0)).multiply(m.makeRotationZ(-lean)).multiply(m.makeTranslation(-2, 0, 0)); if (lean > 1.4 && !this.landed) { this.landed = true; if (!this.fresh) for (let i = 0; i < 14; i++) puffs.add({ at: new THREE.Vector3(3 + this.roll() * 9, 0.4, (this.roll() - 0.5) * 5).applyMatrix4(n.compose(v.fromArray(s.position), q, ONE)), velocity: new THREE.Vector3(this.roll() - 0.5, 0.5, this.roll() - 0.5).multiplyScalar(2), size: 1.2, grow: 3.5, life: 2.6, color: 0xa8957a, alpha: 0.32 }); } }
    // What falls apart half built has no more boards than it had.
    if (state.health > 0 || this.fresh) this.built = Math.max(this.built, state.built ?? 1);
    // The two with the hammers set the frame down between them and swing it up.
    if (this.kind === 'mantlet' && this.built < FRAME && s.health > 0) { const up = between(this.built / FRAME, 0.25, 1), down = between(this.built / FRAME, 0, 0.6); body.multiply(m.makeTranslation(0, 0.75 * (1 - down), 0.3 * (1 - up))).multiply(m.makeRotationX(1.35 * (1 - up))); }
    const broken = Math.floor((1 - Math.max(0, Math.min(1, s.health))) * (this.order.length + 0.99));
    for (let i = 0; i < model.parts.length; i++) {
      const out = parts[i], p = model.parts[i], leader = model.parent[i];
      const loose = this.fallen.get(i);
      if (loose) { this.drop(loose, dt, ground); out.compose(loose.at, loose.turn, ONE).multiply(m.makeTranslation(-p.pivot[0], -p.pivot[1], -p.pivot[2])); continue; }
      out.copy(leader >= 0 ? parts[leader] : body);
      this.pose(out, i, p.name, s, time);
      if (this.order.indexOf(i) < broken && this.order.includes(i)) {
        v.set(...p.pivot).applyMatrix4(out); const away = w.copy(v).sub(new THREE.Vector3(...s.position)).setY(0).normalize();
        if (!this.fresh) for (let k = 0; k < 3; k++) puffs.add({ at: v.clone().add(new THREE.Vector3(this.roll() - 0.5, this.roll() - 0.5, this.roll() - 0.5)), velocity: new THREE.Vector3(this.roll() - 0.5, 0.3, this.roll() - 0.5), size: 0.5, grow: 1.6, life: 1.4, color: 0x9a8465, alpha: 0.3 });
        this.fallen.set(i, { at: v.clone(), v: new THREE.Vector3(away.x * (1 + this.roll() * 2), 1.5 + this.roll() * 2, away.z * (1 + this.roll() * 2)), turn: new THREE.Quaternion().setFromRotationMatrix(out), spin: new THREE.Vector3(this.roll() - 0.5, this.roll() - 0.5, this.roll() - 0.5).multiplyScalar(5), rest: false });
      }
    }
    for (let i = 0; i < parts.length; i++) {
      const e = parts[i].elements, o = start + (LIVE.parts + i * LIVE.stride) * 4;
      if (!this.fresh) d.copyWithin(o + 12, o, o + 12);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { d[o + k * 4 + j] = e[k + j * 4]; if (this.fresh) d[o + 12 + k * 4 + j] = e[k + j * 4]; }
      d[o + 24] = this.hidden(model.parts[i].name, s) || this.missing(model.parts[i].name) ? 100 : 0;
    }
    this.fresh = false;
    d.set([0.32, 0.27, 0.2, 0.4, 0.4, 0.05, 0.04, 0.25, 0.32 + this.tint * 0.3, 0.35 + this.tint * 0.3, 0, s.health <= 0 ? 0.35 : 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 0, 1, 0], start);
    const c = this.row * 4, k = pool.spheres; k[c] = s.position[0]; k[c + 1] = s.position[1] + model.max.y / 2; k[c + 2] = s.position[2]; k[c + 3] = model.radius + 2;
  }
  private drop(f: Fallen, dt: number, ground: (x: number, z: number) => number): void {
    if (f.rest) return;
    f.v.y -= 9.81 * dt; f.at.addScaledVector(f.v, dt); const a = f.spin.length(); if (a > 0.01) f.turn.premultiply(q.setFromAxisAngle(w.copy(f.spin).divideScalar(a), a * dt));
    const floor = ground(f.at.x, f.at.z) + 0.16; if (f.at.y > floor) return;
    f.at.y = floor; f.v.set(f.v.x * 0.45, f.v.y * -0.24, f.v.z * 0.45); f.spin.multiplyScalar(0.45); if (f.v.lengthSq() < 0.12) f.rest = true;
  }
  /** The stone and the bolt are gone from the moment of the shot until the crew loads the next. */
  private hidden(name: string, s: Posed): boolean { return (name === 'stone' && s.phase > 0.115 && s.phase < 0.93) || (name === 'bolt' && s.phase > 0.02 && s.phase < 0.9); }

  /** When board `k` begins to go on, as a share of the work. */
  private begins(name: string): number { return this.kind === 'mantlet' && name.startsWith('board') ? FRAME + (1 - FRAME) * (+name.slice(5) + 0.1) / BOARDS : 0; }
  private missing(name: string): boolean { return this.built < this.begins(name); }

  private pose(out: THREE.Matrix4, i: number, name: string, s: Posed, time: number): void {
    const f = s.phase, p = this.model.parts[i];
    if (p.kind === 'wheel') { this.turn(out, i, X, -s.roll / (p.radius ?? this.model.parts.find((x) => x.radius)?.radius ?? 0.5)); return; }
    if (this.kind === 'mantlet' && this.built < 1 && name.startsWith('board')) {
      // Each is put up from the ground on their side, and leans against the frame when half of its time is over.
      const left = 1 - between((this.built - this.begins(name)) / ((1 - FRAME) / BOARDS), 0, 0.4);
      out.multiply(m.makeTranslation(0, 0.12 * left, 0.75 * left)); this.turn(out, i, X, 0.7 * left); return;
    }
    if (this.kind === 'trebuchet') {
      // Weight drops, arm whips over, then the winch hauls it down again.
      const loaded = 0.8, thrown = -1.75, swing = Math.min(1, Math.max(0, (f - 0.01) / 0.125)), up = f < 0.135 ? swing * swing * (1.6 - 0.6 * swing) : 1, haul = between(f, 0.32, 0.9);
      const rock = f > 0.135 && f < 0.6 ? Math.sin((f - 0.135) * 90) * 0.24 * Math.exp(-(f - 0.135) * 16) : 0, arm = loaded + (thrown - loaded) * up * (1 - haul) + rock;
      if (name === 'arm') this.turn(out, i, X, arm);
      else if (name === 'weight') this.turn(out, i, X, -arm + (f > 0.02 && f < 0.5 ? Math.sin((f - 0.02) * 70) * 0.3 * Math.exp(-(f - 0.02) * 11) : 0));
      else if (name === 'sling') this.turn(out, i, X, f < 0.135 ? -arm * (1 - up) - Math.PI * 1.02 * up : f < 0.32 ? -Math.PI * 1.02 - Math.sin((f - 0.135) * 40) * 0.5 * Math.exp(-(f - 0.135) * 9) : -Math.PI * 1.02 * (1 - haul) - arm * haul);
      else if (name === 'winch') this.turn(out, i, X, haul * 34);
    } else if (this.kind === 'ballista') {
      const drawn = f < 0.02 ? 1 - f / 0.02 : between(f, 0.25, 0.88), a = drawn * 0.62;
      if (name === 'armL' || name === 'armR') this.turn(out, i, v.set(0, 1, 0), name === 'armL' ? a : -a);
      else if (name === 'slider') out.multiply(m.makeTranslation(0, 0, drawn * 0.72));
      else if (name === 'crank') this.turn(out, i, X, -between(f, 0.25, 0.88) * 26);
      else if (name.startsWith('string')) {
        // From the tip of its arm to the catch on the slider.
        const side = name === 'stringL' ? -1 : 1, tipX = side * (0.42 + 0.63 * Math.cos(a) - 0.2 * Math.sin(a)), tipZ = -0.62 + 0.2 * Math.cos(a) + 0.63 * Math.sin(a), dx = -tipX * -side / 1.05, dz = (-0.42 + drawn * 0.72 - tipZ) * -side / 1.05;
        n.makeBasis(v.set(dx, 0, dz), w.set(0, 1, 0), new THREE.Vector3(-dz, 0, dx).normalize());
        out.multiply(m.makeTranslation(tipX, 1.38, tipZ)).multiply(n).multiply(m.makeTranslation(-p.pivot[0], -p.pivot[1], -p.pivot[2]));
      }
    } else if (this.kind === 'ram') {
      const back = f < 0.45 ? between(f, 0, 0.45) * 0.85 : f < 0.62 ? 0.85 - ((f - 0.45) / 0.17) ** 2 * 1.75 : -0.9 * (1 - between(f, 0.62, 1));
      if (name === 'log') out.multiply(m.makeTranslation(0, 0.18 * Math.abs(back) * 0.6, back));
      else if (name.startsWith('rope')) this.turn(out, i, X, -Math.asin(Math.max(-0.9, Math.min(0.9, back / 1.37))));
    } else if (this.kind === 'siegeTower') {
      if (name === 'ramp') { const down = between(f, 0.38, 0.5) * (1 - between(f, 0.94, 1)); this.turn(out, i, v.fromArray(p.axis), down * (s.rampPitch === undefined ? 1.62 : Math.PI / 2 + s.rampPitch) + (f > 0.5 && f < 0.7 ? Math.sin((f - 0.5) * 60) * 0.05 * Math.exp(-(f - 0.5) * 22) : 0)); }
      else if (name === 'banner') this.turn(out, i, v.set(0, 1, 0), Math.sin(time * 1.7) * 0.25 + Math.sin(time * 4.3) * 0.08);
    } else if (this.kind === 'wagon' && name === 'pole') this.turn(out, i, X, 0.12);
  }
}

/** Keeps one machine on screen for each state it is given. */
export class SiegeTrain {
  private readonly machines = new Map<number, Machine>(); private readonly library: Library; private readonly pool: Pool;
  constructor(library: Library, pool: Pool) { this.library = library; this.pool = pool; }
  get busy(): boolean { return this.machines.size > 0; }
  /** A stone or bolt left from here, or a soldier who carries a machine was hit. */
  shot(origin: readonly number[], kind: 'boulder' | 'bolt'): void { for (const machine of this.machines.values()) if (machine.kind === (kind === 'boulder' ? 'trebuchet' : 'ballista') && machine.distance(origin) < 3.5) machine.shot(); }
  hit(id: number, energy: number): void { const machine = this.machines.get(id); if (machine) machine.hurt = Math.min(0.7, machine.hurt + energy); }

  update(dt: number, states: SiegeState[], time: number, ground: (x: number, z: number) => number, puffs: Puffs): void {
    const seen = new Set<number>();
    for (const s of states) {
      let machine = this.machines.get(s.id); if (machine && machine.kind !== s.kind) { machine.dispose(); this.machines.delete(s.id); machine = undefined; }
      if (!machine) { const model = this.library.models.get(s.kind); if (!model) continue; machine = new Machine(this.pool, model, s); if (machine.row < 0) continue; this.machines.set(s.id, machine); }
      seen.add(s.id); machine.update(dt, s, time, ground, puffs);
    }
    for (const [id, machine] of this.machines) if (!seen.has(id)) { machine.dispose(); this.machines.delete(id); }
  }
  clear(): void { for (const machine of this.machines.values()) machine.dispose(); this.machines.clear(); }
}
