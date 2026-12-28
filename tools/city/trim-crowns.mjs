// node tools/city/trim-crowns.mjs [folder of vegetation] : writes src/client/world/vegetation/trimmed.ts
// Every planted tree against the footprint of every house with rooms (tools/city/heroes/*/hero.json): how much of its width ends before the wall.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const dir = process.argv[2] ?? 'assets/built/vegetation', heroes = 'tools/city/heroes/', file = 'src/client/world/vegetation/trimmed.ts';
let raw = readFileSync(`${dir}/instances.bin`);
if (raw[0] === 0x1f) raw = gunzipSync(raw);
const bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), [, count, trees] = new Uint32Array(bytes, 0, 4), rows = new Float32Array(bytes, 16, count * 8);
const { variants } = JSON.parse(readFileSync(`${dir}/plants.json`, 'utf8'));
/** From a point to an edge of the plan. */
const off = ([x, z], [a, b], [c, d]) => {
  const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a - u * t, z - b - v * t);
};
const cut = new Map();
for (const slug of readdirSync(heroes)) {
  if (!existsSync(`${heroes}${slug}/hero.json`)) continue;
  const { footprints, origin, yaw = 0 } = JSON.parse(readFileSync(`${heroes}${slug}/hero.json`, 'utf8'));
  if (!footprints || !origin) continue;
  const rings = footprints.map((r) => r.map(([x, y]) => [x, -y])), c = Math.cos(yaw), s = Math.sin(yaw), reach = Math.max(...rings.flat().map((p) => Math.hypot(...p))) + 14;
  for (let i = 0; i < trees; i++) {
    const x = rows[i * 8] - origin[0], z = rows[i * 8 + 2] - origin[2];
    if (x * x + z * z > reach * reach) continue;
    const at = [x * c - z * s, x * s + z * c], wide = variants[rows[i * 8 + 7]].boundRadius * rows[i * 8 + 4];
    for (const r of rings) {
      const free = Math.min(...r.map((p, k) => off(at, p, r[(k + 1) % r.length])));
      if (wide > free + 0.35) cut.set(i, Math.min(cut.get(i) ?? 1, Math.max(0.42, (free - 0.1) / (wide * 0.94))));
    }
  }
}
let last = 0;
const pairs = [...cut].sort((a, b) => a[0] - b[0]).map(([i, f]) => { const step = i - last; last = i; return `${step.toString(36)} ${Math.round(f * 20).toString(36)}`; }).join(' ');
const text = pairs.match(/.{1,170}(?: |$)/g).map((l) => `  '${l}'`).join(' +\n');
const old = existsSync(file) ? readFileSync(file, 'utf8') : '';
writeFileSync(file, old.replace(/const CUT =\n[\s\S]*?;\n\nconst TREES = \d+;/, `const CUT =\n${text};\n\nconst TREES = ${trees};`));
console.log(`${cut.size} of ${trees} trees`);
