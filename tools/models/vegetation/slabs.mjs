// Lists paving that lies on a slope where nobody would pave: slabs, brick or tile on more than 8 % that are neither a walk, a ramp nor steps.
// The grade is taken over three metres, so a kerb does not count. A walk may follow its street up a hill: up to 4 m wide and 14 % along its length.
// node --experimental-strip-types tools/models/vegetation/slabs.mjs [x0,x1,z0,z1]     default the campus. --json for the machine
import { readFileSync } from 'node:fs';
import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';
import { own } from './rooms.mjs';
export const CAMPUS = [-1300, 420, -520, 480], PAVED = new Set(['concrete', 'brick', 'tile']);
export function slabs(land, [x0, x1, z0, z1] = CAMPUS, { limit = 0.08, step = 0.5, least = 6 } = {}) {
  const W = Math.round((x1 - x0) / step), H = Math.round((z1 - z0) / step), paved = new Uint8Array(W * H), high = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + (i + 0.5) * step, z = z0 + (j + 0.5) * step; high[j * W + i] = land.heightAt(x, z, 'ground'); paved[j * W + i] = PAVED.has(land.surfaceAt(x, z, 'ground')) ? 1 : 0; }
  // Distance across the paving, in cells, along eight ways.
  const across = (k, dx, dz) => { let n = 1; for (const s of [-1, 1]) for (let q = 1; q < 18; q++) { const i = Math.round((k % W) + s * dx * q), j = Math.round(((k / W) | 0) + s * dz * q); if (i < 0 || j < 0 || i >= W || j >= H || !paved[j * W + i]) break; n++; } return n * step; };
  const e = Math.round(1.5 / step), bad = new Uint8Array(W * H), grade = new Float32Array(W * H);
  for (let j = e; j < H - e; j++) for (let i = e; i < W - e; i++) {
    const k = j * W + i; if (!paved[k]) continue; const gx = (high[k + e] - high[k - e]) / (2 * e * step), gz = (high[k + e * W] - high[k - e * W]) / (2 * e * step), g = Math.hypot(gx, gz); if (g <= limit) continue; grade[k] = g;
    const ux = gx / g, uz = gz / g; if (g < 0.14 && across(k, -uz, ux) <= 4) continue; bad[k] = 1;
  }
  const list = [], seen = new Uint8Array(W * H); for (let s = 0; s < bad.length; s++) { if (!bad[s] || seen[s]) continue; const stack = [s]; seen[s] = 1; let n = 0, sx = 0, sz = 0, most = 0, sum = 0; while (stack.length) { const k = stack.pop(); n++; sx += k % W; sz += (k / W) | 0; sum += grade[k]; most = Math.max(most, grade[k]); for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (bad[k + d] && !seen[k + d]) { seen[k + d] = 1; stack.push(k + d); } } if (n * step * step >= least) list.push({ x: x0 + (sx / n + 0.5) * step, z: z0 + (sz / n + 0.5) * step, area: n * step * step, mean: sum / n, most }); }
  return { list: list.sort((a, b) => b.area - a.area), bad, W, H, x0, z0, step };
}
if (process.argv[1]?.endsWith('slabs.mjs')) {
  const box = process.argv.slice(2).find((a) => a.includes(','))?.split(',').map(Number), { list } = slabs(loadHeight(own(readFileSync(new URL(`../../../assets/built/${GROUND_PATH}`, import.meta.url)))), box);
  if (process.argv.includes('--json')) console.log(JSON.stringify(list)); else { console.log(`${list.length} places, ${Math.round(list.reduce((s, q) => s + q.area, 0))} square metres`); for (const q of list.slice(0, 60)) console.log(`${q.x.toFixed(0).padStart(7)}${q.z.toFixed(0).padStart(7)}  ${q.area.toFixed(0).padStart(6)} m2   ${(100 * q.mean).toFixed(0)} % on average, ${(100 * q.most).toFixed(0)} % at most`); }
}
