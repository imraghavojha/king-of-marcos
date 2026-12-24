// How alike neighbours are, street by street, and what stands along the streets the missions use. Reads compiled tiles,
// so two builds can be measured with the same ruler.
//   node --experimental-strip-types tools/city/buildings/variety.ts [--city <folder with index.json and tiles/>] [--streets 6] [--json out.json]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadCityTile } from '../../../src/shared/city-load.ts';
import type { CityIndex, CompiledBuilding } from '../../../src/shared/city.ts';
import { FENCES, YARD_IDS } from '../../../src/client/world/buildings/yard-list.ts';
import { OPENINGS, PARTS, PanelFlag, readLooks, skinOf, type BuildingLook } from '../../../src/client/world/buildings/look.ts';
import { loadCity } from './compile.ts';
import { tone } from './style.ts';

/** West, east, north, south, in the order the missions matter. */
export const AREAS: Record<string, readonly [number, number, number, number]> = {
  '1 river road to the interstate': [600, 3600, -500, 700], '2 up the hill': [-1300, 300, -600, -200], '3 west of the Square': [-900, -200, 500, 900],
  '4 south of the Square': [-500, 300, 700, 1500], '5 beside the science buildings': [-900, -300, -100, 600],
};
export const HOMES = new Set(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex', 'trailer', 'garden']);
/** Two houses whose middles are closer than this can be seen side by side. */
export const BESIDE = 32;
export const TRAITS = ['wall', 'roof', 'window', 'porch', 'yard'] as const;
export interface Face { family: string; wall: string; roof: string; window: string; porch: string; fence: string; things: string[]; strings: boolean; war: string[]; december: string[] }
const DECEMBER = new Set(['wreath', 'tree at the kerb']);

/** What a passer-by would say about a house, coarse enough that small shifts of colour do not count. */
export function faceOf(b: CompiledBuilding, look: BuildingLook, meta: Uint8Array): Face {
  const parts = new Map<number, number[][]>(), things: string[] = [], fences = new Map<string, number>(), war: string[] = [], december: string[] = [];
  let strings = false;
  for (const p of look.parts) {
    const kind = PARTS[p[0]], list = parts.get(p[1]);
    if (list) list.push(p); else parts.set(p[1], [p]);
    if (kind === 'yard') things.push(YARD_IDS[p[5]]);
    else if (kind === 'fence') fences.set(FENCES[p[5]], (fences.get(FENCES[p[5]]) ?? 0) + 1);
    else if (kind === 'strings') strings = true;
  }
  for (const mark of (look as { marks?: string[] }).marks ?? []) (DECEMBER.has(mark) ? december : war).push(mark);
  const windows = new Map<string, number>(), posts = new Map<string, number>();
  let floor = 0, deep = 0, wide = 0;
  b.panels.forEach((p, i) => {
    const outer = meta[i * 4], style = OPENINGS[meta[i * 4 + 2]], flags = meta[i * 4 + 3];
    if (p.kind === 'window' && flags & PanelFlag.front) { const k = `${style}/${Math.round(p.half[0] * 5)}`; windows.set(k, (windows.get(k) ?? 0) + 1); }
    if (p.kind === 'floor' && p.storey === 0 && outer === skinOf('base') && p.half[1] > 0.1) { floor++; deep = Math.max(deep, p.half[2] * 2); wide += p.half[0] * 2; }
    if (p.kind === 'column' && p.storey === 0 && !(flags & PanelFlag.indoors) && p.half[1] > 0.8) { const k = `${p.build}${Math.round(p.half[0] * 40)}`; posts.set(k, (posts.get(k) ?? 0) + 1); }
  });
  const most = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? 'none';
  return {
    family: look.family, wall: tone(look.skins[0]), roof: tone(look.skins[skinOf('roof')]), window: most(windows), fence: most(fences), things: [...new Set(things)].sort(), strings, war, december,
    porch: floor || posts.size ? `${Math.round(deep * 2)}/${Math.round(wide / 2)}/${most(posts)}` : 'none',
  };
}

/** Which of the five things two faces have in common. Two empty yards are the same yard. */
export function shared(a: Face, b: Face): boolean[] {
  const both = a.things.filter((t) => b.things.includes(t)).length, any = new Set([...a.things, ...b.things]).size;
  return [a.wall === b.wall, a.roof === b.roof, a.window === b.window, a.porch === b.porch, a.fence === b.fence && (any ? both / any >= 0.5 : true)];
}

export function readCity(folder: string) {
  const index = JSON.parse(readFileSync(`${folder}index.json`, 'utf8')) as CityIndex, faces: (Face | null)[] = index.buildings.map(() => null);
  for (const file of readdirSync(`${folder}tiles`)) {
    const data = readFileSync(`${folder}tiles/${file}`), tile = loadCityTile(data.buffer.slice(data.byteOffset, data.byteOffset + data.length)), { looks, panels } = readLooks(tile.extra);
    let at = 0;
    tile.buildings.forEach((b, i) => { const n = b.panels.length * 4; if (!looks[i].hero) faces[b.id] = faceOf(b, looks[i], panels.subarray(at, at + n)); at += n; });
  }
  return { index, faces };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const flag = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
  const folder = flag('--city') ?? fileURLToPath(new URL('../../../assets/built/city/buildings/', import.meta.url)), most = Number(flag('--streets') ?? 7);
  const { faces } = readCity(folder.endsWith('/') ? folder : `${folder}/`), { buildings, middles, site } = await loadCity(), sites = buildings.map((_, i) => site(i));
  const percent = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}` : '-').padStart(4), out: Record<string, unknown> = {};
  const measure = (ids: number[]) => {
    const same = TRAITS.map(() => 0), alike = [0, 0, 0, 0, 0, 0], sisters = { pairs: 0, alike: 0 };
    let pairs = 0;
    ids.forEach((i, k) => { for (const j of ids.slice(k + 1)) {
      if (Math.hypot(middles[i][0] - middles[j][0], middles[i][1] - middles[j][1]) > BESIDE) continue;
      const s = shared(faces[i]!, faces[j]!), n = s.filter(Boolean).length, estate = sites[i].estate;
      // One builder put these up together: they are meant to match, so they are counted apart.
      if (estate && estate === sites[j].estate) { sisters.pairs++; if (s[0] && s[1]) sisters.alike++; continue; }
      pairs++; alike[n]++; s.forEach((v, t) => { if (v) same[t]++; });
    } });
    return { pairs, same, alike, sisters };
  };
  const count = (list: string[]) => { const n = new Map<string, number>(); for (const x of list) n.set(x, (n.get(x) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); };
  const row = (name: string, ids: number[]) => {
    const m = measure(ids);
    out[name] = { houses: ids.length, ...m };
    console.log(`${name.padEnd(34).slice(0, 34)}${String(ids.length).padStart(5)}${String(m.pairs).padStart(6)} |${m.same.map((n) => percent(n, m.pairs)).join('  ')} | ${percent(m.alike[3] + m.alike[4] + m.alike[5], m.pairs)} | ${String(m.sisters.pairs).padStart(5)}${percent(m.sisters.alike, m.sisters.pairs)}`);
  };
  for (const [area, [w, e, n, s]] of Object.entries(AREAS)) {
    const here = buildings.flatMap((_, i) => { const [x, z] = middles[i]; return faces[i] && x > w && x < e && z > n && z < s ? [i] : []; }), homes = here.filter((i) => HOMES.has(faces[i]!.family));
    const streets = new Map<string, number[]>();
    for (const i of here) { const name = sites[i].place.street || '(no name)', list = streets.get(name); if (list) list.push(i); else streets.set(name, [i]); }
    console.log(`\n${area}\n${'homes, % of neighbours that share'.padEnd(34)}    n pairs | wall  roof  wind  porch yard | 3 of 5 | sisters: pairs, % alike`);
    row('all homes', homes);
    const big = [...streets].map(([name, ids]) => [name, ids, ids.filter((i) => HOMES.has(faces[i]!.family))] as const).sort((a, b) => b[1].length - a[1].length).slice(0, most);
    for (const [name, , ids] of big) if (ids.length > 2) row(`  ${name}`, ids);
    for (const [name, ids] of big) {
      const f = ids.map((i) => faces[i]!), top = (list: string[], k: number) => count(list).slice(0, k).map(([a, b]) => `${a} ${b}`).join(', ');
      console.log(`  ${name}: ${top(f.map((x) => x.family), 6)}\n      fences ${top(f.filter((x) => x.fence !== 'none').map((x) => x.fence), 4) || 'none'}; lamps ${f.filter((x) => x.strings).length}; outside ${top(f.flatMap((x) => x.things), 9)}${f.some((x) => x.war.length) ? `\n      war ${top(f.flatMap((x) => x.war), 9)}` : ''}${f.some((x) => x.december.length) ? `\n      December ${top(f.flatMap((x) => x.december), 3)}` : ''}`);
    }
  }
  const marked = faces.filter((f) => f?.war.length).length;
  const gutters = faces.filter((f) => f && HOMES.has(f.family) && f.family !== 'garden' && f.family !== 'trailer');
  console.log(`\nWhole town: ${faces.filter(Boolean).length} buildings; lamps on ${gutters.filter((f) => f!.strings).length} of ${gutters.length} houses; ${count(faces.flatMap((f) => f?.december ?? [])).map(([a, b]) => `${a} ${b}`).join(', ') || 'no wreaths'}; collapsed snowmen ${faces.filter((f) => f?.things.includes('inflatable')).length}\n${marked} touched by the war: ${count(faces.flatMap((f) => f?.war ?? [])).map(([a, b]) => `${a} ${b}`).join(', ')}`);
  const file = flag('--json');
  if (file) writeFileSync(file, JSON.stringify(out, null, 1));
}
