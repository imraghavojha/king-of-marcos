// What falls when something is taken away. One wall must cost little, a row of columns must bring the house down.
//   GAME_ROOT=/tmp/stage node --experimental-strip-types tools/city/heroes/landmark-roy/collapse.ts
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { Structure } from '../../../../src/shared/city-load.ts';
import { buildHero } from '../../buildings/hero.ts';

const slug = 'landmark-roy', { building, sets } = await buildHero(slug, 0), scene = (await new NodeIO().read(`tools/city/heroes/${slug}/model.glb`)).getRoot().listScenes()[0];
const names = scene.listChildren().filter((n) => n.getName() !== 'far').map((n) => n.getName()), panels = building.panels;
if (names.length !== panels.length) throw new Error(`${names.length} names for ${panels.length} panels`);
const total = panels.length, big = (list: number[]) => list.filter((i) => ['floor', 'roof', 'wall'].includes(panels[i].kind)).length;
const drop = (ids: number[]) => new Structure(building).remove(ids), of = (re: RegExp) => names.flatMap((n, i) => (re.test(n) ? [i] : []));
let worst: [number, string][] = [], bad = 0;
panels.forEach((p, i) => { if (p.kind === 'wall' || p.kind === 'column') worst.push([big(drop([i])), names[i]]); });
worst.sort((a, b) => b[0] - a[0]);
console.log(`${total} panels; worst single walls and columns (floors, roofs and walls lost): ${worst.slice(0, 6).map(([n, s]) => `${s} ${n}`).join(', ')}`);
if (worst[0][0] > 24) { bad++; console.log('FAIL one piece costs too much'); }
/** Floors, roofs and walls that fall, storey by storey. */
const tall = (list: number[]) => { const n = new Map<number, number>(); for (const i of list) if (['floor', 'roof', 'wall'].includes(panels[i].kind)) n.set(panels[i].storey, (n.get(panels[i].storey) ?? 0) + 1); return n; };
for (const [what, ids, least, storeys] of [
  ['columns of the entrance floor', of(/^col1\./), 200, 4], ['columns along the south corridor, entrance floor', of(/^col1\..*\.-1[36]\.5$/), 60, 4], ['columns along the north corridor, entrance floor', of(/^col1\..*\.[03]\.3$/), 50, 4],
  ['columns of the third floor', of(/^col3\./), 100, 2], ['posts and wall of the high bay on the yard', of(/^(stan|nw\.)/), 6, 1],
] as [string, number[], number, number][]) { const lost = drop(ids), n = tall(lost); console.log(`${ids.length} ${what}: ${lost.length} fall, ${big(lost)} of them floors, roofs and walls: ${[...n].sort((a, b) => a[0] - b[0]).map(([k, c]) => `storey ${k} ${c}`).join(', ')}`); if (big(lost) < least || n.size < storeys) { bad++; console.log(`FAIL expected ${least} over ${storeys} storeys`); } }
for (const [name, runs] of Object.entries(sets)) { const ids = runs.flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a + i)), lost = drop(ids); console.log(`set ${name}: ${ids.length} panels, ${lost.length} others fall without it`); if (lost.length) { bad++; console.log(`FAIL ${lost.slice(0, 5).map((i) => names[i]).join(', ')}`); } }
console.log(bad ? `${bad} to fix` : 'all good'); process.exitCode = bad ? 1 : 0;
