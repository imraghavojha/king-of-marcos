import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Army } from '../../characters/army/index.ts';
import type { SoldierView, UnitId, Vec3 } from '../../../shared/types.ts';
import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { HOUSES_OF, packLook } from '../../../shared/look.ts';
import { edge } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { LANDS, point, type Motion } from './tower.ts';
import { rand } from './build.ts';

// Everybody the simulation does not need: those who push, those who pull, and the few hundred who wait at the foot of the garage for
// the bridge to come down. They are the same for all players because they follow from the course and its clock, and nobody sends them.
const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const CHEER = 6, GUARD = 3, RUN = 7;
type Job = 'push' | 'haul' | 'crew' | 'field' | 'ladder' | 'drum';
interface Man { job: Job; at: Vec3; yaw: number; unit: UnitId; late: number; torch: boolean; luck: number; turn: number }
export interface Scene { motion: Motion; rolling: boolean; docked: boolean; surge: number; t: number; eye: T.Vector3; players: readonly Vec3[] }

export class Host {
  readonly torches: Vec3[] = [];
  private army?: Army; private extra?: ClientContext; private view!: SoldierView; private readonly men: Man[] = []; private look!: Uint16Array;
  private readonly m = new T.Matrix4(); private readonly shy: Float32Array; private readonly floor: (x: number, z: number) => number;
  constructor(ctx: ClientContext, floor: (x: number, z: number) => number, seen: (at: Vec3) => boolean = () => true) {
    this.floor = floor;
    const r = rand(1313), low = ctx.tier === 'low', put = (job: Job, at: Vec3, yaw: number, unit: UnitId, torch = false) => this.men.push({ job, at, yaw, unit, late: r(), torch, luck: r(), turn: r() });
    // Local metres of the tower for those who belong to it.
    for (let i = 0; i < (low ? 8 : 22); i++) put('push', [-3 + (i % 8) * 0.86 + r() * 0.2, 0, 4 + Math.floor(i / 8) * 1.05 + r() * 0.3], 0, i % 5 ? 'levy' : 'manAtArms');
    for (let i = 0; i < (low ? 6 : 20); i++) put('haul', [(i % 2 ? 1.6 : -1.6) + (r() - 0.5) * 0.7, 0, -13 - i * 0.62], 0, i % 4 ? 'levy' : 'spearman');
    for (const [x, y, z, yaw] of [[-3.05, 9.36, 0.75, 1.57], [-3.1, 9.36, -0.75, 1.57], [0.6, 4.12, -0.9, 0], [-0.9, 4.12, 0.5, 2.6], [0.2, 8.12, -1, 0.3], [-0.6, 8.12, 1, 3.4], [0.9, 15.32, 0.8, 0.4]]) put('crew', [x, y, z], yaw, y > 9 ? 'levy' : 'manAtArms');
    // The field, in metres along the garage and out from it. Denser towards the tower, in knots, with lanes that carts have made.
    const most = low ? 46 : ctx.tier === 'medium' ? 140 : 250;
    for (let k = 0, n = 0; k < 6000 && n < most; k++) {
      const a = -14 + r() * 62, o = 6 + Math.pow(r(), 0.8) * 62, near = Math.hypot(a - 15, (o - 12) * 0.55), knot = Math.sin(a * 0.9 + 1.3) * Math.sin(o * 0.62) + 0.25 * Math.sin(a * 0.31 - o * 0.2);
      if (near < 4.6 || knot < -0.28 - 0.5 * r() || (Math.abs(a - 15) < 3.4 && o > 9 && r() < 0.75)) continue;
      const p = edge(a, o), y = floor(p[0], p[2]); if (!(y > 9 && y < 14.6) || Math.hypot(p[0] + 592.9, p[2] + 44.9) < 7.5) continue;
      // Nobody is drawn behind a house, where no player will ever see him. A few stay under the trees.
      if (!seen([p[0], y + 1.5, p[2]])) continue;
      const to = edge(15 + (r() - 0.5) * 16, 0), u = r();
      put('field', [p[0], y, p[2]], Math.atan2(p[0] - to[0], p[2] - to[2]) + (r() - 0.5) * 0.7, u < 0.46 ? 'levy' : u < 0.7 ? 'spearman' : u < 0.9 ? 'manAtArms' : 'crossbowman', n % 6 === 3); n++;
    }
    for (const a of [1.5, 7.5]) for (let i = 0; i < (low ? 3 : 9); i++) { const p = edge(a + (i % 3) * 0.95 - 0.95, 3.5 + Math.floor(i / 3) * 1.1), q = edge(a, 0); put('ladder', [p[0], floor(p[0], p[2]), p[2]], Math.atan2(p[0] - q[0], p[2] - q[2]), i % 3 ? 'levy' : 'manAtArms', i === 4); }
    for (const [a, o] of [[4, 24], [6, 25.5], [27, 21], [29, 22.4]]) { const p = edge(a, o), q = edge(15, 0); put('drum', [p[0], floor(p[0], p[2]), p[2]], Math.atan2(p[0] - q[0], p[2] - q[2]), 'drummer'); }
    this.shy = new Float32Array(this.men.length * 2);
    const n = this.men.length, bytes = () => new Uint8Array(n), floats = () => new Float32Array(n), houses = HOUSES_OF.guild;
    this.view = { count: 0, id: new Uint16Array(n), unit: bytes(), anim: bytes(), phase: floats(), x: floats(), y: floats(), z: floats(), yaw: floats(), look: new Uint16Array(n), flags: bytes(), pose: bytes() };
    this.look = Uint16Array.from({ length: n }, (_, i) => packLook(1, houses[i % houses.length], (Math.imul(i + 31, 40503) >>> 3) & 65535));
  }
  async init(ctx: ClientContext) {
    const { Army } = await import('../../characters/army/index.ts');
    this.extra = { ...ctx, snapshot: null, previous: null, alpha: 1 };
    const army = new Army(); await army.init(this.extra); this.army = army;
  }
  get count() { return this.view.count; }
  reset() { this.army?.reset(); this.shy.fill(0); }
  private put(i: number, x: number, y: number, z: number, yaw: number, anim: number, pose: number, phase: number) {
    const v = this.view, n = v.count++;
    v.id[n] = i + 1; v.unit[n] = UNITS.indexOf(this.men[i].unit); v.x[n] = x; v.y[n] = y; v.z[n] = z; v.yaw[n] = yaw; v.anim[n] = anim; v.pose![n] = pose; v.phase[n] = phase - Math.floor(phase); v.look[n] = this.look[i]; v.flags[n] = this.look[i] % 4 === 0 ? 2 : 0;
  }
  update(s: Scene | null, dt: number, ctx: ClientContext) {
    this.torches.length = 0; this.view.count = 0;
    if (!this.army || !this.extra) return;
    if (s) this.men.forEach((man, i) => this.act(man, i, s, dt));
    this.extra.snapshot = { ...ctx.snapshot!, soldiers: this.view, birds: [], vehicles: [], smoke: [] }; this.extra.previous = this.extra.snapshot;
    this.army.update(dt, this.extra);
  }
  private act(man: Man, i: number, s: Scene, dt: number) {
    const { motion, t } = s, { now, fall } = motion, e = now.elements, heading = Math.atan2(e[8], e[10]), pace = t * 1.02 + man.late;
    if (man.job === 'crew') return this.aboard(man, i, s);
    if (man.job === 'push' || man.job === 'haul') {
      // The last stretch goes without ropes. Then those in front come round and join the others.
      const p = point(now, man.at), gone = fall < 0 ? 0 : Math.max(0, fall - 0.6 - man.late * 1.6), upright = fall < 0;
      if (man.job === 'haul' && !s.rolling) return;
      const base = upright ? p : point(motion.at(0, this.m), man.at);
      if (gone > 0) return this.flee(man, i, base, heading + Math.PI + (man.turn - 0.5), gone);
      return this.put(i, base[0], this.floor(base[0], base[2]), base[2], heading, s.rolling ? A.walk : man.luck < 0.5 ? A.cheer : A.brace, s.rolling ? 0 : man.luck < 0.5 ? CHEER : GUARD, pace);
    }
    let [x, y, z] = man.at;
    // Where it will lie. Some look up in time.
    if (fall >= 0) {
      const [lx, , lz] = this.local(motion, x, z), under = lx > 0.5 && lx < 21 && Math.abs(lz) < 5.5 - (lx > 10 && lx < 14 ? -6 : 0);
      if (under && man.luck < 0.55) {
        if (fall < LANDS - 0.25) { const run = Math.max(0, fall - 7 - man.late); x += Math.sin(man.yaw) * run * 1.6; z += Math.cos(man.yaw) * run * 1.6; return this.put(i, x, this.floor(x, z), z, run > 0 ? man.yaw + Math.PI : man.yaw, run > 0 ? A.flee : A.brace, run > 0 ? RUN : GUARD, pace); }
        const run = LANDS - 0.25 - 7 - man.late; x += Math.sin(man.yaw) * run * 1.6; z += Math.cos(man.yaw) * run * 1.6;
        return this.put(i, x, this.floor(x, z), z, man.yaw + man.turn * 6, A.death, 0, Math.min(0.999, (fall - LANDS + 0.25) * 1.3));
      }
      const gone = fall - (under ? 4.4 : 6.4) - man.late * 3.2;
      if (gone > 0) return this.flee(man, i, man.at, man.yaw + Math.PI + (man.turn - 0.5) * 1.2, gone);
    }
    // Nobody lets himself be rolled over.
    const ox = this.shy[i * 2], oz = this.shy[i * 2 + 1], dx = x + ox - e[12], dz = z + oz - e[14], d = Math.hypot(dx, dz), far = 5.4;
    if (fall < 0 && d < far && d > 0.1) { const k = Math.min(1, dt * 3) * (far - d); this.shy[i * 2] += (dx / d) * k; this.shy[i * 2 + 1] += (dz / d) * k; } else if (s.rolling) { this.shy[i * 2] *= 1 - dt * 0.2; this.shy[i * 2 + 1] *= 1 - dt * 0.2; }
    // As it comes they go with it, a few steps at a time.
    const push = man.job === 'field' ? s.surge * (1.2 + 2.6 * man.late) : 0; x += this.shy[i * 2] - Math.sin(man.yaw) * push; z += this.shy[i * 2 + 1] - Math.cos(man.yaw) * push;
    if (push || Math.abs(ox) + Math.abs(oz) > 0.05) y = this.floor(x, z);
    if (Math.abs(y - man.at[1]) > 1.4) { [x, y, z] = man.at; }
    const loud = s.docked || (i * 13 + Math.floor(t / 2.7)) % 7 < 2, pose = man.job === 'drum' ? 4 : man.unit === 'crossbowman' ? GUARD : loud && man.luck < 0.62 ? CHEER : GUARD;
    if (man.torch) this.torches.push([x - Math.sin(man.yaw + 1.2) * 0.42, y + 1.96, z - Math.cos(man.yaw + 1.2) * 0.42]);
    this.put(i, x, y, z, man.yaw, man.job === 'drum' ? A.operate : pose === CHEER ? A.cheer : A.brace, pose, man.job === 'drum' ? t * 1.7 + man.late * 0.1 : t * (0.7 + man.late * 0.3) + man.late);
  }
  private local(motion: Motion, x: number, z: number): Vec3 { const e = motion.at(0, this.m).elements, dx = x - e[12], dz = z - e[14]; return [dx * e[0] + dz * e[2], 0, dx * e[8] + dz * e[10]]; }
  private flee(man: Man, i: number, from: Vec3, yaw: number, gone: number) {
    const run = gone * (3.6 + man.late); if (run > 62) return;
    const x = from[0] - Math.sin(yaw) * run, z = from[2] - Math.cos(yaw) * run, y = this.floor(x, z); if (Math.abs(y - from[1]) > 3) return;
    if (man.torch && gone < 1.2) this.torches.push([x, y + 1.7, z]);
    this.put(i, x, y, z, yaw, A.flee, RUN, gone * 1.5 + man.late);
  }
  /** Two at the winch, some between the floors. When it goes they hold on for as long as they can. */
  private aboard(man: Man, i: number, s: Scene) {
    const { motion, t } = s, { fall } = motion, lets = 5.6 + man.late * 3.6, winch = man.at[0] < -2.5, p = point(motion.now, man.at), e = motion.now.elements, heading = Math.atan2(e[8], e[10]);
    if (fall < lets) return this.put(i, p[0], p[1], p[2], heading + man.yaw, winch && !s.docked ? A.operate : fall > 0.5 ? A.stagger : A.brace, 0, t * (winch ? 0.6 : 0.3) + man.late);
    const q = point(motion.at(lets, this.m), man.at), before = point(motion.at(lets - 0.1, this.m), man.at), age = fall - lets, vx = (q[0] - before[0]) * 7 + (man.turn - 0.5) * 2, vz = (q[2] - before[2]) * 7 + (man.luck - 0.5) * 2, floor = this.floor(q[0] + vx * 0.8, q[2] + vz * 0.8), end = Math.sqrt(Math.max(0.01, (q[1] - floor) / 4.9)), air = Math.min(age, end);
    this.put(i, q[0] + vx * air, Math.max(floor, q[1] - 4.9 * air * air), q[2] + vz * air, heading + man.turn * 6 + (age < end ? age * 2 : end * 2), A.death, 0, age < end ? 0.35 + 0.3 * (age / end) : Math.min(0.999, 0.65 + (age - end) * 1.5));
  }
}
