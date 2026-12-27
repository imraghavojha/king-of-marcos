import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { combatFor } from '../../combat/index.ts';
import { TILE } from '../../combat/particles.ts';
import type { Frame } from '../score.ts';
import { Build, rand } from './build.ts';
import { LANDS, point, skin, type SiegeTower } from './tower.ts';

// The tower burns. Flames, smoke and the light they throw are the game's own fire (`fx.ignite`): this file only says where, how large
// and when. It starts low on the side towards the bus, climbs while they fight above it, stands round the fighting floor when the
// cable is on, and is one torch by the time it goes over. Nobody is hurt by it, and it never burns where somebody has to walk.

/** Seconds a petrol can needs from Lee's hand to the hides. */
export const FLIGHT = 1.3;
/** Where the can bursts, in the tower's metres. */
const BURST: Vec3 = [-2.7, 6.4, -2.2];
/**
 * The part it burns on, the place in the tower's metres, how large, how far the fire has to have come, and when it has nothing left there.
 * The first ones lie below the wall and are only a glow and smoke. From a third on it burns where those who are up there see it: on the
 * walls below the open sides of the fighting floor, at the corner posts, and above its door. Never beside them: there it hangs in the air.
 */
const SPOTS: { part: string; at: Vec3; size: number; from: number; until?: number; column?: true }[] = [
  { part: 'sideL', at: [-3, 5.6, -1.4], size: 1.25, from: 0.02, until: 0.5 }, { part: 'front', at: [-1.7, 6, -3.3], size: 1.3, from: 0.06, until: 0.56 }, { part: 'sideL', at: [-2.95, 8.3, 0.4], size: 1.5, from: 0.12, until: 0.8 },
  { part: 'front', at: [0.9, 8.4, -3.05], size: 1.5, from: 0.18, until: 0.86 }, { part: 'sideR', at: [3, 7.2, -0.3], size: 1.6, from: 0.24 }, { part: 'sideL', at: [-2.6, 10.6, 1.8], size: 1.3, from: 0.29, until: 0.86 },
  { part: 'headFront', at: [-1.5, 15.3, -3.3], size: 1.6, from: 0.35 }, { part: 'sideR', at: [2.6, 10.6, -1.8], size: 1.3, from: 0.42 }, { part: 'headSides', at: [2.95, 15.4, 0.7], size: 1.7, from: 0.5 },
  { part: 'headFront', at: [1.3, 16.6, -3.25], size: 1.8, from: 0.57 }, { part: 'headSides', at: [-2.95, 16.2, -0.4], size: 1.7, from: 0.64 }, { part: 'roof', at: [-0.6, 18.7, -0.8], size: 2.4, from: 0.8, column: true }, { part: 'roof', at: [0.9, 19.3, 1.5], size: 2.5, from: 0.9 },
];
/** Which of them lie on the same side, so that the fire can run from one to the other. */
const LINKS: [number, number][] = [[0, 2], [1, 3], [2, 5], [3, 6], [4, 7], [5, 6], [5, 10], [7, 8], [6, 9], [8, 9], [6, 10], [9, 11], [10, 11], [8, 12], [11, 12]];
/** How long the wreck burns on in the road. */
const AFTER = 62;

