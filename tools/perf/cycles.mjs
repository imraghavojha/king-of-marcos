// Work per frame in clock cycles, for a small laptop whose clocks depend on heat and on what else is running. node cycles.mjs run.json...
import { readFileSync } from 'node:fs';
const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(l.length, 1);
for (const file of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(file)), frames = r.got.rows.length, ms = r.got.rows.at(-1)[0] / frames;
  const clock = (k) => mean(r.machine.map((m) => m[k]).filter((v) => v > 0)), cpu = clock('mhz'), chip = clock('actual-frequency');
  const thread = (re) => Object.entries(r.threads).filter(([k]) => re.test(k)).reduce((n, [, v]) => n + v[1], 0) / 100 * ms;
  const pass = Object.fromEntries(Object.entries(r.got.passes).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / frames])), objects = r.drawn?.reduce((n, d) => n + d[1], 0);
  const f = (v) => v.toFixed(0).padStart(4), M = (t, mhz) => (t * mhz / 1000).toFixed(0).padStart(4);
  console.log(`${file.split('/').pop().replace('.json', '').padEnd(12)} ${r.fps.toFixed(1).padStart(5)} fps | page thread ${f(thread(/CrRendererMain/))} ms = ${M(thread(/CrRendererMain/), cpu)} M cycles | graphics process ${f(thread(/CrGpuMain/))} ms = ${M(thread(/CrGpuMain/), cpu)} M | sound ${M(thread(/AudioWorklet/), cpu)} M | chip ${f(pass.frame ?? 0)} ms = ${M(pass.frame ?? 0, chip)} M (Scene ${M(pass.Scene ?? 0, chip)}, moving shadows ${M(pass['Shadows, moving'] ?? 0, chip)}) | ${f(cpu)} and ${f(chip)} MHz | objects ${objects ?? '?'} triangles ${(r.triangles.p50 / 1000).toFixed(0)}k`);
}
