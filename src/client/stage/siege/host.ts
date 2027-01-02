import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Army } from '../../characters/army/index.ts';
import type { SoldierView, UnitId, Vec3 } from '../../../shared/types.ts';
import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { HOUSES_OF, packLook } from '../../../shared/look.ts';
import { edge } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { LANDS, point, type Motion } from './tower.ts';
import { BACK, SCAFFOLD, STEP, TOP } from './recipe.ts';
import { rand } from './build.ts';

// Everybody the simulation does not need: those who push, those who pull, and the few hundred who wait at the foot of the garage for
// the bridge to come down. They are the same for all players because they follow from the course and its clock, and nobody sends them.
const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const CHEER = 6, GUARD = 3, RUN = 7;
type Job = 'push' | 'haul' | 'crew' | 'field' | 'ladder' | 'drum' | 'top' | 'back' | 'stage' | 'second';
interface Man { job: Job; at: Vec3; yaw: number; unit: UnitId; late: number; torch: boolean; luck: number; turn: number; on: number }
export interface Scene { motion: Motion; rolling: boolean; docked: boolean; surge: number; loud: boolean; fire: number; /** Those at the foot of the wall are there, and not only those who come with the tower. */ waits: boolean; stage(i: number, fall: number, out: T.Matrix4): T.Matrix4; second: T.Matrix4; t: number; eye: T.Vector3; players: readonly Vec3[] }

