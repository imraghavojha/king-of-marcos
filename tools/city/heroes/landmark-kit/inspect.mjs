// Read actual compiled city appearances and their geometry before replacing anything.
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { readLooks } from '../../../../src/client/world/buildings/look.ts';
import fs from 'node:fs';
import { generate } from '../../buildings/grammar.ts';
import { loadCity } from '../../buildings/compile.ts';
import { survey } from './survey.mjs';
const root = 'assets/built/city/buildings/',
  index = JSON.parse(fs.readFileSync(root + 'index.json'));
const result = [];
const generator = process.argv.includes('--generated') ? await loadCity() : null;
for (let { i, key, id, b, group } of survey) {
  const entry = index.buildings[i];
  if (entry.source !== id) throw Error(id);
  if (!entry.panels) {
    result.push([key, id, group, 'underground']);
    continue;
  }
  if (generator) {
    const {
      building: { panels, max },
      look,
    } = generate(b, i, generator.site(i));
    result.push([
      key,
      id,
      group,
      look.family,
      panels.length,
      panels.filter((p) => p.kind === 'door').length,
      +(max[1] - b.groundY - b.ridge).toFixed(2),
      look.texts.join('/'),
    ]);
    continue;
  }
  const tile = loadCityTile(new Uint8Array(fs.readFileSync(root + 'tiles/' + entry.tile + '.bin')).buffer);
  const j = tile.buildings.findIndex((q) => q.id === i),
    look = readLooks(tile.extra).looks[j];
  const { panels, max } = tile.buildings[j];
  result.push([
    key,
    id,
    group,
    look.family,
    panels.length,
    panels.filter((p) => p.kind === 'door').length,
    +(max[1] - b.groundY - b.ridge).toFixed(2),
    look.texts.join('/'),
  ]);
}
const folder = 'refs/shots/landmarks/before';
fs.mkdirSync(folder, { recursive: true });
const dest = generator ? 'generated.tsv' : fs.existsSync(folder + '/audit.tsv') ? 'current.tsv' : 'audit.tsv';
fs.writeFileSync(folder + '/' + dest, result.map((r) => r.join('\t')).join('\n'));
