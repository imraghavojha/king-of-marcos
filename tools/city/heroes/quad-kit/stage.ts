// Shows campus heroes in the real game without touching the shared city build.
//   node --experimental-strip-types tools/city/heroes/quad-kit/stage.ts old-main [more slugs]
//   GAME_ROOT=/tmp/king-of-marcos-campus GAME_CACHE=/tmp/king-of-marcos-campus-cache node tools/bench/shot.mjs ...
// HIDE=c41152,c23509 leaves out buildings that stand in the way of a comparison.
// It makes a folder of links to the checkout in which only the tiles that hold these heroes are real files.
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { dirname } from 'node:path';
import { mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { CityIndex, GroundCut } from '../../../../src/shared/city.ts';
import { cutGround, loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { readLooks, writeLooks, type BuildingLook } from '../../../../src/client/world/buildings/look.ts';
import { writeMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';
import { buildHero } from '../../buildings/hero.ts';
import { packTile } from '../../buildings/pack.ts';

const repo = fileURLToPath(new URL('../../../../', import.meta.url)), stage = process.env.GAME_ROOT ?? '/tmp/king-of-marcos-campus';
const slugs = process.argv.slice(2), shared = `${repo}assets/built/city/buildings/`, mine = `${stage}/assets/built/city/buildings/`;

/**
 * The real place of a path must not be the live game. A stage whose folder is a link into the checkout once put four test buildings and a new
 * ground into the live city.
 */
function outside(path: string): void {
  let at = path; while (!existsSync(at)) at = dirname(at);
  const live = realpathSync(`${repo}assets/built`), real = realpathSync(at);
  if (real === live || real.startsWith(`${live}/`)) throw new Error(`${path} leads into the live game (${real}). Nothing written. Make that folder of the stage a copy of its own: rm the link, then cp -Rc.`);
}
for (const place of ['', '/city', '/city/buildings', '/city/buildings/heroes', '/city/buildings/tiles', '/city/ground']) outside(`${stage}/assets/built${place}`);

async function mirror(from: string, to: string, except: string[]) {
  await mkdir(to, { recursive: true });
  for (const name of await readdir(from)) if (!except.includes(name) && !existsSync(`${to}/${name}`)) { await rm(`${to}/${name}`, { force: true }); await symlink(`${from}/${name}`, `${to}/${name}`); }
}
await mirror(repo.slice(0, -1), stage, ['assets', '.git', 'dist']);
await mirror(`${repo}assets`, `${stage}/assets`, ['built']);
await mirror(`${repo}assets/built`, `${stage}/assets/built`, ['city']);
await mirror(`${repo}assets/built/city`, `${stage}/assets/built/city`, ['buildings', 'ground']);
await mirror(shared.slice(0, -1), mine.slice(0, -1), ['heroes', 'tiles', 'index.json']);
await mirror(`${repo}assets/built/city/ground`, `${stage}/assets/built/city/ground`, ['height.bin']);
await mirror(`${shared}heroes`, `${mine}heroes`, []);
await mirror(`${shared}tiles`, `${mine}tiles`, []);

/** Writes a real file, replacing a link rather than writing through it. */
async function own(path: string, data: Uint8Array | string) {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) await rm(path);
  outside(path);
  await writeFile(path, data);
}
const buffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

const kept = `${stage}/heroes.json`, before: string[] = existsSync(kept) ? JSON.parse(await readFile(kept, 'utf8')) : [];
const all = [...new Set([...before, ...slugs])].filter((s) => existsSync(`${repo}tools/city/heroes/${s}/model.glb`));
const index = JSON.parse(await readFile(`${shared}index.json`, 'utf8')) as CityIndex & { heroes: Record<string, string> };
const cutsMade: GroundCut[] = [], sets: NonNullable<CityIndex['sets']> = {};
const at = new Map(index.buildings.map((b, i) => [b.source, i])), tiles = new Map<string, { id: number; slug: string }[]>(), gone = new Set<number>();
for (const slug of all) {
  const { replaces } = JSON.parse(await readFile(`${repo}tools/city/heroes/${slug}/hero.json`, 'utf8')) as { replaces: string[] };
  const ids = replaces.map((id) => at.get(id) ?? (() => { throw new Error(`${slug}: no building ${id} in the city`); })());
  ids.slice(1).forEach((id) => gone.add(id));
  const tile = index.buildings[ids[0]].tile;
  tiles.set(tile, [...(tiles.get(tile) ?? []), { id: ids[0], slug }]);
}
for (const id of (process.env.HIDE ?? '').split(',').filter(Boolean)) gone.add(at.get(id)!);
// A building that is gone can have been the last one in its tile. Then the city has no such tile any more.
for (const id of gone) { const { tile } = index.buildings[id]; if (!tiles.has(tile) && existsSync(`${shared}tiles/${tile}.bin`)) tiles.set(tile, []); index.buildings[id].panels = 0; }
for (const [tile, heroes] of tiles) {
  const source = loadCityTile(buffer(await readFile(`${shared}tiles/${tile}.bin`))), looks = readLooks(source.extra);
  let from = 0;
  const list = source.buildings.map((building, i) => { const n = building.panels.length * 4, meta = looks.panels.slice(from, from + n); from += n; return { building, look: looks.looks[i], meta }; });
  const out = list.filter((m) => !gone.has(m.building.id) && !heroes.some((h) => h.id === m.building.id));
  for (const { id, slug } of heroes) {
    const built = await buildHero(slug, id).catch((e: Error) => { console.log(`BROKEN ${e.message}`); return null; });
    if (!built) continue;
    const { building, meshes, info, notes, sets: named, cuts } = built;
    cutsMade.push(...cuts); if (Object.keys(named).length) sets[slug] = named;
    await own(`${mine}heroes/${slug}.mesh`, writeMeshes(meshes));
    index.heroes[info.replaces[0]] = slug;
    index.buildings[id] = { ...index.buildings[id], min: building.min, max: building.max, panels: building.panels.length, hero: true };
    out.push({ building, look: { family: 'hero', seed: id, skins: [], parts: [], texts: [], hero: slug, origin: info.origin } as BuildingLook, meta: new Uint8Array(building.panels.length * 4) });
    if (slugs.includes(slug)) {
      console.log(`${slug}: building ${id}, ${building.panels.length} panels, ${Object.entries(meshes).map(([k, m]) => `${k} ${m.index.length / 3}`).join(', ')}`);
      for (const note of notes) console.log(`  check: ${note}`);
    }
  }
  out.sort((a, b) => a.building.id - b.building.id);
  const meta = new Uint8Array(out.reduce((s, m) => s + m.meta.length, 0));
  let to = 0;
  for (const m of out) { meta.set(m.meta, to); to += m.meta.length; }
  await own(`${mine}tiles/${tile}.bin`, new Uint8Array(packTile(out.map((m) => m.building), writeLooks({ looks: out.map((m) => m.look), panels: meta }))));
}
index.sets = { ...index.sets, ...sets };
await own(`${mine}index.json`, JSON.stringify(index));
// Until the game applies ground cuts itself, bake them into this copy of the height field.
const land = buffer(await readFile(`${repo}assets/built/city/ground/height.bin`)), field = loadHeight(land);
cutGround(field as unknown as Parameters<typeof cutGround>[0], cutsMade);
if (field.fine.values.buffer !== land) throw new Error('The height field no longer shares its buffer; the cuts were lost');
await own(`${stage}/assets/built/city/ground/height.bin`, new Uint8Array(land));
await writeFile(kept, JSON.stringify(all));
