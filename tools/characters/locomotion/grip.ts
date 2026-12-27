// The trigger hand on the grip while he goes over the edges of over.ts, sixty times a second: how far the drawn hand is from where the gun would have it, how far
// the wrist is turned off it, and how far the muzzle and the middle of the barrel are inside the thing he goes over. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/grip.ts [run|jog|still] [--rows part of a leg's name]
import { OVER, OVERJOG, OVERSTILL, VAULTS } from './course.ts';
import { shots } from './leaps.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { rotate, qmul } from '../../../src/client/characters/players/maths.ts';
import { SOCKETS } from '../../../src/client/combat/sockets.ts';
const which = process.argv[2] ?? 'run', rows = process.argv[3] === '--rows' ? process.argv[4] : null, v = new Float32Array(3), q = new Float32Array(4), all: Record<string, { n: number; off: number; loose: number; turn: number; in: number; step: number; leg: number; arm: number; head: number }> = {};
/** The least distance between two stretches, by walking along both. */
const apart = (a: number[], b: number[], c: number[], d: number[]) => { let best = 9; for (let i = 0; i <= 12; i++) for (let k = 0; k <= 12; k++) best = Math.min(best, Math.hypot(...[0, 1, 2].map((x) => a[x] + (b[x] - a[x]) * i / 12 - c[x] - (d[x] - c[x]) * k / 12))); return best; };
let was: number[] | null = null, tail = 0;
shots({ run: OVER, jog: OVERJOG, still: OVERSTILL }[which]!, {}, (a, t, leg, s) => {
  const m = [...a.mountPosition], mq = a.mountQuaternion;
  const c = Math.cos(a.yaw), n = Math.sin(a.yaw), over = a.vaults.on && !a.vaults.climbs; tail = over ? 18 : tail - 1; const step = was ? Math.hypot(...m.map((x, i) => x - was![i])) : 0; was = m; if (tail <= 0) return;
  const hold = (a as any).rig.grips[s.state.weapon].main.R; rotate(v, 0, mq, 0, hold.p[0], hold.p[1], hold.p[2]); qmul(q, 0, mq, 0, hold.q, 0);
  const p = a.pose.p, h = B.handR, off = Math.hypot(s.position[0] + p[h * 3] * c + p[h * 3 + 2] * n - m[0] - v[0], s.position[1] + p[h * 3 + 1] - m[1] - v[1], s.position[2] - p[h * 3] * n + p[h * 3 + 2] * c - m[2] - v[2]), dot = Math.min(1, Math.abs([0, 1, 2, 3].reduce((x, k) => x + a.pose.q[h * 4 + k] * q[k], 0))), turn = 2 * Math.acos(dot) * 180 / Math.PI;
  const bore = SOCKETS[s.state.weapon].muzzle; let deep = 0, at: number[] = [];
  for (const k of [1, 0.6]) { rotate(v, 0, mq, 0, bore[0] * k, bore[1] * k, bore[2] * k); const wx = m[0] + v[0], y = m[1] + v[1], wd = -(m[2] + v[2]); if (k === 1) at = [wx, y, wd]; for (const b of VAULTS) if (wx > b[0] && wx < b[1] && wd > b[2] && wd < b[3] && y < b[5]) deep = Math.max(deep, Math.min(b[5] - y, wd - b[2], b[3] - wd)); }
  const r = all[leg] ??= { n: 0, off: 0, loose: 0, turn: 0, in: 0, step: 0, leg: 99, arm: 99, head: 99 }; r.n++; r.off = Math.max(r.off, off * 100); if (off > 0.02) r.loose++; r.turn = Math.max(r.turn, turn); r.in = Math.max(r.in, deep * 100); r.step = Math.max(r.step, step * 100);
  const J = (b: number) => [s.position[0] + p[b * 3] * c + p[b * 3 + 2] * n, s.position[1] + p[b * 3 + 1], s.position[2] - p[b * 3] * n + p[b * 3 + 2] * c]; rotate(v, 0, mq, 0, bore[0], bore[1], bore[2]); const end = [m[0] + v[0], m[1] + v[1], m[2] + v[2]], butt = m.map((x, i) => x - (end[i] - x) * 0.45);
  const T = B.thighR, near = Math.min(...[B.thighR, B.thighL].flatMap((T) => [apart(butt, end, J(T), J(T + 1)), apart(butt, end, J(T + 1), J(T + 2))])) * 100, arm = Math.min(apart(J(B.forearmR), J(B.handR), J(T), J(T + 1)), apart(J(B.forearmR), J(B.handR), J(T + 1), J(T + 2))) * 100; r.leg = Math.min(r.leg, near); r.arm = Math.min(r.arm, arm);
  const H = J(B.head), N = J(B.head - 1), l = Math.hypot(H[0] - N[0], H[1] - N[1], H[2] - N[2]), head = apart(butt, end, N, H.map((x, i) => x + (x - N[i]) / l * 0.14)) * 100; r.head = Math.min(r.head, head);
  if (rows && leg.includes(rows)) console.log(t.toFixed(2), over ? 'over' : 'after', 'off', (off * 100).toFixed(1), 'turn', turn.toFixed(0), 'gun', m.map((x) => x.toFixed(2)).join(' '), 'muzzle over floor', at[1].toFixed(2), 'in', (deep * 100).toFixed(1), 'ahead', a.vaults.ahead.toFixed(2), 'leg to gun', near.toFixed(0), 'to forearm', arm.toFixed(0), 'head', head.toFixed(0));
});
for (const [leg, r] of Object.entries(all)) console.log(leg.padEnd(26), 'pictures', r.n, ' hand off the grip: worst', r.off.toFixed(1), 'cm, over 2 cm in', r.loose, ' wrist', r.turn.toFixed(0), 'deg  barrel in the edge', r.in.toFixed(1), 'cm  gun moves at most', r.step.toFixed(1), 'cm a picture  leg to gun', r.leg.toFixed(0), 'to forearm', r.arm.toFixed(0), 'gun to head', r.head.toFixed(0));
