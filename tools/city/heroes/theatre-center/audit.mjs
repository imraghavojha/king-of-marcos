// tools/heavy.sh node --experimental-strip-types tools/city/heroes/theatre-center/audit.mjs
import fs from 'node:fs';
import { loadCityTile, Structure } from '../../../../src/shared/city-load.ts';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
const homes = new URL('../', import.meta.url);
const slugs = [
  'theatre-center',
  'jc-kellam',
  ...fs
    .readdirSync(homes)
    .filter((s) => s.startsWith('dorm-') && s !== 'dorm-kit')
    .sort(),
];
const rows = [];
for (const slug of slugs) {
  const file = (f) => new URL(slug + '/' + f, homes);
  const read = (ext) => new Uint8Array(fs.readFileSync('assets/built/city/buildings/heroes/' + slug + '.' + ext)).buffer;
  const [b] = loadCityTile(read('panels')).buildings;
  const meshes = readMeshes(read('mesh'));
  const structure = new Structure(b);
  const site = JSON.parse(fs.readFileSync(file('site.json')));
  const counts = ['near', 'glass', 'inside', 'mid', 'far'].map((k) =>
    k === 'mid' && !meshes.mid ? meshes.near.coarse.reduce((a, b) => a + b, 0) / 3 : meshes[k].index.length / 3,
  );
  if (counts[0] > 60000 || counts[2] > 120000 || counts[4] > 1500) throw Error(slug + ' triangle budget');
  let slope = 0,
    most = 0;
  b.panels.forEach((panel, id) => {
    if (panel.kind === 'stair') slope = Math.max(slope, (Math.abs(panel.pitch) * 180) / Math.PI);
    if (
      panel.opening &&
      panel.kind !== 'window' &&
      panel.kind !== 'floor' &&
      panel.opening[1] + panel.half[1] < 0.1 &&
      panel.opening[2] - panel.opening[0] < 0.99
    )
      throw Error(slug + ' narrow doorway ' + id);
    if (panel.kind !== 'wall') return;
    structure.standing.fill(1);
    const fallen = structure.remove([id]);
    most = Math.max(most, fallen.length);
    if (fallen.length > 0.45 * b.panels.length) throw Error(slug + ' unstable on removal of ' + id);
  });
  if (slope > 38.001) throw Error(slug + ' steep stair');
  if (site.probes) {
    const bytes = fs.readFileSync(file('probes.bin'));
    if (
      bytes.readUInt32LE(0) !== 0x42504d4b ||
      bytes.length !== 44 + 24 * bytes.readUInt32LE(8) * bytes.readUInt32LE(12) * bytes.readUInt32LE(16)
    )
      throw Error('Probe mismatch ' + slug);
  }
  rows.push([slug, b.panels.length, ...counts, slope.toFixed(1), most, site.lights.length]);
}
const table = [
  '| Model | Panels | Near | Glass | Inside | Mid | Far | Steepest stair (°) | Extra panels lost | Lamps |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...rows.map((row) => '| ' + row.join(' | ') + ' |'),
];
fs.writeFileSync(
  new URL('COUNTS.md', import.meta.url),
  '# Compiled geometry\n\nNear through far count triangles. Lamps exclude moving spots. Extra panels lost is the largest cascade after destroying any one wall panel on an intact building.\n\n' +
    table.join('\n') +
    '\n',
);
console.log(slugs.length, 'models verified');
