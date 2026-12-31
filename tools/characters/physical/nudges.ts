// A light push: does his trunk go before his feet? Lean of the trunk along the push at 0.1 to 0.8 s, how far his weight is ahead of his feet, bend of his knees, steps and how unequal they are.   node --experimental-strip-types tools/characters/physical/nudges.ts [km/h,..] [degrees,..] [speed he goes, 0 to 1] [folder for sheets]
import { gait } from '../../../src/shared/gait.ts';
import type { Body } from '../../../src/client/characters/players/index.ts';
import type { PlayerState } from '../../../src/shared/types.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { Crew } from '../contact/crew.ts';
import { knocked } from '../locomotion/knocked.ts';

export const AT = [0.1, 0.2, 0.3, 0.45, 0.6, 0.8];
export interface Nudge { kmh: number; from: number; /** Degrees along the push, less what he had before it. */ lean: number[]; /** Most his chest is ahead of the middle of his feet, cm, and when. */ ahead: number; when: number; /** Seconds until the first foot leaves the ground. */ first: number; steps: number; /** Length of every step, cm. */ long: number[]; /** Bend of the straighter knee on average between 0.3 and 1.2 s, degrees. */ knees: number; /** Most his head is bent from his chest within half a second, less what it was, degrees. */ nod: number; fell: boolean }
const bend = (a: number[], b: number[], c: number[]) => { const v = a.map((q, k) => q - b[k]), w = c.map((q, k) => q - b[k]); return 180 - Math.acos(Math.max(-1, Math.min(1, (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / Math.hypot(...v) / Math.hypot(...w)))) * 180 / Math.PI; };
/** On the real Body of players/index.ts, in the real game: the joints that are drawn. Until 31 December it asked the solver for a standing man, which nobody has seen since the 27th. */
export async function nudge(kmh: number, from: number, o: { goes?: number; sheets?: string; rhythm?: readonly number[] } = {}): Promise<Nudge> {
  const was = gait.on, out: Nudge = { kmh, from, lean: AT.map(() => 0), ahead: -9, when: 0, first: 9, steps: 0, long: [], knees: 0, nod: 0, fell: false }, a = from * Math.PI / 180, x = -Math.sin(a), z = Math.cos(a), up = [false, false], left = [0, 0, 0, 0]; let held = -1, base = 0, sum = 0, n = 0; gait.on = true;
  const each = (b: Body, t: number, state: PlayerState) => {
    if (state.floored) out.fell = true; const at = (j: number) => Crew.at(b, j), H = at(J.pelvis), N = at(J.neck), C = at(J.chest), feet = [at(J.toeL), at(J.toeR)], q = b.animator.pose.q, lean = Math.atan2((N[0] - H[0]) * x + (N[2] - H[2]) * z, N[1] - H[1]) * 180 / Math.PI;
    const over = (j: number) => { const [X, Y, Z, W] = q.subarray(j * 4, j * 4 + 4); return [2 * (X * Y - W * Z), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z + W * X)]; }, h = over(J.head), k = over(J.chest), bent = Math.acos(Math.max(-1, Math.min(1, h[0] * k[0] + h[1] * k[1] + h[2] * k[2]))) * 180 / Math.PI;
    if (held < 0) { held = bent; base = lean; } if (t < 0.5) out.nod = Math.round(Math.max(out.nod, Math.abs(bent - held))); AT.forEach((s, i) => { if (t <= s + 0.009) out.lean[i] = Math.round(lean - base); });
    const on = ((C[0] - (feet[0][0] + feet[1][0]) / 2) * x + (C[2] - (feet[0][2] + feet[1][2]) / 2) * z) * 100; if (t < 0.6 && on > out.ahead) { out.ahead = Math.round(on); out.when = +t.toFixed(2); }
    if (t > 0.3 && t < 1.2) { sum += Math.min(bend(at(J.thighL), at(J.calfL), at(J.footL)), bend(at(J.thighR), at(J.calfR), at(J.footR))); n++; }
    if (t < 1.6) feet.forEach((f, i) => { const off = f[1] > 0.035; if (off && !up[i]) { left[i * 2] = f[0]; left[i * 2 + 1] = f[2]; if (out.first === 9) out.first = +t.toFixed(2); } if (!off && up[i]) { const m = Math.round(Math.hypot(f[0] - left[i * 2], f[2] - left[i * 2 + 1]) * 100); if (m > 4) { out.steps++; out.long.push(m); } } up[i] = off; });
  };
  try { await knocked('car', from, { speed: kmh / 3.6, goes: o.goes, rhythm: o.rhythm?.map((ms) => ms * 0.06), sheet: o.sheets, each }); } finally { gait.on = was; }
  out.knees = Math.round(sum / Math.max(1, n)); return out;
}
if (import.meta.main) { const rows = []; for (const k of (process.argv[2] ?? '9,13').split(',')) for (const f of (process.argv[3] ?? '0,90,180,270').split(',')) rows.push(await nudge(+k, +f, { goes: +(process.argv[4] ?? 0), sheets: process.argv[5] })); console.table(rows.map((r) => ({ ...r, lean: r.lean.join('/'), long: r.long.join('/') }))); process.stdout.write('', () => process.exit(0)); }
