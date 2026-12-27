// The joints of the drawn body over the edges of over.ts, sixty times a second, and what is wrong with them. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/body.ts [run|jog|still] [out.json]
import { writeFileSync } from 'node:fs';
import { OVER, OVERJOG, OVERSTILL, VAULTS } from './course.ts';
import { shots } from './leaps.ts';
import { B } from '../../../src/client/characters/players/data.ts';
const which = process.argv[2] ?? 'run', rows: { t: number; leg: string; d: number; y: number; s: string; h: number; j: number[] }[] = [];
shots({ run: OVER, jog: OVERJOG, still: OVERSTILL }[which]!, {}, (a, t, leg, s) => {
  const c = Math.cos(a.yaw), q = Math.sin(a.yaw), p = a.pose.p, j: number[] = [];
  for (let b = 0; b < 28; b++) j.push(+(s.position[0] + p[b * 3] * c + p[b * 3 + 2] * q).toFixed(3), +(s.position[1] + p[b * 3 + 1]).toFixed(3), +(-(s.position[2] - p[b * 3] * q + p[b * 3 + 2] * c)).toFixed(3));
  rows.push({ t: +t.toFixed(3), leg, d: +(-s.position[2]).toFixed(3), y: +s.position[1].toFixed(3), s: s.state.stance, h: a.vaults.on ? a.vaults.hands.L.wall : 0, j });
});
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({ rows, boxes: VAULTS }));
const at = (r: (typeof rows)[0], b: number) => [r.j[b * 3], r.j[b * 3 + 1], r.j[b * 3 + 2]];
for (const v of VAULTS) {
  const mine = rows.filter((r) => r.d > v[2] - 1.6 && r.d < v[3] + 1.6 && r.s === 'mantle'); let inside = 0, hips = 9, held = 0, jump = 0, where = '', hand0: number[] | null = null, slid = 0, hy0 = 0, far = 0;
  mine.forEach((r, i) => {
    for (const b of [B.pelvis, B.calfL, B.calfR, B.footL, B.footR, B.toeL, B.toeR, B.chest]) { const [, y, d] = at(r, b); if (d > v[2] + 0.02 && d < v[3] - 0.02 && y < v[5] - 0.02) inside = Math.max(inside, v[5] - y); }
    const [, hy, hd] = at(r, B.pelvis); if (hd > v[2] && hd < v[3]) hips = Math.min(hips, hy - v[5]);
    const [hx, y, d] = at(r, B.handL); if (r.h > 0.995 && Math.abs(y - v[5]) < 0.12) { held++; hy0 = Math.max(hy0, Math.abs(y - v[5]) + v[5]); if (hand0) slid = Math.max(slid, Math.hypot(hx - hand0[0], d - hand0[1])); else hand0 = [hx, d]; }
    if (i > 1 && r.t - mine[i - 2].t < 0.08) for (const b of [B.pelvis, B.head, B.handL, B.handR, B.footL, B.footR]) { const [p, q, s] = [mine[i - 2], mine[i - 1], r].map((x) => at(x, b)), o = Math.hypot(p[0] - 2 * q[0] + s[0], p[1] - 2 * q[1] + s[1], p[2] - 2 * q[2] + s[2]); if (o > jump) { jump = o; where = `${Object.keys(B).find((k) => (B as Record<string, number>)[k] === b)} ${r.t}`; } if (o > 0.12) far++; }
  });
  console.log(`${v[5]} m: inside ${(inside * 100).toFixed(0)} cm, hips over the edge ${(hips * 100).toFixed(0)} cm, left hand on it ${(held / 60).toFixed(2)} s (${(100 * (hy0 - v[5])).toFixed(0)} cm above), slides ${(slid * 100).toFixed(0)} cm, joint jumps ${far}, worst ${(jump * 100).toFixed(0)} cm ${where}`);
}
