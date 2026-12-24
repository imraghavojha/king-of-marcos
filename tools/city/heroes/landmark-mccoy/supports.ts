// Does it fall down the right way? Uses the staged building and the game's own Structure.
//   GAME_ROOT=<stage> node --experimental-strip-types --no-warnings tools/city/heroes/landmark-mccoy/supports.ts
// One missing outer wall must cost only its neighbourhood. Every column on two storeys along one line must bring floors down. Everything under the second floor gone must bring down nearly all.
import { readFile } from 'node:fs/promises';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { heroId, loadCityTile, Structure } from '../../../../src/shared/city-load.ts';

const slug = 'landmark-mccoy', stage = process.env.GAME_ROOT ?? '/tmp/king-of-marcos-science';
const load = async (p: string) => { const b = await readFile(`${stage}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(await readFile(`${stage}/assets/built/city/buildings/index.json`, 'utf8')) as CityIndex, id = heroId(index, slug);
const building = loadCityTile(await load(`city/buildings/tiles/${index.buildings[id].tile}.bin`)).buildings.find((b) => b.id === id)!, { panels } = building;
const glb = await readFile(new URL('./model.glb', import.meta.url)), doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()), names: string[] = doc.scenes[0].nodes.map((n: number) => doc.nodes[n].name);
const base = JSON.parse(await readFile(new URL('./hero.json', import.meta.url), 'utf8')).origin[1];
if (names.filter((n) => n !== 'far').length !== panels.length) throw new Error('stage it first: the model has changed since');
const fell = (ids: number[]) => new Structure(building).remove(ids), pick = (f: (n: string, i: number) => boolean) => names.flatMap((n, i) => (n !== 'far' && f(n, i) ? [i] : []));
const say = (what: string, ids: number[]) => { const f = fell(ids); console.log(`${what}: ${ids.length} removed, ${f.length} more fall (${Math.round((100 * f.length) / panels.length)}%)`); return f.length; };
let worst = 0, name = '', tried = 0;
panels.forEach((p, i) => { if (!['wall', 'column', 'partition'].includes(p.kind)) return; tried++; const n = fell([i]).length; if (n > worst) { worst = n; name = names[i]; } });
console.log(`one panel at a time, ${tried} tried: the worst is ${name}, ${worst} more fall`);
let bad = worst > 60 ? 1 : 0;
const fronts = [...new Set(names.filter((n) => /^(f|h|g|r|t|i|arc|bay)/.test(n) && /^[a-z]+\d*\.[01]\.\d+$/.test(n)).map((n) => n.split('.')[0]))];
for (const f of fronts) { const n = fell(pick((x) => new RegExp(`^${f}\\.[01]\\.`).test(x))).length; if (n > 0.12 * panels.length) { bad++; console.log(`  the whole front ${f} gone costs ${n}`); } }
for (const y of [-4, 6]) if (say(`atrium columns at y ${y}, two lower storeys`, pick((n) => new RegExp(`^col[012]\\..*\\.${y}$`).test(n))) < 15) { bad++; console.log('  too few'); }
const low = say('all walls, partitions and columns of the two lowest storeys', pick((_, i) => ['wall', 'column', 'partition'].includes(panels[i].kind) && panels[i].center[1] < base + 6.6)), high = panels.filter((p) => p.center[1] > base + 6.6).length;
if (low < 0.9 * high) { bad++; console.log(`  only ${low} of ${high} panels above`); }
const left = new Structure(building); left.remove(pick((_, i) => ['wall', 'column', 'partition'].includes(panels[i].kind) && panels[i].center[1] < base + 6.6));
console.log('still up:', [...new Set(names.filter((_, i) => i < panels.length && left.standing[i] && panels[i].center[1] > base + 7).map((n) => n.replace(/[.\d].*/, '')))].join(' ') || 'nothing');
console.log(bad ? `${bad} to fix` : 'all good');
