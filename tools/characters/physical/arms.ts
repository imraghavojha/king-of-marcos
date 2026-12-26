// How long an arm stands straight up in the air while he lies or gets up, after a rider, a car or a grenade: seconds in one piece in which a hand is more than 0.3 m and steeply above its shoulder, as he is drawn, his hips on the ground.
//   node --experimental-strip-types tools/characters/physical/arms.ts [seeds] [causes] [first seed]
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { real, type Cause } from './real.ts';

export interface Up { cause: Cause; from: number; seed: number; /** Longest, seconds; and seconds after the first moment of the fall at which it ends. */ up: number; at: number; which: 'left' | 'right' | ''; /** Lying in the hands of the body, or getting up. */ when: 'lies' | 'rises' | ''; /** What the hand is about at that moment. */ job: string }
export async function arms(seeds: number, causes: Cause[], first = 1, sides = [0, 45, 90, 135, 180, 225, 270, 315]): Promise<Up[]> {
  const rows: Up[] = [], update = Hook.prototype.update; let now: Up | null = null, t = 0; const run = [0, 0];
  Hook.prototype.update = function (dt, ctx, a, s, mount) { update.call(this, dt, ctx, a, s, mount); const me = this.body; if (!now || !me || (me.body.state !== 'down' && me.rising < 0)) return; t += dt; const { p } = a.pose;
    for (let i = 0; i < 2; i++) { const S = (i ? J.armR : J.armL) * 3, H = (i ? J.handR : J.handL) * 3, y = p[H + 1] - p[S + 1], l = Math.hypot(p[H] - p[S], y, p[H + 2] - p[S + 2]); run[i] = y > 0.3 && y > 0.8 * l && p[1] < 0.4 ? run[i] + dt : 0; if (run[i] > now.up) { now.up = run[i]; now.at = t; now.which = i ? 'right' : 'left'; now.when = me.rising >= 0 ? 'rises' : 'lies'; now.job = (me.body as unknown as { hands: { job: string }[] }).hands[i].job; } } };
  try { for (const cause of causes) for (const from of sides) for (let seed = first; seed < first + seeds; seed++) { now = { cause, from, seed, up: 0, at: 0, which: '', when: '', job: '' }; t = run[0] = run[1] = 0; await real(cause, from, seed, { start: 9 + (seed * 1.7) % 7, beside: ((seed * 3) % 7 - 3) * 0.12 }); rows.push(now); } } finally { Hook.prototype.update = update; }
  return rows;
}
if (process.argv[1]?.endsWith('arms.ts')) { const rows = await arms(+(process.argv[2] ?? 1), (process.argv[3] ?? 'horse').split(',') as Cause[], +(process.argv[4] ?? 1)); for (const r of rows) if (r.up > 0.1) console.log(r.cause, r.from, 'seed', r.seed, 'up', r.up.toFixed(2), r.which, r.when, r.job, 'until', r.at.toFixed(2)); console.log('over 0.25 s', rows.filter((r) => r.up > 0.25).length, 'of', rows.length, 'most', Math.max(...rows.map((r) => r.up)).toFixed(2)); process.exit(0); }
