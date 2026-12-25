import { render, type LocalLight } from '../../render/api.ts';
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { BLOCKS, local, seats } from '../../../../content/missions/04-new-year/places.ts';
import { WON } from '../../../../content/missions/04-new-year/crowd.ts';
import type { Frame } from '../score.ts';
import { danger } from './danger.ts';
import { Fires, type Blaze } from './fires.ts';

/**
 * How much the stand likes them, as light. Every block has its torches, and one more is lit for every bit of favour, from
 * the lowest row upwards. A block that is won burns from top to bottom. Nobody needs to be told what that means.
 */
export class Love {
  private readonly fires: Fires; private readonly spots: Vec3[][]; private readonly glow: LocalLight[] = []; private readonly many: number; private readonly under: boolean[][];
  private readonly lit = new Array<number>(BLOCKS.length).fill(0); private shown = '';
  constructor(ctx: ClientContext) {
    this.many = ctx.tier === 'low' ? 8 : 16;
    this.fires = new Fires(ctx, this.many * BLOCKS.length, 0);
    this.spots = BLOCKS.map((_, k) => {
      const own = seats.filter((s) => s.block === k).map((s) => s.at).sort((a, b) => a[1] - b[1]);
      // Evenly up the rows, and anywhere along them.
      return Array.from({ length: this.many }, (_, i) => { const from = Math.floor((i / this.many) * own.length), room = Math.max(1, Math.floor(own.length / this.many)), [x, y, z] = own[Math.min(own.length - 1, from + ((i * 7919 + k * 31) % room))]; return [x, y + 1.95, z] as Vec3; });
    });
    this.under = this.spots.map((list) => list.map((at) => { const [x, , z] = local(at); return !!danger(x, z); }));
    for (const list of this.spots) { const [x, y, z] = list[this.many >> 1]; this.glow.push(render.lights.add({ position: [x, y + 2.2, z], candela: 0, radius: 17, color: 0xff8a3a, flicker: 0.12 })); }
  }
  update(f: Frame) {
    // For midnight everybody who has one lights it. When the mast goes those below it let go of theirs, and the rest when they run.
    const night = f.is('The tower') && !f.has('mast/down'), gone = f.has('mast/falls') ? f.age('mast/falls') : -1, over = !night && (f.has('ring/burns') || f.has('stadium/salvo') || f.is('Out', 'complete')) || gone > 11;
    BLOCKS.forEach((_, k) => {
      const [level, favour] = f.s.props?.find((p) => p.id === 'mood' + k)?.position ?? [0, 0];
      const want = over || level === 3 ? 0 : night ? this.many : Math.max(0, Math.min(1, favour / WON)) * this.many;
      // One after another, not all at once: each is lit from the one beside it.
      this.lit[k] += Math.max(-0.12, Math.min(0.05, want - this.lit[k]));
      this.glow[k].candela = 46 * Math.floor(this.lit[k] + 0.02);
    });
    const drop = gone > 0.8, key = this.lit.map((n) => Math.floor(n + 0.02)).join() + drop;
    if (key === this.shown) return;
    this.shown = key;
    const list: Blaze[] = [];
    this.spots.forEach((spots, k) => spots.slice(0, Math.floor(this.lit[k] + 0.02)).forEach((at, i) => { if (!drop || !this.under[k][i]) list.push({ at, size: 0.62 + (i % 3) * 0.08, seed: i + k * 17 }); }));
    this.fires.set(list);
  }
  dispose() { this.fires.dispose(); for (const l of this.glow) l.remove(); }
}
