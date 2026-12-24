// What falls when something is taken away: one wall or column must cost little, a row of columns must bring its part down.
//   GAME_ROOT=/tmp/stage node --experimental-strip-types tools/city/heroes/landmark-chem/falls.ts [slug]      rows in <slug>/falls.json: name, pattern, least number of floors, roofs and walls
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { Structure } from '../../../../src/shared/city-load.ts';
import { buildHero } from '../../buildings/hero.ts';

const slug = process.argv[2] ?? 'landmark-chem', { building, sets, info } = await buildHero(slug, 0), scene = (await new NodeIO().read(`tools/city/heroes/${slug}/model.glb`)).getRoot().listScenes()[0];
const names = scene.listChildren().filter((n) => n.getName() !== 'far').map((n) => n.getName()), panels = building.panels;
if (names.length !== panels.length) throw new Error(`${names.length} names for ${panels.length} panels`);
const big = (list: number[]) => list.filter((i) => ['floor', 'roof', 'wall'].includes(panels[i].kind)).length, drop = (ids: number[]) => new Structure(building).remove(ids), of = (re: RegExp) => names.flatMap((n, i) => (re.test(n) ? [i] : []));
const worst: [number, string][] = []; let bad = 0;
panels.forEach((p, i) => { if (p.kind === 'wall' || p.kind === 'column') worst.push([big(drop([i])), names[i]]); });
worst.sort((a, b) => b[0] - a[0]);
console.log(`${panels.length} panels; worst single walls and columns (floors, roofs and walls lost): ${worst.slice(0, 6).map(([n, s]) => `${s} ${n}`).join(', ')}`);
if (worst[0][0] > 24) { bad++; console.log('FAIL one piece costs too much'); }
const gone = new Structure(building); gone.remove(panels.flatMap((p, i) => (p.supports.length || p.kind === 'floor' || p.kind === 'stair' ? [] : [i])));
const left = panels.flatMap((p, i) => (gone.standing[i] && p.center[1] > info.origin[1] + 1.5 ? [names[i]] : [])), kinds = new Map<string, number>(); for (const n of left) { const k = n.replace(/[.\d].*$/, ''); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
if (process.env.LIST) console.log(left.filter((n) => new RegExp(process.env.LIST!).test(n)).map((n) => `${n} <- ${panels[names.indexOf(n)].supports.filter((q) => gone.standing[q]).map((q) => names[q]).slice(0, 3).join(' ')}`).join('\n'));
console.log(`ground storey gone: ${left.length} still stand: ${[...kinds].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, n]) => `${k} ${n}`).join(', ')}`);
for (const [what, re, least] of JSON.parse(readFileSync(new URL(`../${slug}/falls.json`, import.meta.url), 'utf8')) as [string, string, number][]) { const ids = of(new RegExp(re)), n = big(drop(ids)); console.log(`${ids.length} ${what}: ${n} floors, roofs and walls fall`); if (!ids.length || n < least) { bad++; console.log(`FAIL at least ${least} should`); } }
for (const [name, runs] of Object.entries(sets)) { const ids = runs.flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a + i)), lost = drop(ids); console.log(`set ${name}: ${ids.length} panels, ${lost.length} others fall without it`); if (lost.length) { bad++; console.log(`FAIL ${lost.slice(0, 5).map((i) => names[i]).join(', ')}`); } }
console.log(bad ? `${bad} to fix` : 'all good'); process.exitCode = bad ? 1 : 0;
