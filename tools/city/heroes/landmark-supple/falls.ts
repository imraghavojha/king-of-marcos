// What falls when something is shot away? GAME_ROOT=/tmp/stage node --experimental-strip-types tools/city/heroes/landmark-supple/falls.ts [name pattern ...] (SLUG=quad-evans for another building)
// Without a pattern it takes every wall, partition and column of the staged building away by itself and lists the worst, then whole rows of columns.
import { readFileSync } from 'node:fs';
import type { CityIndex } from '../../../../src/shared/city.ts';
import { Structure, heroId, loadCityTile } from '../../../../src/shared/city-load.ts';

const slug = process.env.SLUG ?? 'landmark-supple', root = `${process.env.GAME_ROOT ?? '/tmp/stage'}/assets/built/city/buildings/`, names = JSON.parse(readFileSync(`/tmp/${slug}-panels.json`, 'utf8')) as string[];
const index = JSON.parse(readFileSync(`${root}index.json`, 'utf8')) as CityIndex, id = heroId(index, slug), raw = readFileSync(`${root}tiles/${index.buildings[id].tile}.bin`);
const building = loadCityTile(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)).buildings.find((b) => b.id === id)!;
if (building.panels.length !== names.length) throw new Error(`${building.panels.length} panels staged, ${names.length} names: stage again`);
const drop = (ids: number[]) => new Structure(building).remove(ids).filter((i) => !['window', 'door'].includes(building.panels[i].kind)), show = (l: number[]) => l.slice(0, 7).map((i) => names[i]).join(' '), match = (r: RegExp) => names.flatMap((n, i) => (r.test(n) ? [i] : []));
const asked = process.argv.slice(2);
if (asked.length) for (const a of asked) { const ids = match(new RegExp(a)), f = drop(ids); console.log(`${a}: ${ids.length} away, ${f.length} fall: ${show(f)}`); }
else {
  const all = names.map((n, i) => ({ n, i, f: ['wall', 'partition', 'column', 'floor', 'roof'].includes(building.panels[i].kind) ? drop([i]) : [] })).sort((a, b) => b.f.length - a.f.length);
  for (const { n, f } of all.slice(0, 12)) console.log(`${n} alone: ${f.length} fall: ${show(f)}`);
  for (const k of [0, 1, 2]) for (const [what, r] of [['bar core', `^col${k}\\.b(6|5|10)\\.`], ['bar, car park side', `^col${k}\\.b18\\.`], ['bar, garden side', `^col${k}\\.b-5\\.`], ['wing core', `^col${k}\\.w\\d+\\.-10`], ['wing, path side', `^col${k}\\.w\\d+\\.-21`], ['wing, court side', `^col${k}\\.w\\d+\\.-0`], ['every column', `^col${k}\\.`]] as const) { const ids = match(new RegExp(r)); if (ids.length) { const f = drop(ids); console.log(`level ${k + 1}, ${what}: ${ids.length} away, ${f.length} fall, ${f.filter((i) => building.panels[i].kind === 'floor').length} of them floors`); } }
}
