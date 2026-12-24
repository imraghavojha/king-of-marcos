// What falls when something is taken away, for Mathematics, Derrick and Comal: one wall must cost little, a set must take nothing with it, no room may hang on its furniture.
//   node --experimental-strip-types --no-warnings tools/city/heroes/quad-math/collapse.ts quad-derrick [more]
import { NodeIO } from '@gltf-transform/core';
import { Structure } from '../../../../src/shared/city-load.ts';
import { buildHero } from '../../buildings/hero.ts';

let bad = 0;
if (process.argv.length < 3) throw new Error('name a building');
for (const slug of process.argv.slice(2)) {
  const { building, sets } = await buildHero(slug, 0), scene = (await new NodeIO().read(`tools/city/heroes/${slug}/model.glb`)).getRoot().listScenes()[0];
  const names = scene.listChildren().filter((n) => n.getExtras().panel).map((n) => n.getName()), panels = building.panels;
  if (names.length !== panels.length) throw new Error(`${names.length} names for ${panels.length} panels`);
  const heavy = (list: number[]) => list.filter((i) => ['floor', 'roof', 'wall'].includes(panels[i].kind) && !/^(x|site)\./.test(names[i])).length, drop = (ids: number[]) => new Structure(building).remove(ids);
  const worst = panels.flatMap((p, i) => (p.kind === 'wall' || p.kind === 'column' || p.kind === 'partition' ? [[heavy(drop([i])), names[i]] as [number, string]] : [])).sort((a, b) => b[0] - a[0]);
  console.log(`${slug}: ${panels.length} panels; worst single pieces (floors, roofs, walls lost): ${worst.slice(0, 5).map(([n, s]) => `${s} ${n}`).join(', ')}`);
  const mine = names.flatMap((n, i) => (/^x\./.test(n) ? [i] : [])), lost = drop(mine).filter((i) => !/^(x|site)\./.test(names[i]));
  console.log(`  without all ${mine.length} pieces of furniture ${lost.length} pieces of the house fall`); if (lost.length) { bad++; console.log('  FAIL', lost.slice(0, 5).map((i) => names[i])); }
  const down = drop(panels.flatMap((p, i) => (p.storey === 0 && (p.kind === 'wall' || p.kind === 'column') ? [i] : [])));
  console.log(`  without the lowest storey's walls ${down.length} pieces fall, ${heavy(down)} floors, roofs and walls`); if (heavy(down) < 40) { bad++; console.log('  FAIL the house hangs in the air'); }
  // Not all: Derrick's north wing stands on the hill, a storey higher.
  const all = drop(panels.flatMap((p, i) => (p.storey === 0 && ['wall', 'column', 'partition'].includes(p.kind) ? [i] : []))), upper = panels.filter((p, i) => p.storey > 0 && ['floor', 'roof', 'wall'].includes(p.kind) && !/^(x|site)\./.test(names[i])).length;
  console.log(`  without its partitions as well ${heavy(all)} of the ${upper} floors, roofs and walls above`); if (heavy(all) < upper * 0.85) { bad++; console.log('  FAIL something above needs nothing below'); }
  for (const [name, runs] of Object.entries(sets)) { const ids = runs.flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a + i)), gone = drop(ids); console.log(`  set ${name}: ${ids.length} panels, ${gone.length} others fall without it`); if (gone.length) { bad++; console.log('  FAIL', gone.slice(0, 5).map((i) => names[i])); } }
}
console.log(bad ? `${bad} to fix` : 'all good'); process.exitCode = bad ? 1 : 0;