export class Host {
  readonly torches: Vec3[] = [];
  private army?: Army; private extra?: ClientContext; private view!: SoldierView; private readonly men: Man[] = []; private look!: Uint16Array;
  /** When somebody was shot, when he left his place, and where he was then. */
  private readonly hit: Float32Array; private readonly gone: Float32Array; private readonly lie: Float32Array; private t = 0;
  private readonly m = new T.Matrix4(); private readonly shy: Float32Array; private readonly floor: (x: number, z: number) => number;
  constructor(ctx: ClientContext, floor: (x: number, z: number) => number, seen: (at: Vec3) => boolean = () => true, full: (at: Vec3) => boolean = () => true) {
    this.floor = floor;
    const r = rand(1313), low = ctx.tier === 'low', put = (job: Job, at: Vec3, yaw: number, unit: UnitId, torch = false, on = 0) => this.men.push({ job, at, yaw, unit, late: r(), torch, luck: r(), turn: r(), on });
    // Local metres of the tower for those who belong to it.
    for (let i = 0; i < (low ? 8 : 22); i++) put('push', [-3 + (i % 8) * 0.86 + r() * 0.2, 0, 4 + Math.floor(i / 8) * 1.05 + r() * 0.3], 0, i % 5 ? 'levy' : 'manAtArms');
    for (let i = 0; i < (low ? 6 : 20); i++) put('haul', [(i % 2 ? 1.6 : -1.6) + (r() - 0.5) * 0.7, 0, -13 - i * 0.62], 0, i % 4 ? 'levy' : 'spearman');
    for (const [x, y, z, yaw] of [[-3.05, 9.36, 0.75, 1.57], [-3.1, 9.36, -0.75, 1.57], [0.6, 4.12, -0.9, 0], [-0.9, 4.12, 0.5, 2.6], [0.2, 8.12, -1, 0.3], [-0.6, 8.12, 1, 3.4], [0.9, 15.32, 0.8, 0.4]]) put('crew', [x, y, z], yaw, y > 9 ? 'levy' : 'manAtArms');
    // Those whom one sees from the roof without going to the wall: on the step behind the upper hides, on the ladders at the back, on the
    // two scaffolds that are pushed against the wall, and on the second tower.
    const mix = ['manAtArms', 'spearman', 'levy', 'crossbowman', 'spearman', 'manAtArms'] as const;
    for (const [n, x] of (low ? [-1.7, 0.1, 1.8] : [-2, -0.75, 0.1, 0.8, 2.05]).entries()) put('top', [x, STEP, -2.2], (r() - 0.5) * 0.4, mix[n % 6]);
    if (!low) for (const [n, x] of [-1.6, 1.5].entries()) put('top', [x, STEP, 2.15], (r() - 0.5) * 0.6, mix[n + 3]);
    for (let i = 0; i < (low ? 4 : 12); i++) put('back', [BACK[i % 2], i * 2.4, 0], 0, i % 3 ? 'levy' : 'manAtArms');
    for (let k = 0; k < 2; k++) for (let i = 0; i < (low ? 4 : 9); i++) put('stage', [-1.55 + (i % 5) * 0.76 + (i > 4 ? 0.36 : 0), SCAFFOLD, i > 4 ? 0.45 : -0.5], (r() - 0.5) * 0.5, mix[(i + k * 2) % 6], i === 6, k);
    for (const [n, [x, z]] of ([[-0.9, -8.9], [0.8, -8.4], [-0.2, -7.4], [0.9, -6.2], [-1, -5.6], [0.1, -4.4], [-0.8, -2], [1, -1.4], [0, 0.4]] as const).entries()) if (!low || n % 2) put('second', [x, TOP, z], (r() - 0.5) * 0.5, mix[n % 6], n === 4);
    for (const x of [-1.7, -0.3, 1.2]) if (!low) put('second', [x, STEP, -2.2], (r() - 0.5) * 0.4, 'spearman');
    // The field, in metres along the garage and out from it. Denser towards the tower, in knots, with lanes that carts have made.
    const most = low ? 46 : ctx.tier === 'medium' ? 140 : 250;
    for (let k = 0, n = 0; k < 6000 && n < most; k++) {
      const a = -14 + r() * 62, o = 6 + Math.pow(r(), 0.8) * 62, near = Math.hypot(a - 15, (o - 12) * 0.55), knot = Math.sin(a * 0.9 + 1.3) * Math.sin(o * 0.62) + 0.25 * Math.sin(a * 0.31 - o * 0.2);
      if (near < 4.6 || knot < -0.28 - 0.5 * r() || (Math.abs(a - 15) < 3.4 && o > 9 && r() < 0.75)) continue;
      // Left of the tower stand the bus and our own people.
      if (a < 9.5 && o < 31) continue;
      const p = edge(a, o), y = floor(p[0], p[2]); if (!(y > 9 && y < 14.6) || Math.hypot(p[0] + 592.9, p[2] + 44.9) < 7.5) continue;
      // Nobody is drawn behind a house, where no player will ever see him. A few stay under the trees.
      if (!seen([p[0], y + 1.5, p[2]]) || (r() < 0.75 && !full([p[0], y + 1.5, p[2]]))) continue;
      const to = edge(15 + (r() - 0.5) * 16, 0), u = r();
      put('field', [p[0], y, p[2]], Math.atan2(p[0] - to[0], p[2] - to[2]) + (r() - 0.5) * 0.7, u < 0.46 ? 'levy' : u < 0.7 ? 'spearman' : u < 0.9 ? 'manAtArms' : 'crossbowman', n % 3 === 1); n++;
    }
    for (const a of [1.5, 7.5]) for (let i = 0; i < (low ? 3 : 9); i++) { const p = edge(a + (i % 3) * 0.95 - 0.95, 3.5 + Math.floor(i / 3) * 1.1), q = edge(a, 0); put('ladder', [p[0], floor(p[0], p[2]), p[2]], Math.atan2(p[0] - q[0], p[2] - q[2]), i % 3 ? 'levy' : 'manAtArms', i === 4); }
    for (const [a, o] of [[12, 34], [14, 35.5], [27, 21], [29, 22.4]]) { const p = edge(a, o), q = edge(15, 0); put('drum', [p[0], floor(p[0], p[2]), p[2]], Math.atan2(p[0] - q[0], p[2] - q[2]), 'drummer'); }
    this.shy = new Float32Array(this.men.length * 2); this.hit = new Float32Array(this.men.length).fill(-1); this.gone = new Float32Array(this.men.length).fill(-1); this.lie = new Float32Array(this.men.length * 4);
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
  reset() { this.army?.reset(); this.shy.fill(0); this.hit.fill(-1); this.gone.fill(-1); }
  /**
   * A shot of a player. Nobody here is known to the simulation, but whoever can be seen can be hit: the nearest one on the line falls.
   * It follows from the shot alone, so everybody in a crew sees the same man fall.
   */
  shoot(from: Vec3, dir: Vec3, clear: (far: number) => boolean): Vec3 | null {
    const v = this.view, flat = dir[0] * dir[0] + dir[2] * dir[2]; if (flat < 0.01) return null;
    let best = 170, who = -1;
    for (let n = 0; n < v.count; n++) {
      const dx = v.x[n] - from[0], dz = v.z[n] - from[2], s = (dx * dir[0] + dz * dir[2]) / flat; if (s < 1 || s > best || this.hit[v.id[n] - 1] >= 0) continue;
      const y = from[1] + dir[1] * s; if (Math.hypot(dx - dir[0] * s, dz - dir[2] * s) > 0.34 || y < v.y[n] + 0.1 || y > v.y[n] + 1.82) continue;
      best = s; who = n;
    }
    if (who < 0 || !clear(best - 0.5)) return null;
    const i = v.id[who] - 1; this.hit[i] = this.t; this.lie.set([v.x[who], v.y[who], v.z[who], v.yaw[who]], i * 4);
    return [v.x[who], v.y[who] + 1.2, v.z[who]];
  }
  private put(i: number, x: number, y: number, z: number, yaw: number, anim: number, pose: number, phase: number) {
    const v = this.view, n = v.count++;
    v.id[n] = i + 1; v.unit[n] = UNITS.indexOf(this.men[i].unit); v.x[n] = x; v.y[n] = y; v.z[n] = z; v.yaw[n] = yaw; v.anim[n] = anim; v.pose![n] = pose; v.phase[n] = phase - Math.floor(phase); v.look[n] = this.look[i]; v.flags[n] = this.look[i] % 4 === 0 ? 2 : 0;
  }
  update(s: Scene | null, dt: number, ctx: ClientContext) {
    this.torches.length = 0; this.view.count = 0;
    if (!this.army || !this.extra) return;
    if (s) { this.t = s.t; this.men.forEach((man, i) => (this.hit[i] >= 0 ? this.fallen(man, i, s) : this.act(man, i, s, dt))); }
    this.extra.snapshot = { ...ctx.snapshot!, soldiers: this.view, birds: [], vehicles: [], smoke: [] }; this.extra.previous = this.extra.snapshot;
    this.extra.local = ctx.local; this.extra.film = ctx.film; // The player and a film, too: a copy from the time of loading knows neither, and nobody would go out of the lens's way.
    this.army.update(dt, this.extra);
  }
  private act(man: Man, i: number, s: Scene, dt: number) {
    const { motion, t } = s, { now, fall } = motion, e = now.elements, heading = Math.atan2(e[8], e[10]), pace = t * 1.02 + man.late;
    if (man.job === 'crew') return this.aboard(man, i, s);
    if (man.job === 'top' || man.job === 'back') return this.climber(man, i, s);
    if (!s.waits && man.job !== 'push' && man.job !== 'haul') return;
    if (man.job === 'stage' || man.job === 'second') return this.lookout(man, i, s);
    if (man.job === 'push' || man.job === 'haul') {
      // The last stretch goes without ropes. Then those in front come round and join the others.
      const p = point(now, man.at), gone = fall < 0 ? 0 : Math.max(0, fall - 0.6 - man.late * 1.6), upright = fall < 0;
      if (man.job === 'haul' && !s.rolling) return;
      const base = upright ? p : point(motion.at(0, this.m), man.at);
      if (gone > 0) return this.flee(man, i, base, heading + Math.PI + (man.turn - 0.5), gone);
      const under = this.floor(base[0], base[2]); if (under > base[1] + 2.5) return;
      return this.put(i, base[0], under, base[2], heading, s.rolling ? A.walk : man.luck < 0.5 ? A.cheer : A.brace, s.rolling ? 0 : man.luck < 0.5 ? CHEER : GUARD, pace);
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
      const gone = fall - (under ? 5.2 : 6.4) - man.late * (under ? 2.4 : 3.2); // after the moment in which it hangs still
      if (gone > 0) return this.flee(man, i, man.at, man.yaw + Math.PI + (man.turn - 0.5) * 1.2, gone);
    }
    // Nobody lets himself be rolled over.
    const ox = this.shy[i * 2], oz = this.shy[i * 2 + 1], dx = x + ox - e[12], dz = z + oz - e[14], d = Math.hypot(dx, dz), far = 5.4;
    if (fall < 0 && d < far && d > 0.1) { const k = Math.min(1, dt * 3) * (far - d); this.shy[i * 2] += (dx / d) * k; this.shy[i * 2 + 1] += (dz / d) * k; } else if (s.rolling) { this.shy[i * 2] *= 1 - dt * 0.2; this.shy[i * 2 + 1] *= 1 - dt * 0.2; }
    // As it comes they go with it, a few steps at a time.
    const push = man.job === 'field' ? s.surge * (1.2 + 2.6 * man.late) : 0; x += this.shy[i * 2] - Math.sin(man.yaw) * push; z += this.shy[i * 2 + 1] - Math.cos(man.yaw) * push;
    if (push || Math.abs(ox) + Math.abs(oz) > 0.05) y = this.floor(x, z);
    if (Math.abs(y - man.at[1]) > 1.4) { [x, y, z] = man.at; }
    const loud = s.docked || s.loud || (i * 13 + Math.floor(t / 2.7)) % 7 < 2, pose = man.job === 'drum' ? 4 : man.unit === 'crossbowman' ? GUARD : loud && man.luck < 0.62 ? CHEER : GUARD;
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
  /** Shot. Whoever stood on something lies there, whoever hung on a ladder falls off it. */
  private fallen(man: Man, i: number, s: Scene) {
    const age = s.t - this.hit[i], x = this.lie[i * 4], y0 = this.lie[i * 4 + 1], z = this.lie[i * 4 + 2]; if (age > 40 || (s.motion.fall > 8 && man.job !== 'field' && man.job !== 'second')) return;
    const drops = man.job === 'back', low = drops ? this.floor(x, z) : y0, end = Math.sqrt(Math.max(0.01, (y0 - low) / 4.9)), air = drops ? Math.min(age, end) : 0;
    this.put(i, x, Math.max(low, y0 - 4.9 * air * air), z, this.lie[i * 4 + 3], A.death, 0, drops && age < end ? 0.4 : Math.min(0.999, (age - (drops ? end : 0)) * 1.4));
  }
  /** Up the two ladders at the back as long as there is something to win, and down them again once it burns under their feet. */
  private climber(man: Man, i: number, s: Scene) {
    const { motion, t, fire } = s, { now, fall } = motion, e = now.elements, heading = Math.atan2(e[8], e[10]), hot = fire > 0.24 + man.late * 0.22;
    if (fall >= 0 && this.gone[i] < 0) this.gone[i] = t; if (hot && this.gone[i] < 0) this.gone[i] = t;
    const away = this.gone[i] < 0 ? -1 : t - this.gone[i], rung = (y: number): Vec3 => [man.job === 'top' ? (man.at[0] < 0 ? BACK[0] : BACK[1]) : man.at[0], y, 3.62 - (y / 16.9) * 0.33];
    if (man.job === 'top') {
      if (away < 0) { const p = point(now, man.at), loud = s.docked || s.loud || (i * 7 + Math.floor(t / 2.1)) % 5 < 2; return this.put(i, p[0], p[1], p[2], heading + man.yaw, man.unit === 'crossbowman' ? A.brace : loud ? A.cheer : A.shout, man.unit === 'crossbowman' ? GUARD : loud ? CHEER : 0, t * (0.8 + man.late * 0.3) + man.late); }
      // Across the floor to the ladder, and down.
      const to = rung(STEP), far = Math.hypot(to[0] - man.at[0], to[2] - man.at[2]), k = Math.min(1, (away * 2.6) / far), down = Math.max(0, away - far / 2.6) * 2.1; if (down > STEP - 1) return;
      const p = point(now, k < 1 ? [man.at[0] + (to[0] - man.at[0]) * k, STEP, man.at[2] + (to[2] - man.at[2]) * k] : rung(STEP - down)); return this.put(i, p[0], p[1], p[2], heading + (k < 1 ? Math.PI : 0), k < 1 ? A.flee : A.climb, k < 1 ? RUN : 0, t * 1.3 + man.late);
    }
    // One behind the other, all the time. At the top they go in behind the hides, and nobody counts them.
    if (!s.docked && away < 0 && !s.rolling && motion.fall < 0 && !s.loud) return;
    const long = 13.9, u = (((away < 0 ? t : this.gone[i]) * 0.62 + man.at[1]) % long + long) % long, y = 2.1 + u - Math.max(0, away) * 2.3; if (y < 1) return;
    const p = point(now, rung(y)); this.put(i, p[0], p[1], p[2], heading, A.climb, 0, t * (away < 0 ? 0.62 : 1.5) + man.late);
  }
  /** On a scaffold at the wall, or on the second tower: head and shoulders above the parapet. */
  private lookout(man: Man, i: number, s: Scene) {
    const { t } = s, { fall } = s.motion, stage = man.job === 'stage', lets = 8.6 + man.late * 0.9, m = stage ? s.stage(man.on, fall, this.m) : s.second, e = m.elements, heading = Math.atan2(e[8], e[10]);
    if (!stage || fall < lets) {
      const p = point(m, man.at), scared = fall > (stage ? 4 : 8), loud = (i * 7 + Math.floor(t / 1.9)) % 4 < 2;
      if (man.torch) this.torches.push([p[0] - Math.sin(heading + 1.2) * 0.42, p[1] + 1.96, p[2] - Math.cos(heading + 1.2) * 0.42]);
      return this.put(i, p[0], p[1], p[2], heading + man.yaw, scared ? A.cower : man.unit === 'crossbowman' ? A.brace : man.unit === 'spearman' && !loud ? A.thrust : loud ? A.cheer : A.shout, scared ? 0 : man.unit === 'crossbowman' ? GUARD : loud ? CHEER : 0, t * (0.75 + man.late * 0.35) + man.late);
    }
    const q = point(s.stage(man.on, lets, this.m), man.at), age = fall - lets, floor = this.floor(q[0], q[2]), end = Math.sqrt(Math.max(0.01, (q[1] - floor) / 4.9)), air = Math.min(age, end); if (age > 45) return;
    this.put(i, q[0] - 0.704 * air * (3 + man.luck * 3), Math.max(floor, q[1] - 4.9 * air * air), q[2] - 0.71 * air * (3 + man.luck * 3), heading + man.turn * 6 + air * 2, A.death, 0, age < end ? 0.4 : Math.min(0.999, 0.6 + (age - end) * 1.5));
  }
  /** Two at the winch, some between the floors. When it goes they hold on for as long as they can. */
  private aboard(man: Man, i: number, s: Scene) {
    const { motion, t } = s, { fall } = motion, lets = 5.6 + man.late * 3.6, winch = man.at[0] < -2.5, p = point(motion.now, man.at), e = motion.now.elements, heading = Math.atan2(e[8], e[10]);
    if (fall < lets) return this.put(i, p[0], p[1], p[2], heading + man.yaw, winch && !s.docked ? A.operate : fall > 0.5 ? A.stagger : A.brace, 0, t * (winch ? 0.6 : 0.3) + man.late);
    const q = point(motion.at(lets, this.m), man.at), before = point(motion.at(lets - 0.1, this.m), man.at), age = fall - lets, vx = (q[0] - before[0]) * 7 + (man.turn - 0.5) * 2, vz = (q[2] - before[2]) * 7 + (man.luck - 0.5) * 2, floor = this.floor(q[0] + vx * 0.8, q[2] + vz * 0.8), end = Math.sqrt(Math.max(0.01, (q[1] - floor) / 4.9)), air = Math.min(age, end);
    this.put(i, q[0] + vx * air, Math.max(floor, q[1] - 4.9 * air * air), q[2] + vz * air, heading + man.turn * 6 + (age < end ? age * 2 : end * 2), A.death, 0, age < end ? 0.35 + 0.3 * (age / end) : Math.min(0.999, 0.65 + (age - end) * 1.5));
  }
}
