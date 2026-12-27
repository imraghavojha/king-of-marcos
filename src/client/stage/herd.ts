import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';
import { stageHorse } from '../characters/army/index.ts';
import { COUNT, horse, stall, WAYS, type Way } from '../../../content/missions/15-open-gym/herd.ts';
import { gone, GAP, LENGTH as LONG, RIDE, stable, stands, way } from '../../../content/missions/15-open-gym/ride.ts';
import type { Frame } from './score.ts';

/** Horses without riders that run with them: metres ahead of the first rider, and to the side. Behind the last one three more. */
const COMPANY = [[4.6, 0.75], [8.4, -0.7], [12.6, 0.4], [16.4, -0.5], [21, 0.8], [-GAP * 3 - 4.4, -0.6], [-GAP * 3 - 8, 0.7], [-GAP * 3 - 12.4, 0]] as const;

/** As many as a machine draws with their own bones. The nearest ones are taken. */
const SHOWN = { high: 36, medium: 22, low: 12 } as const;
const COATS = ['none', 'cloth', 'none', 'cloth', 'mail'] as const;
export const wayOf = (f: Frame): Way => WAYS.find((w) => f.has('herd/' + w)) ?? 'court';

/** Mission 15: the king's horses, first in their stalls and then all at once. Where they are is in the mission's herd.ts. */
export class Herd {
  private readonly shown = new Set<number>();
  private readonly heads = new Float32Array(COUNT).fill(0.6);
  update(f: Frame, ctx: ClientContext, dt: number) {
    const eye = ctx.camera.position, start = f.cues.get('herd/go'), now = (f.s.tick - 1 + ctx.alpha - (start ?? 0)) / 30, to = wayOf(f), list: { k: number; at: Vec3; yaw: number; speed: number; far: number }[] = [];
    // The last horses are over the hills after fifty seconds, and nobody comes back into the gym.
    if (start === undefined ? !f.is('officers', 'ridge', 'last', 'complete') : now < 50)
      for (let k = 0; k < COUNT; k++) {
        const h = start === undefined ? { ...stall(k), speed: 0 } : horse(k, to, now);
        if (h) list.push({ k, ...h, far: (h.at[0] - eye.x) ** 2 + (h.at[2] - eye.z) ** 2 });
      }
    list.sort((a, b) => a.far - b.far);
    const drawn = new Set<number>(), up = f.has('herd/hush');
    for (const h of list.slice(0, SHOWN[ctx.tier])) {
      if (h.far > 150 ** 2) break;
      // A horse knows you are there before a man does.
      const near = f.s.players.some((p) => Math.hypot(p.position[0] - h.at[0], p.position[2] - h.at[2]) < 9), eats = !up && !near && (h.k * 7 + Math.floor(f.t / 6)) % 3 > 0;
      this.heads[h.k] += ((eats ? 0.85 : 0) - this.heads[h.k]) * (1 - Math.exp(-dt * (up ? 9 : 2)));
      const y = ctx.level?.world.groundHeight(h.at[0], h.at[2], h.at[1] + 0.9) ?? h.at[1];
      stageHorse(ctx, 40 + h.k, { position: [h.at[0], Math.abs(y - h.at[1]) < 1.2 ? y : h.at[1], h.at[2]], yaw: h.yaw, speed: h.speed, graze: h.speed > 0.5 ? 0 : this.heads[h.k], barding: COATS[h.k % COATS.length] });
      drawn.add(h.k);
    }
    this.company(f, ctx, drawn);
    for (const k of this.shown) if (!drawn.has(k)) stageHorse(ctx, 40 + k, null);
    this.shown.clear();
    for (const k of drawn) this.shown.add(k);
  }
  /** The ride: the four with saddles until they are vehicles, and those that run with them. */
  private company(f: Frame, ctx: ClientContext, drawn: Set<number>) {
    if (f.is('stable', 'stampede', 'ride')) stands.forEach((_, k) => {
      if (f.is('ride') && k < f.s.players.length) return;
      const { at, yaw } = stable(k, f.s.players.length);
      drawn.add(60 + k);
      stageHorse(ctx, 100 + k, { position: at, yaw, speed: 0, graze: 0.15, barding: 'cloth' });
    });
    const go = f.cues.get('ride/go'), t = go === undefined ? 0 : (f.s.tick - 1 + ctx.alpha - go) / 30 - 0.4;
    if (!f.is('ride') && !(go !== undefined && t < RIDE + 6)) return;
    COMPANY.forEach(([ahead, side], k) => {
      // Those in front go first, and on the grass they spread.
      const own = Math.max(0, t + (ahead > 0 ? 0.35 : -0.2)), over = Math.max(0, t - RIDE), d = gone(own) + ahead + over * 11.5, wide = d > LONG - 62 ? 1 + (d - (LONG - 62)) * 0.09 : 1;
      if (d > LONG + 40) return;
      const a = way(d - 1.1), b = way(d + 1.1), end = way(LONG - 2.4), last = way(LONG), out = Math.max(0, d - LONG), ex = last[0] - end[0], ez = last[2] - end[2], el = Math.hypot(ex, ez) || 1;
      const yaw = out > 0 ? Math.atan2(-ex, -ez) : Math.atan2(a[0] - b[0], a[2] - b[2]), p = way(d), x = p[0] + (ex / el) * out + Math.cos(yaw) * side * wide, z = p[2] + (ez / el) * out - Math.sin(yaw) * side * wide;
      drawn.add(70 + k);
      stageHorse(ctx, 110 + k, { position: [x, p[1], z], yaw, speed: t > 0 ? 11 : 0, graze: t > 0 ? 0 : 0.2, barding: COATS[(k + 1) % COATS.length] });
    });
  }
}
