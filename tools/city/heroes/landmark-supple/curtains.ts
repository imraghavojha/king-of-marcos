// What hangs behind the panes? Reads the compiled building and runs the sums of makeGlass (src/client/world/buildings/material.ts) for
// every seed, a grid of points on each pane and seven directions of view, up to 64 degrees
// from straight on. (Flatter than that, one seed in 256 shows a sliver of curtain.) Curtains must be none; blinds only where the model allows them.
// GAME_ROOT=/tmp/stage node --experimental-strip-types tools/city/heroes/landmark-supple/curtains.ts [slug]
import { readFileSync } from 'node:fs';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
const file = readFileSync(`${process.env.GAME_ROOT ?? '.'}/assets/built/city/buildings/heroes/${process.argv[2] ?? 'landmark-supple'}.mesh`), { glass } = readMeshes(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const { uv, tint, info, index } = glass, fract = (x: number) => x - Math.floor(x), mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (e: number, x: number) => (x < e ? 0 : 1);
const seen = { curtain: 0, blind: 0, nothing: 0 }, never = { curtain: 0, blind: 0, nothing: 0 }; let unsized = 0;
const seeds = Array.from({ length: 256 }, (_, i) => { const seed = (i + 0.5) / 256; return { other: fract(seed * 17.37), kind: fract(seed * 41.71) }; });
for (let t = 0; t < index.length; t += 3) {
  const [a, b, c] = [index[t], index[t + 1], index[t + 2]], dirt = info[a * 4 + 1] / 255;
  if (dirt < 0.85 || dirt >= 0.95) { unsized++; continue; }
  const [r, g, m] = [0, 1, 2].map((k) => (tint[a * 4 + k] / 255) ** 2), halfW = r * 3, tall = g * 4, middle = m * 6 - 3, low = (info[a * 4 + 2] / 255) * 3, reach = halfW + Math.abs(middle), into = low > 1.7 ? never : seen;
  for (const [p, q] of [[0.05, 0.05], [0.9, 0.05], [0.05, 0.9], [0.33, 0.33], [0.5, 0.2], [0.2, 0.5]]) {
    const at = (k: number) => (uv[a * 2 + k] * (1 - p - q) + uv[b * 2 + k] * p + uv[c * 2 + k] * q) / 256, u = at(0) - 64, v = at(1) - 64;
    for (const slant of [-2.1, -1.5, -0.6, 0, 0.6, 1.5, 2.1]) for (const { other, kind } of seeds) {
      const hang = u + slant * 0.09, cloth = step(0.42, kind) * step(reach * (kind < 0.8 ? 0.62 : mix(0.04, 0.3, other)), Math.abs(hang)), drawn = kind < 0.42 ? 1 : kind < 0.62 ? mix(0.5, 0.86, other) : 0, down = 1 - (v - low) / tall;
      into[cloth ? 'curtain' : step(down, drawn) * step(kind, 0.62) ? 'blind' : 'nothing']++;
    }
  }
}
const say = (o: typeof seen) => { const n = o.curtain + o.blind + o.nothing; return Object.entries(o).map(([k, x]) => `${k} ${((100 * x) / n).toFixed(2)} %`).join(', '); };
console.log(`${index.length / 3} triangles of glass, ${unsized} that do not state a size\n  windows that may have blinds: ${say(seen)}\n  the others: ${say(never)}`);
if (unsized || seen.curtain || never.curtain || never.blind) { console.log('NOT GOOD'); process.exitCode = 1; }
