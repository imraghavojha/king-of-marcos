import { toWorld, type Piece, type Pose } from '../../shared/course.ts';
import { combatFor } from '../combat/index.ts';
import type { ClientContext } from '../core/context.ts';

// Dust that is pressed out of a gap (`blows` in src/shared/course.ts): two decks strike each other, and the air between them has to go
// somewhere. It comes out along the whole edge at once, flat and fast, stops after a few metres and sinks with them. It is what
// shows from far away that it is storeys that fall. Never a cloud: whatever is above and below the gap has to stay in sight.

type Blow = NonNullable<Piece['blows']>[number];
const TINTS = [0xe6d2b2, 0xd6c19f, 0xeedcbf];
/** Seconds one of them lasts, and in how many goes. */
const LASTS = 0.3, GOES = 3;
export class Presses {
  private readonly done = new Map<string, number>();
  /** Where each piece was, and when: how fast it falls. */
  private readonly was = new Map<number, [age: number, y: number, falls: number]>();
  /** `age` in seconds since piece `i` began. */
  update(i: number, blows: readonly Blow[], age: number, pose: Pose, ctx: ClientContext) {
    const fx = combatFor(ctx)?.fx, last = this.was.get(i);
    if (!last || age < last[0] || age > last[0] + 0.03) this.was.set(i, [age, pose.p[1], last && age > last[0] && age < last[0] + 0.5 ? (pose.p[1] - last[1]) / (age - last[0]) : 0]);
    const falls = this.was.get(i)![2];
    blows.forEach((b, n) => {
      const key = `${i}/${n}`, s = age - b.t;
      if (s < 0 || s > LASTS + 0.5) { this.done.delete(key); return; }
      const goes = Math.min(GOES, 1 + Math.floor((s / LASTS) * GOES));
      let gone = this.done.get(key) ?? (s > 0.4 ? GOES : 0);
      if (!fx || gone >= goes) { this.done.set(key, gone); return; }
      const { r } = pose, random = fx.particles.random, force = b.force ?? 1, from = toWorld(pose, b.a), to = toWorld(pose, b.b), wide = Math.hypot(to[0] - from[0], to[2] - from[2]);
      const long = Math.hypot(...b.out), x = b.out[0] / long, z = b.out[1] / long, out = [r[0] * x + r[6] * z, r[2] * x + r[8] * z];
      if (b.wide) {
        // Seen from eighty metres, small ones were rows of balls on the front. These are wider than the gaps between them, thin, and there are two rows of them.
        const n = Math.max(2, Math.round((wide / b.wide) * (ctx.tier === 'low' ? 0.8 : 1.35)));
        for (; gone < Math.min(goes, 2); gone++) for (let k = 0; k < n; k++) {
          const u = (k + random.next()) / n, fast = (2.5 + random.next() * 4) * force, size = b.wide * (0.45 + random.next() * 0.35);
          const puff = fx.haze.puff([from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + (random.next() - 0.3) * b.wide * 0.5, from[2] + (to[2] - from[2]) * u],
            [out[0] * fast, b.sinks ? falls * (0.75 + random.next() * 0.2) : 0.6 + random.next() * 1.2, out[1] * fast], size, (b.sinks ? 1.1 : 2.6) + random.next() * 1.1, TINTS[k % 3], (b.sinks ? 0.34 : 0.5) + random.next() * 0.12, b.wide * (b.sinks ? 0.8 : 1.3), b.sinks ? 1.5 : 1.25);
          puff.drag = b.sinks ? 0.35 : 0.8; puff.wind = 0.1; puff.gravity = b.sinks ? 6 : 0; if ('stays' in puff) puff.stays = puff.earth = true;
        }
        this.done.set(key, goes);
        return;
      }
      const count = Math.max(2, Math.round((wide / 1.9) * (ctx.tier === 'low' ? 0.5 : ctx.tier === 'high' ? 1 : 0.7)));
      for (; gone < goes; gone++) for (let k = 0; k < count; k++) {
        const u = (k + random.next()) / count, fast = (7 + random.next() * 8) * force * (1 - gone * 0.16), aside = (random.next() - 0.5) * 2.4;
        const puff = fx.haze.puff([from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + (random.next() - 0.5) * 0.5, from[2] + (to[2] - from[2]) * u],
          [out[0] * fast - out[1] * aside, random.next() * 0.3 - 0.15, out[1] * fast + out[0] * aside], 0.7 + random.next() * 0.5, 0.95 + random.next() * 0.5, TINTS[k % 3], 0.75 + random.next() * 0.2, 1.9 * force, 1.25);
        // Hardly drawn out: falling, long ones were slanting curtains. It sinks with the deck that has pressed it out. Without weight it hung there as little clouds when the storey was long gone.
        puff.drag = 1.9; puff.wind = 0.1; puff.gravity = 3.6; if ('stays' in puff) puff.stays = puff.earth = true;
      }
      this.done.set(key, gone);
    });
  }
}
