// Once he lies his legs come down. For every fall: from 0.4 s after he has landed, for a second, the share of the time in which a foot hangs in the air, and how high.
//   node --experimental-strip-types tools/characters/physical/lying.ts horse,car,blast 0,20,90,180,270,340
import { gait } from '../../../src/shared/gait.ts';
import { Body } from '../../../src/client/characters/physical/body.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { real } from './real.ts';

export interface Lying { what: string; from: number; /** Seconds looked at. */ lay: number; /** Share of them with a foot more than 0.3 m over the ground. */ up: number; /** The highest, m. */ high: number }
export async function lying(what: 'horse' | 'car' | 'blast', from: number, rhythm?: readonly number[]): Promise<Lying> {
  const was = gait.on, show = Body.prototype.show; let last = 0, lay = 0, up = 0, high = 0; gait.on = true;
  Body.prototype.show = function (pose) { show.call(this, pose); const dt = Math.max(0, this.time - last); last = this.time; if (this.state !== 'down' || this.grounded < 0.4 || this.grounded > 1.4) return;
    const p = this.out.p, y = Math.max(p[J.footL * 3 + 1], p[J.footR * 3 + 1]); lay += dt; if (y > 0.3) up += dt; high = Math.max(high, y); };
  try { await real(what, from, 1, { ...(what === 'car' && { speed: 25 / 3.6 }), rhythm, close: true, still: 36 }); } finally { Body.prototype.show = show; gait.on = was; }
  return { what, from, lay: +lay.toFixed(2), up: lay ? +(up / lay).toFixed(2) : 1, high: +high.toFixed(2) };
}
if (import.meta.main) for (const w of (process.argv[2] ?? 'horse,car,blast').split(',')) { const r = []; for (const f of (process.argv[3] ?? '0,20,90,180,270,340').split(',')) r.push(await lying(w as 'horse', +f)); console.log(process.env.NAME ?? '', w, r.map((x) => `${x.from}: ${Math.round(x.up * 100)}% ${x.high} m (${x.lay} s)`).join('  ')); }
