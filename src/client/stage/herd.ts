import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';
import { stageHorse } from '../characters/army/index.ts';
import { COUNT, horse, stall, WAYS, type Way } from '../../../content/missions/15-open-gym/herd.ts';
import { LOOSE_ONES, RIDE, runs } from '../../../content/missions/15-open-gym/ride.ts';
import type { Frame } from './score.ts';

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
    // The last horses are over the hills after fifty seconds, and nobody comes back into the gym. Whoever begins after the stampede finds the stalls empty.
    if (start === undefined ? f.is('stable', 'ready', 'stampede') : now < 50)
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
  /** The four saddled mounts are real vehicles from the start. These are the loose ones that run before them, and they are there as long. */
  private company(f: Frame, ctx: ClientContext, drawn: Set<number>) {
    const go = f.cues.get('ride/go'), t = go === undefined ? -1 : (f.s.tick - 1 + ctx.alpha - go) / 30 - 0.4;
    if (go === undefined ? f.is('officers', 'ridge', 'last', 'complete') : t > RIDE + 6) return;
    for (let k = 0; k < LOOSE_ONES.length; k++) {
      const h = runs(k, t);
      if (!h) continue;
      drawn.add(70 + k);
      stageHorse(ctx, 110 + k, { position: h.at, yaw: h.yaw, speed: h.speed, graze: t > 0 || f.has('herd/hush') ? 0 : 0.2, barding: COATS[(k + 1) % COATS.length] });
    }
  }
}
