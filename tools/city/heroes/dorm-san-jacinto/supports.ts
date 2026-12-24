// Does a hall fall down the right way? Uses the staged building and the game's own Structure.
//   GAME_ROOT=<stage> node --experimental-strip-types --no-warnings tools/city/heroes/dorm-san-jacinto/supports.ts <slug> <height of the first storey, metres above the origin>
// One missing piece must cost only its neighbourhood, a whole front only its own side, and with the lowest storey gone nearly all must come down.
import { readFile } from 'node:fs/promises';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { heroId, loadCityTile, Structure } from '../../../../src/shared/city-load.ts';

const slug = process.argv[2], top = Number(process.argv[3]), stage = process.env.GAME_ROOT ?? '/tmp/king-of-marcos-science';
const load = async (p: string) => { const b = await readFile(`${stage}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(await readFile(`${stage}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex, id = heroId(index, slug);
const building = loadCityTile(await load(`city/buildings/tiles/${index.buildings[id].tile}.bin`)).buildings.find((b) => b.id === id)!, { panels } = building;
const glb = await readFile(new URL(`../${slug}/model.glb`, import.meta.url)), doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()), names: string[] = doc.scenes[0].nodes.map((n: number) => doc.nodes[n].name);
const base = JSON.parse(await readFile(new URL(`../${slug}/hero.json`, import.meta.url), 'utf8')).origin[1];
if (names.filter((n) => n !== 'far').length !== panels.length) throw new Error('stage it first: the model has changed since');
const fell = (ids: number[]) => new Structure(building).remove(ids), pick = (f: (n: string, i: number) => boolean) => names.flatMap((n, i) => (n !== 'far' && f(n, i) ? [i] : []));
let bad = 0, tried = 0;
const cost: [number, string][] = [];
panels.forEach((p, i) => { if (['wall', 'column', 'partition'].includes(p.kind)) { tried++; cost.push([fell([i]).length, names[i]]); } });
cost.sort((a, b) => b[0] - a[0]); console.log(`one panel at a time, ${tried} tried; the worst: ${cost.slice(0, 5).map(([n, s]) => `${s} ${n}`).join(', ')}`);
if (cost[0][0] > 60) bad++;
const fronts = new Map<string, number[]>();
panels.forEach((p, i) => { const m = /^([a-z]+\d*)u?\.(\d)\./.exec(names[i]); if (p.kind === 'wall' && m && Number(m[2]) < 2) fronts.set(m[1], [...(fronts.get(m[1]) ?? []), i]); });
for (const [f, ids] of fronts) { const n = fell(ids).length; if (n > 0.12 * panels.length) { bad++; console.log(`  the two lower storeys of ${f} gone costs ${n}`); } }
const low = pick((_, i) => ['wall', 'column', 'partition'].includes(panels[i].kind) && panels[i].center[1] < base + top), above = panels.filter((p) => p.center[1] > base + top + 0.4).length, gone = fell(low).length;
console.log(`${fronts.size} fronts tried; the lowest storey gone: ${low.length} removed, ${gone} more fall, ${above} stood above it`);
if (gone < 0.9 * above) bad++;
const left = new Structure(building); left.remove(low);
console.log('still up:', [...new Set(names.filter((_, i) => i < panels.length && left.standing[i] && panels[i].center[1] > base + top + 0.5).map((n) => n.replace(/[.\d].*/, '')))].join(' ') || 'nothing');
console.log(bad ? `${bad} to fix` : 'all good');
