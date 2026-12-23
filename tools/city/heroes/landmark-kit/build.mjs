// tools/heavy.sh node --experimental-strip-types tools/city/heroes/landmark-kit/build.mjs west
import { survey } from './survey.mjs';
import { edge, camera } from './views.mjs';
import { Site } from '../theatre-center/kit.mjs';
import fs from 'node:fs';
import { deck } from './decks.mjs';
import { buildHero } from '../../buildings/hero.ts';
import { writeMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
import { packTile } from '../../buildings/pack.ts';
import { gzipSync } from 'node:zlib';
const selected = process.argv.slice(2);
const records = [];
for (const v of survey) {
  const { group, slug, key, info, type } = v;
  if (type === 'existing' || !selected.some((name) => [group, key, type, 'all'].includes(name))) continue;
  try {
    const dir = new URL('../' + slug + '/', import.meta.url);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(new URL('hero.json', dir), JSON.stringify(info, null, 1) + '\n');
    const s = new Site(slug),
      e = edge(v);
    s.footprints = info.footprints;
    if (type === 'tank') (await import('./tank.mjs')).tank(s);
    else if (['site', 'deck'].includes(type)) deck(s, v, e);
    else await (await import('./shell.mjs')).shell(s, v, e);
    s.shots = { approach: camera(v) };
    await s.save(
      'Survey ' +
        v.id +
        '. Exterior model. The plan, holes and maximum height come from the city survey. Entrance detail, floor division and furnishings are reconstructed. See ../landmark-kit/REPORT.md for references and limits.',
    );
    const { building, meshes, notes } = await buildHero(slug, v.i);
    const bytes = writeMeshes(meshes),
      panels = new Uint8Array(packTile([building]));
    // Only the city publisher may swap shared tile, panel and mesh files.
    const row = {
      key,
      group,
      slug,
      panels: building.panels.length,
      triangles: Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.index.length / 3])),
      raw: bytes.length + panels.length,
      gzip: gzipSync(bytes, { level: 7 }).length + gzipSync(panels, { level: 7 }).length,
      notes,
    };
    records.push(row);
    console.log(key, row.triangles.near, row.gzip, notes.join(' '));
    fs.writeFileSync(new URL('counts.json', dir), JSON.stringify(row, null, 1) + '\n');
  } catch (error) {
    console.log('ERROR', key, String(error).slice(0, 450));
    process.exitCode = 1;
  }
}
console.log(
  'Total bytes',
  records.reduce((s, r) => s + r.gzip, 0),
);

if (records.length && !process.exitCode && !process.env.MODEL_ONLY) {
  const { publish } = await import('../../buildings/compile.ts');
  await publish(records.map((r) => r.slug));
}
