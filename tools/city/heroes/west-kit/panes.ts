// What hangs behind the panes of staged heroes, by the same arithmetic as makeGlass in material.ts, with the real seeds and building numbers.
//   GAME_ROOT=/tmp/stage node --experimental-strip-types tools/city/heroes/west-kit/panes.ts <slug> [more slugs]
// Counts, for looks from straight ahead to 60 degrees aslant, the share of glass area with cloth, with blinds and with nothing.
import { readFileSync } from 'node:fs';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
const root = process.env.GAME_ROOT ?? '/tmp/stage', dir = `${root}/assets/built/city/buildings/`, index = JSON.parse(readFileSync(`${dir}index.json`, 'utf8'));
const fract = (v: number) => v - Math.floor(v), mix = (a: number, b: number, t: number) => a + (b - a) * t;
for (const slug of process.argv.slice(2)) {
  const source = Object.keys(index.heroes).find((k) => index.heroes[k] === slug), id = index.buildings.findIndex((b: { source: string }) => b.source === source);
  const file = readFileSync(`${dir}heroes/${slug}.mesh`), g = (readMeshes(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer) as Record<string, any>).glass;
  let all = 0, cloth = 0, red = 0, blind = 0, off = 0;
  for (let i = 0; i < g.index.length; i += 3) {
    const v = [0, 1, 2].map((k) => g.index[i + k]), p = v.map((q) => [0, 1, 2].map((k) => g.position[q * 3 + k])), e = [0, 1, 2].map((k) => p[1][k] - p[0][k]), f = [0, 1, 2].map((k) => p[2][k] - p[0][k]);
    const area = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2, info = [0, 1, 2, 3].map((k) => g.info[v[0] * 4 + k] / 255), tint = [0, 1, 2].map((k) => (g.tint[v[0] * 4 + k] / 255) ** 2);
    const seed = fract(info[3] * 255 * 0.618034 + fract(id * 0.7548777)), other = fract(seed * 17.37), kind = fract(seed * 41.71), fourth = fract(seed * 93.13), sized = info[1] >= 0.85, shop = info[1] >= 0.95;
    const halfW = sized ? tint[0] * 3 : 0.55, tall = sized ? tint[1] * 4 : 1.5, middle = sized ? tint[2] * 6 - 3 : 0, low = sized ? info[2] * 3 : 0, reach = halfW + Math.abs(middle), n = 6;
    for (let a = 0; a < n; a++) for (let b = 0; b < n - a; b++) for (const lean of [-60, -45, -30, 0, 30, 45, 60]) {
      const w = [(a + 1 / 3) / n, (b + 1 / 3) / n], s = 1 - w[0] - w[1], at = (k: number) => (g.uv[v[0] * 2 + k] * s + g.uv[v[1] * 2 + k] * w[0] + g.uv[v[2] * 2 + k] * w[1]) / 256, u = at(0) - (sized ? 64 : 128), y = sized ? at(1) - 64 : at(1) - 128 + 0.75;
      const hang = u + 0.09 * Math.tan((lean * Math.PI) / 180), share = area / 7 / ((n * (n + 1)) / 2); all += share; if (Math.abs(u) > 3) off += share;
      const c = !shop && kind >= 0.42 && Math.abs(hang) >= reach * (kind < 0.8 ? 0.62 : mix(0.04, 0.3, other)), drawn = kind < 0.42 ? 1 : kind < 0.62 ? mix(0.5, 0.86, other) : 0;
      if (c) { cloth += share; if (fourth >= 0.6) red += share; } else if (!shop && kind <= 0.62 && drawn >= 1 - (y - low) / tall) blind += share;
    }
  }
  const pct = (v: number) => `${((100 * v) / all).toFixed(1)}%`;
  console.log(`${slug.padEnd(20)} building ${id}, ${all.toFixed(0)} m2 of glass: cloth ${pct(cloth)} (red or blue ${pct(red)}), off-white blinds ${pct(blind)}, nothing ${pct(all - cloth - blind)}${off ? `, outside the picture ${pct(off)}` : ''}`);
}
