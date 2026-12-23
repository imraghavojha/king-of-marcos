import { readFileSync } from 'node:fs';
import { deepStrictEqual, ok, equal } from 'node:assert/strict';
import { join } from 'node:path';
import { arguments_ } from '../bench/page.mjs';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { LAYERS } from '../../src/client/world/buildings/mesh.ts';
import { expand512 } from '../../src/client/world/terrain/fallback.ts';
import { tilesNear } from '../../src/shared/city-load.ts';
import { WEAPONS, TIERS } from '../../src/shared/constants.ts';
import { assign, loadRules } from '../pack/pack.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { firstView } from '../pack/opening.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { shardsFor } from '../../src/client/core/install-manifest.ts';

const args = arguments_(), built = args.assets ?? 'assets/built';
const read = file => readFileSync(join(built, file));
const index = JSON.parse(read('city/buildings/index.json'));
const manifest = JSON.parse(readFileSync(join(args.dist ?? 'refs/perf/dist', 'packs/manifest.json')));
const rules = await loadRules();
if (rules.opening) for (const [path, pack] of await firstView(index)) {
  ok(manifest.files[path], path);
  ok(shardsFor(manifest,'low',pack).includes(manifest.files[path].s), path+' outside '+pack);
}
const zero = { tile: 'empty', min: [0,0,0], max: [1,1,1], panels: 0 };
for (const key of ['a','b']) {
  const decode = (folder, size) => expand512(new Uint8Array(read('city/buildings/textures/' + folder + '/' + key + '.bc7')).buffer, LAYERS.length, size);
  const low = decode('low',512), high = decode('medium/high',1024);
  equal(low.length, LAYERS.length * 512 * 512 * 4);
  deepStrictEqual(low, high, 'Fallback must use the same 512 mip on all tiers');
}
deepStrictEqual(tilesNear({ buildings: [zero, { ...zero, tile: 'occupied', panels: 1 }] }, 0, 0, 1), ['occupied']);
for (const id of CAMPAIGN) {
  const m = await missionFor(id);
  for (const tile of missionTiles(index, m)) {
    const file = manifest.files['city/buildings/tiles/' + tile + '.bin'];
    ok(file, id + ': missing ' + tile);
    const pack = manifest.packs.find(p => p.shards.includes(file.s));
    ok(pack.name.startsWith('area-'), id + ': outside pack ' + tile);
    if (id === CAMPAIGN[0]) equal(pack.name, 'area-' + id);
  }
}
for (const tier of TIERS) {
  const allowed = new Set(shardsFor(manifest, tier));
  const has = path => allowed.has(manifest.files[path]?.s);
  for (const id of WEAPONS) ok(has('weapons/' + tier + '/' + id + '.glb'), id);
  for (const path of Object.keys(manifest.files)) {
    const places = assign(path, rules, () => null);
    equal(has(path), places.some(p => p.tier === 'all' || p.tier === tier), path);
  }
  ok(has('audio/' + (tier === 'low' ? 'low' : 'medium-high') + '/combat.bin'));
  ok(has('city/buildings/textures/' + (tier === 'low' ? 'low' : 'medium/high') + '/a.bc7'));
}
let bytes = 0, far = 0, interiors = 0, count = 0, fullMs = 0, farMs = 0;
const sum = meshes => Object.values(meshes).reduce((n, m) => n + Object.values(m).reduce((k, a) => k + a.byteLength, 0), 0);
for (const slug of new Set(index.buildings.filter(b => b.hero).map(b => index.heroes[b.source]))) {
  const file = slug + '.mesh';
  const path = 'city/buildings/heroes/' + file;
  ok(manifest.files[path], path);
  const buffer = new Uint8Array(read(path)).buffer;
  const a = performance.now(), full = readMeshes(buffer), b = performance.now(), skyline = readMeshes(buffer, true);
  farMs += performance.now() - b;
  fullMs += b - a;
  deepStrictEqual(skyline, Object.fromEntries(Object.entries(full).filter(([name]) => ['far','glass'].includes(name))));
  const outer = readMeshes(buffer,'exterior'), inner = readMeshes(buffer,'interior');
  ok(!outer.inside && !inner.near);
  deepStrictEqual({...outer,...inner},full);
  interiors += sum(inner);
  bytes += sum(full); far += sum(skyline); count++;
}
console.log({ count, bytes, far, interiors, fullMs, farMs });
