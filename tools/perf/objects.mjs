// Sums a live.mjs census by pass and owner. node tools/perf/objects.mjs file.json...
import { readFileSync } from 'node:fs';
for (const file of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(file)), sum = {}, pass = {}; let all = 0;
  for (const [key, objects, draws, tris] of r.drawn) { const [p, who, mat] = key.split(' | '), k = `${p} | ${who.split('/')[0].replace(/ [\d.]+$/, '')}${who === 'Mesh' ? ` ${mat}` : ''}`; const s = sum[k] ??= [0, 0, 0]; s[0] += objects; s[1] += draws; s[2] += tris; pass[p] = (pass[p] ?? 0) + objects; all += objects; }
  console.log(`${file.split('/').pop()}: ${all} objects | ${Object.entries(pass).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  for (const [k, [o, d, t]] of Object.entries(sum).sort((a, b) => b[1][0] - a[1][0]).slice(0, 16)) console.log(`  ${String(o).padStart(4)} ${String(d).padStart(4)} ${(t / 1000).toFixed(0).padStart(6)}k  ${k}`);
}
