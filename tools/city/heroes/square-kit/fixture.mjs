// A private copy of the game that holds only the square, so checks never disturb the shared city.
// node --experimental-strip-types tools/city/heroes/square-kit/fixture.mjs [slug ...]; then GAME_ROOT=refs/shots/square/game GAME_CACHE=... shot.mjs
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { writeLooks } from '../../../../src/client/world/buildings/look.ts';
import { packTile } from '../../buildings/pack.ts';
import { buildHero } from '../../buildings/hero.ts';
import { SLUGS } from './slugs.mjs';
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : SLUGS;
const root = resolve('refs/shots/square/game'), city = join(root, 'assets/built/city/buildings/');
fs.mkdirSync(city + 'tiles', { recursive: true });
for (const item of ['index.html', 'vite.config.ts', 'src', 'content', 'tools', 'node_modules', 'package.json', 'tsconfig.json', 'data', 'public'])
  if (fs.existsSync(item) && !fs.existsSync(join(root, item))) fs.symlinkSync(resolve(item), join(root, item));
for (const dir of ['assets', 'assets/built', 'assets/built/city', 'assets/built/city/buildings']) for (const name of fs.readdirSync(dir))
  if (!['built', 'city', 'buildings', 'tiles', 'index.json'].includes(name) && !fs.existsSync(join(root, dir, name))) fs.symlinkSync(resolve(dir, name), join(root, dir, name));
const index = { version: 1, tileSize: 128, heroes: {}, buildings: [], sets: {}, cuts: [] };
for (const slug of slugs) {
  if (!fs.existsSync(`tools/city/heroes/${slug}/model.glb`)) continue;
  const { info, building: b, sets, cuts } = await buildHero(slug, index.buildings.length), tile = `${b.id}_0`;
  index.heroes[info.replaces[0]] = slug; index.sets[slug] = sets; index.cuts.push(...cuts);
  index.buildings.push({ source: info.replaces[0], tile, min: b.min, max: b.max, panels: b.panels.length, hero: true });
  const looks = [{ family: 'hero', seed: b.id, skins: [], parts: [], texts: [], hero: slug, origin: info.origin }];
  fs.writeFileSync(`${city}tiles/${tile}.bin`, new Uint8Array(packTile([b], writeLooks({ looks, panels: new Uint8Array(b.panels.length * 4) }))));
}
fs.writeFileSync(city + 'index.json', JSON.stringify(index));
console.log('fixture', index.buildings.map((b) => `${b.source}:${b.panels}`).join(' '));
