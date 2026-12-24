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
/** The part it burns on, the place in the tower's metres, how large, and how far the fire has to have come. */
const SPOTS: [part: string, at: Vec3, size: number, from: number, column?: true][] = [
  ['sideL', [-3, 5.6, -1.4], 1.25, 0.02], ['front', [-1.7, 6, -3.3], 1.3, 0.08], ['sideL', [-2.9, 8.3, 0.4], 1.5, 0.2], ['front', [0.9, 8.4, -3.05], 1.5, 0.3],
  ['sideR', [2.95, 7.2, -0.3], 1.6, 0.4], ['front', [-2.75, 10.3, -2.6], 1.3, 0.5], ['sideL', [-3, 11, 1.3], 1.6, 0.56], ['headSides', [2.85, 15.4, 0.7], 1.7, 0.7],
  ['headFront', [-1.3, 16, -3.15], 1.8, 0.76], ['headSides', [-2.85, 16.2, -0.4], 1.7, 0.84], ['roof', [-0.6, 18.7, -0.8], 2.4, 0.88, true], ['roof', [0.9, 19.3, 1.5], 2.5, 0.94],
];
/** Which of them lie on the same side, so that the fire can run from one to the other. */
const LINKS: [number, number][] = [[0, 2], [2, 6], [1, 3], [1, 5], [0, 5], [3, 5], [4, 7], [6, 9], [8, 9], [7, 8], [9, 10], [10, 11], [7, 11]];
/** How long the wreck burns on in the road. */
const AFTER = 62;

