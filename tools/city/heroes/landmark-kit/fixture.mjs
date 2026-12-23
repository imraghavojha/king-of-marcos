// Private bench overlay on the current tiles. Preserve neighbouring occlusion,
// live terrain, simulation IDs and existing hero meshes in a shared checkout.
import fs from 'node:fs';
import { resolve, join } from 'node:path';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { readLooks, writeLooks } from '../../../../src/client/world/buildings/look.ts';
import { packTile } from '../../buildings/pack.ts';
import { survey } from './survey.mjs';
const base = 'assets/built/city/buildings/',
  index = JSON.parse(fs.readFileSync(base + 'index.json'));
const root = resolve('refs/shots/landmarks/test/game'),
  city = join(root, base);
fs.mkdirSync(city + 'tiles', { recursive: true });
for (const item of [
  'index.html',
  'vite.config.ts',
  'src',
  'content',
  'tools',
  'node_modules',
  'package.json',
  'assets/built/city/ground',
  base + 'heroes',
  base + 'textures',
]) {
  const to = join(root, item);
  if (!fs.existsSync(to)) fs.symlinkSync(resolve(item), to);
}
const input = (f) => loadCityTile(new Uint8Array(fs.readFileSync(base + f)).buffer);
const list = survey.filter((v) => index.buildings[v.i].panels && fs.existsSync(base + 'heroes/' + v.slug + '.panels'));
const models = new Map(list.map((v) => [v.i, v]));
const update = new Set(list.map((v) => index.buildings[v.i].tile + '.bin'));
for (const name of fs.readdirSync(base + 'tiles')) {
  const to = city + 'tiles/' + name;
  if (!update.has(name)) {
    if (!fs.existsSync(to)) fs.symlinkSync(resolve(base + 'tiles/' + name), to);
    continue;
  }
  const raw = input('tiles/' + name),
    looks = readLooks(raw.extra),
    chunks = [];
  let offset = 0;
  const buildings = raw.buildings.map((old, j) => {
    const meta = looks.panels.subarray(offset, offset + old.panels.length * 4);
    offset += meta.length;
    const v = models.get(old.id);
    if (!v) {
      chunks.push(meta);
      return old;
    }
    const b = input('heroes/' + v.slug + '.panels').buildings[0];
    b.id = old.id;
    const entry = index.buildings[b.id];
    entry.min = b.min;
    entry.max = b.max;
    entry.panels = b.panels.length;
    entry.hero = true;
    index.heroes[entry.source] = v.slug;
    looks.looks[j] = { family: 'hero', hero: v.slug, origin: v.info.origin, seed: b.id, skins: [], parts: [], texts: [] };
    chunks.push(new Uint8Array(entry.panels * 4));
    return b;
  });
  const packed = packTile(buildings, writeLooks({ looks: looks.looks, panels: Buffer.concat(chunks) }));
  fs.writeFileSync(to + '.tmp', new Uint8Array(packed));
  fs.renameSync(to + '.tmp', to);
}
fs.writeFileSync(city + 'index.json', JSON.stringify(index));
console.log('Fixture includes', list.length, 'authored buildings alongside the rest of the city.');