export class Inferno {
  /** How far it has come, 0 to 1. */
  level = 0;
  private owed = 0; private tongues = 0; private rags = 0; private seen = false; private landed = false; private flared = false; private readonly can: T.Mesh; private readonly r = rand(808); private readonly q = new T.Quaternion(); private readonly v = new T.Vector3(); private readonly one = new T.Vector3(1, 1, 1); private burst = false;
  constructor(scene: T.Object3D) {
    const b = new Build(0); b.beam('paint', 0x8f1f16, [0, -0.17, 0], [0, 0.15, 0], 0.3, 0.15); b.rod('paint', 0x6d1610, [[-0.09, 0.15, 0], [-0.07, 0.22, 0], [0.07, 0.22, 0], [0.09, 0.15, 0]], 0.03, 1, 5); b.rod('cloth', 0x8a7f68, [[0.1, 0.15, 0], [0.14, 0.26, 0.02]], 0.05, 1, 5);
    this.can = new T.Mesh(b.bake(), skin()); this.can.matrixAutoUpdate = false; this.can.visible = false; this.can.castShadow = true; this.can.name = 'siege/can'; scene.add(this.can);
  }
  /** Where each spot was a picture ago, and how fast it goes. What burns on falling wood falls with it; left behind it hung in the sky as round balls. */
  private readonly was: (Vec3 | undefined)[] = []; private readonly rush: Vec3[] = SPOTS.map((): Vec3 => [0, 0, 0]);
  reset() { this.was.length = 0; for (const v of this.rush) v.fill(0); this.level = 0; this.seen = this.landed = this.burst = false; this.owed = this.rags = this.tongues = 0; }
  /** What it should have come to by now. Everybody works it out from the same signals, so it is the same for a crew. */
  private goal(f: Frame, fall: number) {
    if (fall >= 0) return Math.min(1, 0.86 + fall * 0.07);
    const t = f.has('tower/burns') ? f.age('tower/burns') - FLIGHT : -1;
    if (f.has('hook/taut')) return 0.86;
    return t <= 0 ? 0 : Math.min(0.7, 0.03 + t * 0.044);
  }
  /** `where` is the place of a point of a part, wherever that part is by now. */
  update(f: Frame, ctx: ClientContext, dt: number, tower: SiegeTower, now: T.Matrix4, fall: number, thrower: Vec3) {
    const goal = this.goal(f, fall), fx = combatFor(ctx)?.fx, t = f.has('tower/burns') ? f.age('tower/burns') : -1;
    // Somebody who comes late, or back from a checkpoint, does not see it catch fire again.
    if (!this.seen) { this.seen = true; this.level = goal; this.landed = fall > LANDS; }
    this.level += Math.max(-dt * 2, Math.min(dt * (fall >= 0 ? 0.2 : 0.12), goal - this.level));
    this.throw(t, now, thrower, fx);
    const over = fall - LANDS, left = over < 0 ? 1 : Math.max(0, 1 - over / AFTER);
    tower.burn(this.level, 1 - left);
    if (!fx || this.level < 0.01 || left <= 0) return;
    const { particles } = fx, { r, rush } = this;
    if (dt > 0) for (const [i, { part, at }] of SPOTS.entries()) {
      const p = tower.where(part, at), q = this.was[i], v = rush[i], k = Math.min(1, dt * 14); this.was[i] = [p[0], p[1], p[2]];
      // Further than that in one picture is a checkpoint and no fall.
      for (let j = 0; j < 3; j++) { const now = q ? (p[j] - q[j]) / dt : 0; v[j] += ((Math.abs(now) < 40 ? now : 0) - v[j]) * k; }
    }
    // Between the two rushes of the breach something inside it gives way, and it flares up over the whole field.
    const flares = f.has('breach/breath') ? Math.max(0, 1 - f.age('breach/breath') / 2.8) : 0;
    if (flares > 0.9 && !this.flared) for (const y of [11, 15, 18]) this.sparks(fx, tower.where('frameHigh', [0, y, 0]), 24, 8);
    this.flared = flares > 0;
    // Before the roof catches, the hottest hides are the ones beside the bridge.
    // The light goes out with the falling roof. No boost to the wreck in the street.
    const hot = Math.min(1, Math.max(0, (this.level - 0.18) / 0.22)) * Math.min(1, Math.max(0, (LANDS - fall) / 2));
    const crown = Math.min(1, Math.max(0, (this.level - 0.5) / 0.22)), roof = Math.min(1, Math.max(0, (this.level - 0.86) / 0.12));
    const fast = (i: number) => Math.hypot(...rush[i]);
    for (const [i, { part, at, size, from, until = 9, column }] of SPOTS.entries()) {
      const grown = Math.min(1, Math.max(0, (this.level - from) / 0.13)) * Math.min(1, Math.max(0, (until - this.level) / 0.08)) * (over < 0 ? 1 : 0.45 + 0.4 * left); if (grown < 0.08) continue;
      // In the wreck half of them are enough, and rain gets the better of them one after another.
      if (over > 0 && (i % 2 || left * 6 < (i / 2) % 6)) continue;
      // A small fire has a lamp of its own that throws no shadow. Six of those under the boards lit every plank from below, as gold as the next. So on the ground one
      // in two is large enough (1.2 m) for the one fire light that throws shadows, which stands outside: under the wreck it comes in through the gaps. The others are low.
      const wide = over < 0 ? size * grown * (1 + 0.55 * flares) : i % 4 ? 0.42 * (0.4 + 0.6 * left) : left > 0.35 ? 1.25 + 0.35 * left : 0.42;
      if (fast(i) > 6) continue;
      const power = 1 + hot * ((i === 5 || i === 6 ? 19 : 3) * (1 - crown) + 13 * crown + 12 * roof);
      const p = tower.where(part, at); fx.ignite(p, wide, 0.3, 700 + i, !!column && over < 20, false, power);
    }
    // A flat flame before the lens shows its edge. So none begins within a few metres of it: there the shared flames do the work.
    const eye = ctx.camera.position, close = (p: Vec3, metres: number) => (p[0] - eye.x) ** 2 + (p[1] - eye.y) ** 2 + (p[2] - eye.z) ** 2 < metres * metres;
    // Between them it runs along the wood and the hides, in tongues, so that it is one fire and not twelve.
    const falls = over < 0 && Math.max(fast(6), fast(11)) > 6; this.tongues += dt * (over < 0 ? 26 + 70 * this.level + (falls ? 60 : 0) + 90 * flares : 14 * left);
    while (this.tongues > 1) {
      this.tongues--; const [i, k] = LINKS[Math.floor(r() * LINKS.length)], { part: pa, at: a, size: sa, from: fa, until = 9 } = SPOTS[i], { part: pb, at: b, from: fb } = SPOTS[k]; if (this.level < Math.max(fa, fb) + 0.02 || this.level > until) continue;
      const u = r(), m = tower.where(pa, a), n = tower.where(pb, b), go = rush[i].map((v, j) => v + (rush[k][j] - v) * u), life = (0.35 + 0.4 * r()) * (falls ? 0.6 : 1); if (close([m[0] + (n[0] - m[0]) * u, m[1] + (n[1] - m[1]) * u, m[2] + (n[2] - m[2]) * u], 4.5)) continue;
      const e = particles.emit(TILE.flame + (r() < 0.5 ? 0 : 1), [m[0] + (n[0] - m[0]) * u + (r() - 0.5) * 0.4, m[1] + (n[1] - m[1]) * u + (r() - 0.3) * 0.5, m[2] + (n[2] - m[2]) * u + (r() - 0.5) * 0.4], 0xffb45c, sa * (0.3 + 0.28 * r()), life, 0.8, 2);
      e.vel.set((r() - 0.5) * 0.8 + go[0] * 0.85, (falls ? 0.6 : 2 + 2.6 * r()) + go[1] * 0.85, (r() - 0.5) * 0.8 + go[2] * 0.85); e.growth = falls ? -0.8 : -0.45; e.wind = 0.35;
    }
    // Sparks go up with the heat, and scraps of burning hide with them, more and more.
    this.owed += dt * this.level * (fall >= 0 && over < 0 ? 95 : over < 0 ? 42 + 130 * flares : 16 * left);
    while (this.owed > 1) {
      this.owed--; const { part, at, size, from, until = 9 } = SPOTS[Math.floor(r() * SPOTS.length)]; if (this.level < from || this.level > until) continue;
      const p = tower.where(part, at), e = particles.emit(TILE.streak, [p[0] + (r() - 0.5) * size, p[1] + r() * size, p[2] + (r() - 0.5) * size], 0xff8a2a, 0.014 + 0.016 * r() * r(), 1.3 + 1.6 * r(), 0.95, 5);
      e.vel.set((r() - 0.5) * 2.2, 2.4 + r() * 4.6, (r() - 0.5) * 2.2); e.wind = 0.7; e.stretch = 0.014; e.drag = 0.4;
    }
    this.rags += dt * (this.level > 0.5 && over < 0 && !falls ? (fall >= 0 ? 9 : 2.6) : 0);
    while (this.rags > 1) {
      this.rags--; const { part, at } = SPOTS[7 + Math.floor(r() * 6)], p = tower.where(part, at); if (close(p, 6)) continue; const e = particles.emit(TILE.flame + (r() < 0.5 ? 0 : 1), p, 0xffa557, 0.1 + 0.14 * r(), 1.3 + r(), 0.85, 1.6);
      e.vel.set((r() - 0.5) * 3.4, 1 + r() * 2, (r() - 0.5) * 3.4); e.gravity = 4.2; e.drag = 0.7; e.wind = 0.5; e.growth = -0.12;
    }
    if (over >= 0 && !this.landed) { this.landed = true; for (let k = 0; k < 5; k++) this.sparks(fx, tower.where('frameHigh', [0, 3 + k * 3.4, 0]), 26, 7.5); }
  }
  /** A burst of sparks: where it lands, and where a bus goes through what is left. */
  sparks(fx: NonNullable<ReturnType<typeof combatFor>>['fx'], at: Vec3, count: number, speed: number) {
    const { r } = this;
    for (let i = 0; i < count; i++) { const a = r() * 6.283, up = 0.3 + r() * 0.9, e = fx.particles.emit(TILE.streak, [at[0], at[1] + 0.4, at[2]], 0xff9232, 0.016 + 0.022 * r() * r(), 0.9 + 1.5 * r(), 0.95, 5); e.vel.set(Math.cos(a) * speed * r(), speed * up, Math.sin(a) * speed * r()); e.gravity = 5; e.drag = 0.5; e.wind = 0.4; e.stretch = 0.016; }
  }
  private throw(t: number, now: T.Matrix4, from: Vec3, fx: NonNullable<ReturnType<typeof combatFor>>['fx'] | undefined) {
    this.can.visible = t >= 0 && t < FLIGHT;
    if (this.can.visible) {
      const k = t / FLIGHT, a: Vec3 = [from[0], from[1] + 1.9, from[2]], b = point(now, BURST), p: Vec3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 4 * 3.1 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
      this.can.matrix.compose(this.v.set(...p), this.q.setFromAxisAngle(this.one.set(0.8, 0.1, 0.6).normalize(), t * 9), this.one.set(1, 1, 1)); this.can.matrixWorldNeedsUpdate = true;
      const e = fx?.particles.emit(TILE.flame, [p[0], p[1] + 0.2, p[2]], 0xffa557, 0.42, 0.22, 0.85, 1.8); if (e) { e.vel.y = 0.8; e.growth = -0.5; }
      this.burst = true;
    } else if (this.burst && t >= FLIGHT) {
      this.burst = false; if (!fx || t > FLIGHT + 0.5) return;
      const at = point(now, BURST); this.sparks(fx, at, 34, 6);
      for (let i = 0; i < 16; i++) { const a = i * 2.399, e = fx.particles.emit(TILE.flame + (i % 2), at, 0xffa557, 0.8 + 0.7 * this.r(), 0.45 + 0.35 * this.r(), 0.85, 2.1); e.vel.set(Math.cos(a) * 3.4 * this.r(), 1.2 + 2.4 * this.r(), Math.sin(a) * 3.4 * this.r()); e.growth = 0.9; e.drag = 1.6; }
    }
  }
  dispose() { this.can.removeFromParent(); this.can.geometry.dispose(); }
}
