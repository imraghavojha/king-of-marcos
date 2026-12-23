// World X,Z traced over the 2024 ortho and the mapped service-road centrelines.
// First point lies on the street. The last is alongside the window or a pump.
import { g } from './levels.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gameName } from '../../../../content/names.ts';
export const sources = {
  burger: 'IN-N-OUT BURGER',
  chicken: 'CHICK-FIL-A',
  drive: 'SONIC',
  coffee: 'SHIPLEY DO-NUTS',
  exxen: 'EXXON',
  stripes: '7-ELEVEN',
  tapo: 'TACO BELL',
  quality: 'QUALITY INN',
  quinta: 'LA QUINTA INN',
};
// The ground compiler carries the same traces so that vehicle surfaces
// work even before this hero is resident. Keep a single authoritative copy.
export const layout = JSON.parse(readFileSync(new URL('../../ground/forecourts.json', import.meta.url)));
const paved = new Set(['asphalt', 'concrete', 'brick', 'tile', 'wood', 'metal']);
function inside(x, z, points) {
  let yes = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i],
      [c, d] = points[j];
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) yes = !yes;
  }
  return yes;
}
function segments(line) {
  return line.slice(1).map(([u, v], i) => {
    const [x, z] = line[i],
      dx = u - x,
      dz = v - z,
      l2 = dx * dx + dz * dz;
    return (a, b) => {
      const t = Math.max(0, Math.min(1, ((a - x) * dx + (b - z) * dz) / l2));
      return (a - x - dx * t) ** 2 + (b - z - dz * t) ** 2;
    };
  });
}
export function bake(name) {
  const plan = layout[name],
    { roads, apron, concrete, curbs } = plan;
  const edges = roads.flatMap(segments);
  const all = [...apron, ...roads.flat()];
  const min = (k) => Math.floor(Math.min(...all.map((p) => p[k]))) - 5,
    max = (k) => Math.ceil(Math.max(...all.map((p) => p[k]))) + 5;
  const h = (x, z) => +g.heightAt(x, z, 'ground').toFixed(3);
  const cells = [],
    coverage = new Set();
  // Align to the terrain triangles. Sample the four quarters so we keep a
  // little overlap at asphalt seams, but leave surveyed streets uncovered.
  for (let x = min(0); x <= max(0); x++)
    for (let z = min(1); z <= max(1); z++) {
      const u = x + 0.5,
        v = z + 0.5;
      if (!inside(u, v, apron) && !edges.some((f) => f(u, v) < 15.21)) continue;
      if (
        [0.17, 0.5, 0.83].every((i) =>
          [0.17, 0.5, 0.83].every((j) => paved.has(g.surfaceAt(x + i, z + j, 'ground'))),
        )
      )
        continue;
      coverage.add(x + ',' + z);
      cells.push([
        x,
        z,
        h(x, z),
        h(x, z + 1),
        h(x + 1, z + 1),
        h(x + 1, z),
        concrete && inside(u, v, concrete) ? 1 : 0,
      ]);
    }
  let probes = 0;
  for (const road of roads)
    for (let i = 1; i < road.length; i++) {
      const [x, z] = road[i - 1],
        [u, v] = road[i],
        dx = u - x,
        dz = v - z,
        L = Math.hypot(dx, dz);
      for (let j = 0; j <= Math.ceil(4 * L); j++)
        for (let q = -8; q <= 8; q++) {
          const s = q * 0.2;
          const t = j / Math.ceil(4 * L),
            a = x + t * dx - (s * dz) / L,
            b = z + t * dz + (s * dx) / L;
          probes++;
          if (!paved.has(g.surfaceAt(a, b, 'ground')) && !coverage.has(Math.floor(a) + ',' + Math.floor(b))) {
            const x = Math.floor(a),
              z = Math.floor(b);
            coverage.add(x + ',' + z);
            cells.push([x, z, h(x, z), h(x, z + 1), h(x + 1, z + 1), h(x + 1, z), 0]);
          }
        }
    }
  // Add a return along the triangular verge between the frontage and the taco drive.
  const borders =
    name === 'tapo'
      ? [
          ...curbs,
          [
            [2633, -365],
            [2643, -361.3],
            [2651, -357.9],
            [2656, -355.6],
          ],
        ]
      : curbs;
  const curve = borders.map((path) =>
    path.flatMap(([x, z], i) => {
      if (i === 0) return [[x, z, h(x, z)]];
      const [a, b] = path[i - 1],
        n = Math.ceil(Math.hypot(x - a, z - b) / 2);
      return Array.from({ length: n }, (_, k) => {
        const u = a + ((x - a) * (k + 1)) / n,
          v = b + ((z - b) * (k + 1)) / n;
        return [u, v, h(u, v)];
      });
    }),
  );
  console.log(name, cells.length, 'square metres of infill;', probes, 'lane samples');
  return { cells, curve, roads, heights: roads.map((r) => r.map((pt) => h(...pt))) };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const base = 'refs/shots/strip/critic';
  mkdirSync(base, { recursive: true });
  const names = { canopy: gameName('STRIPES') };
  for (const [key, real] of Object.entries(sources)) {
    const file = 'tools/city/heroes/strip-' + key + '/hero.json';
    const model = JSON.parse(readFileSync(file));
    names[key] = gameName(real);
    model.name = names[key];
    writeFileSync(file, JSON.stringify(model, null, 1) + '\n');
  }
  writeFileSync(base + '/signs.json', JSON.stringify(names));
  for (const name of Object.keys(layout)) writeFileSync(base + '/' + name + '.json', JSON.stringify(bake(name)));
}
