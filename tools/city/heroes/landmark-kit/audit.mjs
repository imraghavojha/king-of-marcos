import fs from 'node:fs';
import { loadCityTile, Structure } from '../../../../src/shared/city-load.ts';
import { survey } from './survey.mjs';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
import { gzipSync } from 'node:zlib';
const lamps = [],
  summary = {},
  entries = [],
  taken = new Map(),
  errors = [];
let count = 0,
  worst = 0;
for (const v of survey) {
  if (v.type === 'existing') continue;
  if (taken.has(v.id)) throw Error('Duplicate ' + v.id);
  taken.set(v.id, v.slug);
  const dir = new URL('../' + v.slug + '/', import.meta.url);
  const file = (f) => new URL(f, dir);
  const info = JSON.parse(fs.readFileSync(file('hero.json')));
  if (info.replaces[0] !== v.id || JSON.stringify(info.footprints) !== JSON.stringify(v.info.footprints))
    throw Error('Outline changed ' + v.key);
  const source = JSON.parse(fs.readFileSync(file('site.json')));
  for (const l of source.lights) lamps.push([...l.position, l.candela, l.radius, l.color]);
  const input = (f) => new Uint8Array(fs.readFileSync('assets/built/city/buildings/heroes/' + v.slug + '.' + f));
  const panels = input('panels'),
    mesh = input('mesh'),
    [b] = loadCityTile(panels.buffer).buildings;
  const { near, glass, far } = readMeshes(mesh.buffer);
  const total = (near.index.length + glass.index.length) / 3,
    distant = far.index.length / 3;
  const delta = b.max[1] - info.origin[1] - info.ridge;
  const structure = new Structure(b);
  for (const [i, p] of b.panels.entries())
    if (p.kind === 'wall') {
      structure.standing.fill(1);
      const lost = structure.remove([i]).length;
      count++;
      worst = Math.max(worst, lost / b.panels.length);
      if (lost > b.panels.length * 0.45) errors.push([v.key, 'wall', i, lost, b.panels.length]);
    }
  structure.standing.fill(1);
  const unsupported = b.panels.flatMap((p, i) =>
    p.supports.length === 0 && p.kind !== 'floor' && p.kind !== 'stair' ? [i] : [],
  );
  structure.remove(unsupported);
  const left = b.panels.filter((p, i) => structure.standing[i] && p.center[1] > info.origin[1] + 1.5).length;
  if (left || Math.abs(delta) > 1 || total > 60000 || distant > 1500 || near.ranges.length !== b.panels.length * 2)
    errors.push([v.key, delta, left, total, distant]);
  const dst = (summary[v.group] ??= { models: 0, panels: 0, near: 0, far: 0, raw: 0, gzip: 0, lamps: 0 });
  const zipped = gzipSync(panels, { level: 7 }).length + gzipSync(mesh, { level: 7 }).length;
  dst.models++;
  dst.panels += b.panels.length;
  dst.near += total;
  dst.far += distant;
  dst.raw += panels.length + mesh.length;
  dst.gzip += zipped;
  dst.lamps += source.lights.length;
  entries.push(
    '| ' + [v.id, v.slug, v.sign || '—', b.panels.length, total, distant, delta.toFixed(2), zipped].join(' | ') + ' |',
  );
}
fs.writeFileSync(new URL('lights.json', import.meta.url), JSON.stringify(lamps) + '\n');
fs.writeFileSync(
  new URL('inventory.md', import.meta.url),
  '# Landmark inventory\n\nSurvey IDs, authored signage, triangle counts and height differences from the source survey. Gzip includes standalone panels and mesh, measured at pack level 7.\n\n| Source | Model | Sign | Panels | Near incl. glass | Far | Δ m | Gzip B |\n|---|---|---|---:|---:|---:|---:|---:|\n' +
    entries.join('\n') +
    '\n',
);
console.log(summary, { testedWalls: count, largestCascadeFraction: worst }, errors);
if (errors.length) process.exitCode = 1;
