import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Frame } from '../score.ts';
import { Fires, type Blaze } from './fires.ts';

/** One torch of a lane: where it is by now, and whether it has been thrown. */
export interface Torch { at: Vec3; seed: number; fall: number; yaw: number }
/**
 * The line a rider is going to take. Men run along it and throw torches down on both sides, from his end to the other, so
 * that it is a lane of fire a second before he is in it. missions/04.ts puts the poles, this the fire on them.
 */
export function torches(f: Frame): Torch[] {
  const list: Torch[] = [];
  for (const L of [0, 1]) {
    if (!f.active('laneA' + L)) continue;
    const a = f.at('laneA' + L), b = f.at('laneB' + L), t = f.age('rider/lane' + L), long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const nx = (b[2] - a[2]) / long, nz = -(b[0] - a[0]) / long, n = Math.max(4, Math.min(9, Math.round(long / 3)));
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
      const u = (k + 0.5 + s * 0.12) / n, born = t - 0.1 - k * (1.05 / n);
      if (born < 0) continue;
      const fall = Math.min(1, born / 0.35);
      list.push({ at: [a[0] + (b[0] - a[0]) * u + nx * s * 1.75, a[1] + 0.12 + 1.5 * (1 - fall * fall), a[2] + (b[2] - a[2]) * u + nz * s * 1.75], seed: k * 3 + s + L * 31, fall, yaw: (k * 2.4 + s + L) % 6.28 });
    }
  }
  return list;
}
export class Lanes {
  private readonly fires: Fires; private count = 0;
  constructor(ctx: ClientContext) { this.fires = new Fires(ctx, 40, ctx.tier === 'low' ? 4 : 9); }
  update(f: Frame, eye: ClientContext['camera']['position']) {
    const list = torches(f);
    if (!list.length && !this.count) return;
    this.count = list.length;
    this.fires.set(list.map(({ at, seed }): Blaze => ({ at: [at[0], at[1] + 0.05, at[2]], size: 0.72 + (Math.abs(seed) % 3) * 0.09, seed })));
    this.fires.update(eye);
  }
  dispose() { this.fires.dispose(); }
}