export class Inferno {
  /** How far it has come, 0 to 1. */
  level = 0;
  private owed = 0; private tongues = 0; private rags = 0; private seen = false; private landed = false; private readonly can: T.Mesh; private readonly r = rand(808); private readonly q = new T.Quaternion(); private readonly v = new T.Vector3(); private readonly one = new T.Vector3(1, 1, 1); private burst = false;
  constructor(scene: T.Object3D) {
    const b = new Build(0); b.beam('paint', 0x8f1f16, [0, -0.17, 0], [0, 0.15, 0], 0.3, 0.15); b.rod('paint', 0x6d1610, [[-0.09, 0.15, 0], [-0.07, 0.22, 0], [0.07, 0.22, 0], [0.09, 0.15, 0]], 0.03, 1, 5); b.rod('cloth', 0x8a7f68, [[0.1, 0.15, 0], [0.14, 0.26, 0.02]], 0.05, 1, 5);
    this.can = new T.Mesh(b.bake(), skin()); this.can.matrixAutoUpdate = false; this.can.visible = false; this.can.castShadow = true; this.can.name = 'siege/can'; scene.add(this.can);
  }
  reset() { this.level = 0; this.seen = this.landed = this.burst = false; this.owed = this.rags = this.tongues = 0; }
  /** What it should have come to by now. Everybody works it out from the same signals, so it is the same for a crew. */
  private goal(f: Frame, fall: number) {
    if (fall >= 0) return Math.min(1, 0.86 + fall * 0.07);
    const t = f.has('tower/burns') ? f.age('tower/burns') - FLIGHT : -1;
    if (f.has('hook/taut')) return 0.86;
    return t <= 0 ? 0 : Math.min(0.66, 0.03 + t * 0.031);
  }
  /** `where` is the place of a point of a part, wherever that part is by now. */
  update(f: Frame, ctx: ClientContext, dt: number, tower: SiegeTower, now: T.Matrix4, fall: number, thrower: Vec3) {
    const goal = this.goal(f, fall), fx = combatFor(ctx)?.fx, t = f.has('tower/burns') ? f.age('tower/burns') : -1;
    // Somebody who comes late, or back from a checkpoint, does not see it catch fire again.
    if (!this.seen) { this.seen = true; this.level = goal; this.landed = fall > LANDS; }
    this.level += Math.max(-dt * 2, Math.min(dt * (fall >= 0 ? 0.2 : 0.12), goal - this.level));
    this.throw(t, now, thrower, fx);
    const over = fall - LANDS, left = over < 0 ? 1 : Math.max(0, 1 - over / AFTER);
    tower.burn(this.level);
    if (!fx || this.level < 0.01 || left <= 0) return;
    const { particles } = fx, { r } = this;
    for (const [i, [part, at, size, from, column]] of SPOTS.entries()) {
      const grown = Math.min(1, Math.max(0, (this.level - from) / 0.13)) * (over < 0 ? 1 : 0.45 + 0.4 * left); if (grown < 0.08) continue;
      // In the wreck half of them are enough, and rain gets the better of them one after another.
      if (over > 0 && (i % 2 || left * 6 < (i / 2) % 6)) continue;
      const p = tower.where(part, at); fx.ignite(p, size * grown, 0.3, 700 + i, !!column && over < 20);
    }
    // Between them it runs along the wood and the hides, in tongues, so that it is one fire and not twelve.
    this.tongues += dt * (over < 0 ? 26 + 70 * this.level : 14 * left);
    while (this.tongues > 1) {
      this.tongues--; const [i, k] = LINKS[Math.floor(r() * LINKS.length)], [pa, a, sa, fa] = SPOTS[i], [pb, b, , fb] = SPOTS[k]; if (this.level < Math.max(fa, fb) + 0.02) continue;
      const u = r(), m = tower.where(pa, a), n = tower.where(pb, b), life = 0.35 + 0.4 * r();
      const e = particles.emit(TILE.flame + (r() < 0.5 ? 0 : 1), [m[0] + (n[0] - m[0]) * u + (r() - 0.5) * 0.4, m[1] + (n[1] - m[1]) * u + (r() - 0.3) * 0.5, m[2] + (n[2] - m[2]) * u + (r() - 0.5) * 0.4], 0xffb45c, sa * (0.3 + 0.28 * r()), life, 0.8, 2);
      e.vel.set((r() - 0.5) * 0.8, 2 + 2.6 * r(), (r() - 0.5) * 0.8); e.growth = -0.45; e.wind = 0.35;
    }
    // Sparks go up with the heat, and scraps of burning hide with them, more and more.
    this.owed += dt * this.level * (fall >= 0 && over < 0 ? 95 : over < 0 ? 42 : 16 * left);
    while (this.owed > 1) {
      this.owed--; const [part, at, size, from] = SPOTS[Math.floor(r() * SPOTS.length)]; if (this.level < from) continue;
      const p = tower.where(part, at), e = particles.emit(TILE.streak, [p[0] + (r() - 0.5) * size, p[1] + r() * size, p[2] + (r() - 0.5) * size], 0xff8a2a, 0.026 + 0.024 * r(), 1.3 + 1.6 * r(), 0.95, 5);
      e.vel.set((r() - 0.5) * 2.2, 2.4 + r() * 4.6, (r() - 0.5) * 2.2); e.wind = 0.7; e.stretch = 0.014; e.drag = 0.4;
    }
    this.rags += dt * (this.level > 0.6 && over < 0 ? (fall >= 0 ? 9 : 2.6) : 0);
    while (this.rags > 1) {
      this.rags--; const [part, at] = SPOTS[6 + Math.floor(r() * 6)], p = tower.where(part, at), e = particles.emit(TILE.flame + (r() < 0.5 ? 0 : 1), p, 0xffa557, 0.3 + 0.3 * r(), 1.5 + r(), 0.85, 1.6);
      e.vel.set((r() - 0.5) * 3.4, 1 + r() * 2, (r() - 0.5) * 3.4); e.gravity = 4.2; e.drag = 0.7; e.wind = 0.5; e.growth = -0.12;
    }
    if (over >= 0 && !this.landed) { this.landed = true; for (let k = 0; k < 5; k++) this.sparks(fx, tower.where('frameHigh', [0, 3 + k * 3.4, 0]), 26, 7.5); }
  }
  /** A burst of sparks: where it lands, and where a bus goes through what is left. */
  sparks(fx: NonNullable<ReturnType<typeof combatFor>>['fx'], at: Vec3, count: number, speed: number) {
    const { r } = this;
    for (let i = 0; i < count; i++) { const a = r() * 6.283, up = 0.3 + r() * 0.9, e = fx.particles.emit(TILE.streak, [at[0], at[1] + 0.4, at[2]], 0xff9232, 0.03 + 0.03 * r(), 0.9 + 1.5 * r(), 0.95, 5); e.vel.set(Math.cos(a) * speed * r(), speed * up, Math.sin(a) * speed * r()); e.gravity = 5; e.drag = 0.5; e.wind = 0.4; e.stretch = 0.016; }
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
