// A private copy of the game that holds only the square, so checks never disturb the shared city.
// node --experimental-strip-types tools/city/heroes/square-kit/fixture.mjs [slug ...]; then GAME_ROOT=refs/shots/square/game GAME_CACHE=... shot.mjs
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { cutGround, loadCityTile } from '../../../../src/shared/city-load.ts';
import { writeLooks } from '../../../../src/client/world/buildings/look.ts';
import { packTile } from '../../buildings/pack.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { writeMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
import { buildHero } from '../../buildings/hero.ts';
import { SLUGS } from './slugs.mjs';
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : SLUGS;
const root = resolve('refs/shots/square/game'), city = join(root, 'assets/built/city/buildings/');
fs.mkdirSync(city + 'tiles', { recursive: true });
for (const item of ['index.html', 'vite.config.ts', 'src', 'content', 'tools', 'node_modules', 'package.json', 'tsconfig.json', 'data', 'public'])
  if (fs.existsSync(item) && !fs.existsSync(join(root, item))) fs.symlinkSync(resolve(item), join(root, item));
for (const dir of ['assets', 'assets/built', 'assets/built/city', 'assets/built/city/buildings']) for (const name of fs.readdirSync(dir))
  if (!['built', 'city', 'buildings', 'tiles', 'heroes', 'index.json'].includes(name) && !fs.existsSync(join(root, dir, name))) fs.symlinkSync(resolve(dir, name), join(root, dir, name));
if (fs.lstatSync(city + 'heroes', { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(city + 'heroes');
fs.mkdirSync(city + 'heroes', { recursive: true });
const index = { version: 1, tileSize: 128, heroes: {}, buildings: [], sets: {}, cuts: [] };
for (const slug of slugs) {
  if (!fs.existsSync(`tools/city/heroes/${slug}/model.glb`)) continue;
  const { info, building: b, meshes, sets, cuts } = await buildHero(slug, index.buildings.length), tile = `${b.id}_0`;
  fs.writeFileSync(`${city}heroes/${slug}.mesh`, writeMeshes(meshes));
  index.heroes[info.replaces[0]] = slug; index.sets[slug] = sets; index.cuts.push(...cuts);
  index.buildings.push({ source: info.replaces[0], tile, min: b.min, max: b.max, panels: b.panels.length, hero: true });
  const looks = [{ family: 'hero', seed: b.id, skins: [], parts: [], texts: [], hero: slug, origin: info.origin }];
  fs.writeFileSync(`${city}tiles/${tile}.bin`, new Uint8Array(packTile([b], writeLooks({ looks, panels: new Uint8Array(b.panels.length * 4) }))));
}
// The running game does not apply index.cuts yet, so this copy of the ground is cut beforehand.
const dir = join(root, 'assets/built/city/ground'), source = resolve('assets/built/city/ground');
if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(dir);
fs.mkdirSync(dir, { recursive: true });
for (const name of fs.readdirSync(source)) if (!GROUND_PATH.endsWith(name) && !fs.existsSync(join(dir, name))) fs.symlinkSync(join(source, name), join(dir, name));
const raw = fs.readFileSync(join('assets/built', GROUND_PATH)), field = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
cutGround(loadHeight(field), index.cuts); fs.writeFileSync(join(root, 'assets/built', GROUND_PATH), new Uint8Array(field));
fs.writeFileSync(city + 'index.json', JSON.stringify(index));
console.log('fixture', index.buildings.map((b) => `${b.source}:${b.panels}`).join(' '));
