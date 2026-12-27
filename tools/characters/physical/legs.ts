// Two legs never do the same thing in the air. From 0.12 s after the hit until he lies: how far his thighs and his knees are apart, and how often the legs change places like those of a runner.
//   node --experimental-strip-types tools/characters/physical/legs.ts [car40,horse] [0,90]
import { gait } from '../../../src/shared/gait.ts';
import { Body } from '../../../src/client/characters/physical/body.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { real } from './real.ts';

export interface Legs { what: string; from: number; /** Seconds in the air. */ air: number; /** Middle of the angle between his thighs, degrees; of the difference of his knees; share of the time in which both are less than 12: a plank. */ thighs: number; knees: number; same: number; /** How often the other thigh came to the front by more than 10 degrees: a stride. */ strides: number }
const WHAT = { car25: ['car', 25], car40: ['car', 40], car55: ['car', 55], edge40: ['car', 40], horse: ['horse', 0], blast: ['blast', 0] } as const;
export async function legs(what: keyof typeof WHAT, from: number, rhythm?: readonly number[]): Promise<Legs> {
  const was = gait.on, show = Body.prototype.show, [cause, kmh] = WHAT[what]; let last = 0, air = 0, a = 0, b = 0, same = 0, strides = 0, front = 0; gait.on = true;
  Body.prototype.show = function (pose) { show.call(this, pose); const dt = Math.max(0, this.time - last); last = this.time; if (this.state !== 'down' || this.grounded > 0 || this.time < 0.12 || !dt) return;
    const p = this.out.p, d = (i: number, k: number) => { const x = p[k * 3] - p[i * 3], y = p[k * 3 + 1] - p[i * 3 + 1], z = p[k * 3 + 2] - p[i * 3 + 2], l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, dot = (u: number[], v: number[]) => Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) * 180 / Math.PI;
    const L = d(J.thighL, J.calfL), R = d(J.thighR, J.calfR), thighs = dot(L, R), knees = Math.abs(dot(L, d(J.calfL, J.footL)) - dot(R, d(J.calfR, J.footR))); const side = d(J.thighL, J.thighR), up = d(0, J.chest), ahead = [side[1] * up[2] - side[2] * up[1], side[2] * up[0] - side[0] * up[2], side[0] * up[1] - side[1] * up[0]], on = [0, 1, 2].reduce((s, i) => s + (L[i] - R[i]) * ahead[i], 0), now = Math.abs(on) > 0.17 ? Math.sign(on) : 0;
    if (now && front && now !== front) strides++; if (now) front = now; air += dt; a += thighs * dt; b += knees * dt; if (thighs < 12 && knees < 12) same += dt; };
  try { await real(cause, from, 1, { ...(cause === 'car' && { speed: kmh / 3.6 }), ...(what === 'edge40' && { off: 0.75 }), rhythm, close: true }); } finally { Body.prototype.show = show; gait.on = was; }
  const n = air || 1; return { what, from, air: +air.toFixed(2), thighs: Math.round(a / n), knees: Math.round(b / n), same: +(same / n).toFixed(2), strides };
}
if (import.meta.main) for (const w of (process.argv[2] ?? Object.keys(WHAT).join()).split(',')) { const r = []; for (const f of (process.argv[3] ?? '0,90,180,270').split(',')) r.push(await legs(w as 'horse', +f)); console.log(process.env.NAME ?? '', w.padEnd(7), r.map((x) => `${x.from}: thighs ${x.thighs} knees ${x.knees} alike ${Math.round(x.same * 100)}% strides ${x.strides} (${x.air} s)`).join(' | ')); }
