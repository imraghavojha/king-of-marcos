import { readFileSync } from 'node:fs'; import { Moves } from '../../../src/client/characters/motion/moves.ts'; import { sides } from '../../../src/client/characters/motion/laid.ts'; import { Rig, Pose } from '../../../src/client/characters/players/skeleton.ts';
import { wrap } from '../../../src/client/characters/players/maths.ts';
const d = new URL('../../../assets/built/characters/players/', import.meta.url), info = JSON.parse(readFileSync(new URL('moves.json', d), 'utf8')), bin = readFileSync(new URL('moves.bin', d));
import { rig as made } from './zz-rig.ts';
const m = new Moves(new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), info, made, new Pose()), n0 = m.aside, all = sides(n0, info.width).takes; void Rig;
for (const t of all) for (let a = 0; a + 15 < t.count; a += 45) {
  const b = Math.min(t.count - 1, a + 45); let lo = 9, hi = -9, cr = 9, wd = -9, air = 0, vx = 0, vz = 0, yaw = 0, near = 9; const p = new Pose();
  for (let i = a; i < b; i++) { const f = t.start + i; m.pose(p, f, false); lo = Math.min(lo, p.root[1]); hi = Math.max(hi, p.root[1]); const x = m.balls[f * 6 + 3] - m.balls[f * 6]; cr = Math.min(cr, x); wd = Math.max(wd, x); near = Math.min(near, Math.hypot(x, m.balls[f * 6 + 5] - m.balls[f * 6 + 2])); if (!m.carries(f, false, 0) && !m.carries(f, false, 1)) air++; const q = f * 3, c = Math.cos(m.path[q + 2]), s = Math.sin(m.path[q + 2]), dx = m.path[q + 3] - m.path[q], dz = m.path[q + 4] - m.path[q + 1]; vx += dx * c - dz * s; vz += dx * s + dz * c; yaw += wrap(m.path[q + 5] - m.path[q + 2]); }
  const s = (b - a) / 30; console.log(t.name.padEnd(30), String(a).padStart(4), `right ${(vx / s).toFixed(2)} ahead ${(-vz / s).toFixed(2)} turn ${(yaw / s * 57.3).toFixed(0)}/s hips ${(lo * 100).toFixed(0)}..${(hi * 100).toFixed(0)} feet across ${(cr * 100).toFixed(0)}..${(wd * 100).toFixed(0)} nearest ${(near * 100).toFixed(0)} air ${(air / (b - a) * 100).toFixed(0)} %`);
}
