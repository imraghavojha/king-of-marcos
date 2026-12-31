// Hands on the wheel and feet on the pedals, seat by seat: what is drawn against where it should be. Centimetres.
//   node --experimental-strip-types --no-warnings tools/reuse/animation/seats.ts [ours|ccd|fabrik|ozz|chain]
import { B } from '../../../src/client/characters/players/data.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { player } from './rig.ts';
import { limbs, type Way } from '../../../src/client/characters/reuse/limbs.ts';
import { KINDS, seated, seatsOf } from './seat.ts';

const at = (v: number[], share: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * share))] * 100, cm = (v: number) => v.toFixed(1).padStart(6), palm = new Float32Array(3);
export interface Row { seat: string; hand: number[]; foot: number[]; elbow: number[]; short: number[]; /** Greatest step of a wrist, elbow or shoulder in one picture beyond what its target moved, metres. */ jump: number; /** Degrees the back leaves the clip. */ lean: number; ms: number }
const WAY = (process.argv[2] ?? 'ours') as 'ours' | Way;
export function run(fps = 60, way: 'ours' | Way = WAY) {
  const rows: Row[] = [];
  for (const kind of KINDS) for (const [index, seat] of seatsOf(kind).entries()) {
    if (seat.pose === 'stand' || index > (process.env.KOM_DRIVERS ? 0 : 1)) continue; const { a, s, rig } = player(), row: Row = { seat: `${kind} ${seat.name}`, hand: [], foot: [], elbow: [], short: [], jump: 0, lean: 0, ms: 0 }; let last: Float32Array | null = null, n_ = 0;
    const trial = way === 'ours' ? null : limbs(way, rig); a.trial = (r, pose, held, dt) => { r.solve(pose, 0, 28); const b = B.upperarmL * 3, c = B.upperarmR * 3, sp = B.spine1 * 3, mid = () => [0, 1, 2].map((k) => (pose.p[b + k] + pose.p[c + k]) / 2 - pose.p[sp + k]), v = mid(), t0 = performance.now(); trial?.(r, pose, held, dt); row.ms += performance.now() - t0; n_++; const w = mid(), l = Math.hypot(...v) * Math.hypot(...w); row.lean = Math.max(row.lean, Math.acos(Math.min(1, (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / l)) * 57.3); };
    s.state.vehicle = 1; s.state.unarmed = index === 0;
    for (let i = 0; i < 6 * fps; i++) {
      const t = i / fps, steer = t < 1 ? 0 : Math.sin((t - 1) * 1.8); s.seat = seated(kind, index, steer); s.yaw = t < 3 ? 0 : 0.8 * Math.sin((t - 3) * 2); s.pitch = 0.1 * Math.sin(t);
      a.update(1 / fps, s, null, null); if (t < 1) continue; const { p, q } = a.pose; if (last) for (const j of [B.upperarmL, B.forearmL, B.upperarmR, B.forearmR]) row.jump = Math.max(row.jump, Math.hypot(p[j * 3] - last[j * 3], p[j * 3 + 1] - last[j * 3 + 1], p[j * 3 + 2] - last[j * 3 + 2])); last = p.slice();
      for (const n of [0, 1] as const) {
        const S = n ? 'R' : 'L', h = n ? B.handR : B.handL, u = n ? B.upperarmR : B.upperarmL, f = n ? B.footR : B.footL, g = rig.grip[S], want = s.seat.hands[n], feet = s.seat.feet[n];
        if (!index) { rotate(palm, 0, q, h * 4, g[0], g[1], g[2]); row.hand.push(Math.hypot(p[h * 3] + palm[0] - want[0], p[h * 3 + 1] + palm[1] - want[1], p[h * 3 + 2] + palm[2] - want[2])); const d = Math.hypot(p[u * 3] - p[h * 3], p[u * 3 + 1] - p[h * 3 + 1], p[u * 3 + 2] - p[h * 3 + 2]), l = [rig.length[`upper${S}`], rig.length[`fore${S}`]]; row.elbow.push(180 - Math.acos(Math.max(-1, Math.min(1, (l[0] ** 2 + l[1] ** 2 - d * d) / (2 * l[0] * l[1])))) * 180 / Math.PI); row.short.push(Math.hypot(p[u * 3] - want[0], p[u * 3 + 1] - want[1], p[u * 3 + 2] - want[2]) - l[0] - l[1]); }
        row.foot.push(Math.hypot(p[f * 3] - feet[0], p[f * 3 + 1] - feet[1] - 0.08, p[f * 3 + 2] - feet[2]));
      }
    }
    row.ms /= Math.max(1, n_); rows.push(row);
  }
  return rows;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(WAY); console.log('seat                 | palm off: half  99%  most | ankle off: half  99%  most | elbow bent least most | arm too short most | shoulder or elbow, cm a picture | back leaves the clip, degrees | ms');
  for (const r of run().filter((x) => x.hand.length)) console.log(`${r.seat.padEnd(20)} | ${r.hand.length ? `${cm(at(r.hand, 0.5))}${cm(at(r.hand, 0.99))}${cm(at(r.hand, 1))}` : '   -  '.repeat(3)} | ${cm(at(r.foot, 0.5))}${cm(at(r.foot, 0.99))}${cm(at(r.foot, 1))} | ${r.elbow.length ? `${Math.min(...r.elbow).toFixed(0)} ${Math.max(...r.elbow).toFixed(0)}` : '-'} | ${r.short.length ? cm(Math.max(...r.short) * 100) : '-'} | ${cm(r.jump * 100)} | ${r.lean.toFixed(0)} | ${r.ms.toFixed(3)}`);
}
