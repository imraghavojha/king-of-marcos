// Does a building stand and fall as it should? It takes out every wall, column and partition by itself, then the rows named in `falls.json`.
//   node --experimental-strip-types --no-warnings tools/city/heroes/river-kit/fall.ts <slug> [slug ...]
// falls.json is {"what the row is": ["name of a panel, * for any letters", ...]}. A single loss may bring down a tenth of the building at
// most; a row must bring down at least the share after "|" in its name (a fifth when none is given) of what stands above it.
import { existsSync, readFileSync } from 'node:fs';
import { Structure } from '../../../../src/shared/city-load.ts';
import { buildHero } from '../../buildings/hero.ts';

let bad = 0;
for (const slug of process.argv.slice(2)) {
  const folder = new URL(`../${slug}/`, import.meta.url), glb = readFileSync(new URL('model.glb', folder)), g = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  const names: string[] = [], walk = (i: number) => { const n = g.nodes[i]; if (n.name === 'far') return; if (n.extras?.panel) names.push(n.name); for (const k of n.children ?? []) walk(k); };
  for (const i of g.scenes[0].nodes) walk(i);
  const { building, info } = await buildHero(slug, 0), panels = building.panels;
  if (names.length !== panels.length) throw new Error(`${slug}: ${names.length} names for ${panels.length} panels`);
  const loose = new Set(panels.flatMap((p, i) => (['rail', 'parapet', 'window', 'door'].includes(p.kind) ? [i] : []))), heavy = panels.length - loose.size;
  const weigh = (ids: number[]) => ids.filter((i) => !loose.has(i)).length;
  const single = panels.flatMap((p, i) => (['wall', 'column', 'partition', 'floor'].includes(p.kind) ? [{ i, fell: new Structure(building).remove([i]) }] : [])).sort((a, b) => weigh(b.fell) - weigh(a.fell));
  if (!single.length) throw new Error(`${slug}: nothing was taken out`);
  const worst = single[0], over = single.filter((s) => weigh(s.fell) > Math.max(6, heavy * 0.1)); bad += over.length;
  console.log(`${slug}: ${single.length} single losses, ${single.filter((s) => !weigh(s.fell)).length} of them bring nothing down${over.length ? `, ${over.length} TOO MUCH` : ''}. Worst:`);
  for (const s of single.slice(0, 4)) console.log(`  ${names[s.i]}: ${weigh(s.fell)} of ${heavy} (${s.fell.slice(0, 6).map((i) => names[i]).join(', ')})`);
  if (!worst) continue;
  const file = new URL('falls.json', folder);
  if (!existsSync(file)) { console.log('  no falls.json, so no rows were tried'); bad++; continue; }
  for (const [row, wanted] of Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, string[]>)) {
    const match = wanted.map((w) => new RegExp(`^${w.replace(/[.+]/g, '\\$&').replaceAll('*', '.*')}$`)), ids = names.flatMap((n, i) => (match.some((m) => m.test(n)) ? [i] : [])), [what, share] = row.split('|');
    if (!ids.length) { console.log(`  ROW ${what}: no panel has such a name`); bad++; continue; }
    const base = Math.min(...ids.map((i) => panels[i].center[1])), above = panels.flatMap((p, i) => (!loose.has(i) && !ids.includes(i) && p.center[1] > base + 0.6 && ['roof', 'floor'].includes(p.kind) ? [i] : [])), fell = new Structure(building).remove(ids), down = above.filter((i) => fell.includes(i)).length, enough = down >= above.length * Number(share ?? 0.2) - 1e-6 && down > 0;
    console.log(`  ${enough ? 'ok  ' : 'FAIL'} ${what}: ${ids.length} out, ${weigh(fell)} fall, ${down} of the ${above.length} floors and roofs above`); if (!enough) bad++;
  }
  void info;
}
console.log(bad ? `${bad} to fix` : 'all good');
process.exitCode = bad ? 1 : 0;
