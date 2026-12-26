// How much hips, knees and trunk give when a car takes his legs: degrees of bend at every tenth of a second after the first touch.   node --experimental-strip-types tools/characters/physical/gives.ts [km/h] [degrees, by commas] [folder for sheets]
import { gait } from '../../../src/shared/gait.ts';
import { Body } from '../../../src/client/characters/physical/body.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { real } from './real.ts';

export interface Gives { from: number; kmh: number; /** Most bend of the softer knee and hip within 0.15, 0.3 and 0.5 s of the touch, degrees. */ knee: number[]; hip: number[]; /** Most the trunk is round between hips and head. */ spine: number[]; /** How far the trunk leans from upright, at the same moments. */ lean: number[]; /** Most of his turn about his own long axis, degrees, in 0.8 s. */ roll: number; /** Lowest his hips are, metres, and when. */ low: number; at: number }
const angle = (p: ArrayLike<number>, a: number, b: number, c: number) => { const v = [0, 1, 2].map((k) => p[a * 3 + k] - p[b * 3 + k]), w = [0, 1, 2].map((k) => p[c * 3 + k] - p[b * 3 + k]), d = v[0] * w[0] + v[1] * w[1] + v[2] * w[2]; return 180 - Math.acos(Math.max(-1, Math.min(1, d / Math.hypot(...v) / Math.hypot(...w)))) * 180 / Math.PI; };
export async function gives(from: number, kmh: number, o: { sheets?: string; seed?: number; rhythm?: readonly number[] } = {}): Promise<Gives> {
  const was = gait.on, show = Body.prototype.show, out: Gives = { from, kmh, knee: [0, 0, 0], hip: [0, 0, 0], spine: [0, 0, 0], lean: [0, 0, 0], roll: 0, low: 9, at: 0 }, TIMES = [0.15, 0.3, 0.5]; let t = -1, start = 0, turned = 0, last = 0, clock = 0; gait.on = true;
  Body.prototype.show = function (pose) { show.call(this, pose); if (this.state === 'down' && t < 0) { t = 0; clock = this.time; } if (t < 0) return; t += Math.max(0, this.time - clock); clock = this.time; const p = this.out.p, q = this.out.q;
    const knee = Math.max(angle(p, J.thighL, J.calfL, J.footL), angle(p, J.thighR, J.calfR, J.footR)), hip = Math.max(angle(p, J.chest, J.pelvis, J.calfL), angle(p, J.chest, J.pelvis, J.calfR)), spine = angle(p, J.pelvis, J.chest, J.head), lean = Math.acos(Math.max(-1, Math.min(1, (p[J.chest * 3 + 1] - p[1]) / Math.hypot(p[J.chest * 3] - p[0], p[J.chest * 3 + 1] - p[1], p[J.chest * 3 + 2] - p[2])))) * 180 / Math.PI;
    TIMES.forEach((x, i) => { if (t <= x + 1e-6) { out.knee[i] = Math.max(out.knee[i], Math.round(knee)); out.hip[i] = Math.max(out.hip[i], Math.round(hip)); out.spine[i] = Math.max(out.spine[i], Math.round(spine)); out.lean[i] = Math.round(lean); } });
    const yaw = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[1] * q[1] + q[0] * q[0])); if (start++) turned += Math.atan2(Math.sin(yaw - last), Math.cos(yaw - last)); last = yaw; if (t < 0.8) out.roll = Math.max(out.roll, Math.round(Math.abs(turned) * 57.3)); if (p[1] < out.low && t < 1.2) { out.low = +p[1].toFixed(2); out.at = +t.toFixed(2); } };
  try { await real('car', from, o.seed ?? 1, { speed: kmh / 3.6, sheets: o.sheets, rhythm: o.rhythm, close: true }); } finally { Body.prototype.show = show; gait.on = was; }
  return out;
}
if (import.meta.main) { const rows = []; for (const from of (process.argv[3] ?? '90,270,0,180').split(',')) rows.push(await gives(+from, +(process.argv[2] ?? 25), { sheets: process.argv[4] })); console.table(rows.map((r) => ({ ...r, knee: r.knee.join('/'), hip: r.hip.join('/'), spine: r.spine.join('/'), lean: r.lean.join('/') }))); process.stdout.write('', () => process.exit(0)); }
