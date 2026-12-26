import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';
import { TILE } from '../combat/particles.ts';
import { dimmed, indoors } from '../combat/shade.ts';
import type { combatFor } from '../combat/index.ts';

type Particles = NonNullable<ReturnType<typeof combatFor>>['fx']['particles'];
type Haze = Pick<NonNullable<ReturnType<typeof combatFor>>['fx']['haze'], 'puff'>;
const GRIT = [0x8b8070, 0x6b6256, 0x978b78, 0x544c40, 0x7b6a54];
interface Source { last: number; owed: number; floor: number; asked: number; dark: number; puffs: number; at?: Vec3 }

/**
 * What a mission calls `dust`. Its note only says where and how large, for as long as it is asked for. From there grit falls, each grain by
 * itself, and thin dust hangs behind it. It used to be one solid prop that was pushed through the air, and every bit in it moved alike.
 */
export class Sift {
  private readonly sources = new Map<string, Source>();
  private left = 0;
  /** When the next cloud may come, from whichever source: together no more than ten in a second. */
  private cloud = -Infinity;
  reset() { this.sources.clear(); this.cloud = -Infinity; }
  /** `sparks`: they come in gusts, white first and then orange, fly on with what throws them, and skip over whatever they fall on. */
  spit(key: string, at: Vec3, size: number, time: number, p: Particles, ctx: ClientContext) {
    const s = this.sources.get(key), r = p.random, dt = s ? Math.max(0, Math.min(0.1, time - s.last)) : 0;
    if (!s) { this.sources.set(key, { last: time, owed: 14 * size, floor: ctx.world.floorBelow?.(at[0], at[2], at[1] + 0.3) ?? -Infinity, asked: time, dark: 1, puffs: 0, at: [...at] }); return; }
    // What throws them moves, and they keep that speed.
    const from = s.at ?? at, move = dt > 0 ? at.map((v, i) => Math.max(-12, Math.min(12, (v - from[i]) / dt)) * 0.6) : [0, 0, 0];
    s.last = time; s.at = [...at];
    const gust = Math.max(0, Math.sin(time * 9 + key.length) + Math.sin(time * 23.7)) ** 2;
    s.owed = Math.min(30, s.owed + dt * 60 * size * gust * (ctx.tier === 'low' ? 0.4 : 1));
    for (; s.owed >= 1 && this.left > 0; s.owed--, this.left -= 0.4) {
      const a = r.next() * 6.283, out = (1 + r.next() * 4.5) * Math.sqrt(size), g = p.emit(TILE.streak, at, r.next() < 0.3 ? 0xffffff : 0xffd29a, 0.012 + r.next() * 0.014, 0.35 + r.next() * r.next() * 1.3, 1, 6.5);
      g.vel.set(Math.cos(a) * out + move[0], r.signed() * 2.5 + 1.5 + move[1], Math.sin(a) * out + move[2]);
      g.stretch = 0.016; g.gravity = 9.81; g.drag = 0.6; g.floor = s.floor + 0.012;
    }
  }
  /** Once a picture. More than this at a time nobody can tell apart, and a fight needs its share of the sheet. */
  begin(ctx: ClientContext, time: number) {
    this.left = ctx.tier === 'low' ? 5 : ctx.tier === 'medium' ? 10 : 16;
    for (const [key, s] of this.sources) if (time - s.last > 1 || time < s.last) this.sources.delete(key);
  }
  fall(key: string, at: Vec3, size: number, yaw: number, time: number, p: Particles, ctx: ClientContext, haze?: Haze) {
    const big = Math.min(size, 2.2), few = ctx.tier === 'low' ? 0.45 : 1;
    let s = this.sources.get(key);
    // The first moment brings the most.
    if (!s) this.sources.set(key, (s = { last: time, owed: 9 * big, floor: -Infinity, asked: -1, dark: 1, puffs: -1 }));
    s.owed = Math.min(12, s.owed + Math.max(0, Math.min(0.1, time - s.last)) * 24 * big * few);
    s.last = time;
    if (time - s.asked > 0.25) {
      s.asked = time;
      s.dark = indoors(ctx, at);
      s.floor = ctx.world.floorBelow?.(at[0], at[2], at[1] + 0.3) ?? ctx.world.groundHeight(at[0], at[2]);
    }
    const r = p.random, c = Math.cos(yaw), n = Math.sin(yaw);
    if (time < this.cloud - 1) this.cloud = -Infinity;
    // Whoever asks for more than an arm's length means a cloud: it swells, rolls outwards a little and thins.
    if (haze && size > 1.1 && time > this.cloud && time - s.puffs > 0.28) {
      s.puffs = time; this.cloud = time + (ctx.tier === 'low' ? 0.25 : 0.1);
      const wide = Math.min(size, 4), a = r.next() * 6.283, out = r.next() * 0.5 * wide;
      haze.puff([at[0] + Math.cos(a) * out, Math.max(s.floor + 0.3, at[1] + r.signed() * 0.25 * wide), at[2] + Math.sin(a) * out], [Math.cos(a) * 0.9, 0.15 + r.next() * 0.35, Math.sin(a) * 0.9], 0.45 * wide, 1.3 + r.next() * 0.9, dimmed(r.next() < 0.5 ? 0x9b9184 : 0x857b6e, Math.max(0.6, s.dark)), 0.36, 0.7 * wide);
    }
    for (; s.owed >= 1 && this.left > 0; s.owed--, this.left--) {
      const a = r.next() * 6.283, out = Math.sqrt(r.next()) * size, u = Math.cos(a) * out * 1.6, w = Math.sin(a) * out * 0.9, from: Vec3 = [at[0] + u * c + w * n, Math.max(s.floor + 0.04, at[1] + r.signed() * 0.7 * size), at[2] - u * n + w * c];
      const kind = r.next(), tone = dimmed(GRIT[Math.floor(r.next() * GRIT.length)], s.dark);
      if (kind < 0.26) {
        const wisp = p.emit(TILE.smoke, from, tone, 0.16 + 0.22 * big, 1.1 + r.next() * 1.1, 0.34);
        wisp.vel.set(r.signed() * 0.3, -0.35 - r.next() * 0.4, r.signed() * 0.3);
        wisp.gravity = 0.5; wisp.drag = 0.9; wisp.growth = 0.5 + 0.7 * big; wisp.wind = 0.35;
        continue;
      }
      // Most of it no larger than a fingernail, now and then a flat scale or a splinter.
      const long = kind > 0.9, grain = p.emit(long ? TILE.splinter + (r.next() < 0.5 ? 0 : 1) : TILE.lump + Math.floor(r.next() * 4), from, tone, long ? 0.05 + r.next() * 0.09 : 0.008 + r.next() ** 4 * 0.05, 0.7 + r.next() * 0.7, 1);
      grain.vel.set(r.signed() * 0.5, -0.3 - r.next() * 1.1, r.signed() * 0.5);
      // What falls fast is a short line to the eye, and what is as small as that nobody misses once it lies.
      if (!long && grain.size < 0.03) grain.stretch = 0.022;
      grain.gravity = 9.81; grain.drag = 0.4; grain.spin = r.signed() * 9; grain.floor = s.floor + 0.015;
    }
  }
}
