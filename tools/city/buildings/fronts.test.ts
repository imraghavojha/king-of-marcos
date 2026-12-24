import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OPENINGS, PARTS, skinOf } from '../../../src/client/world/buildings/look.ts';
import { loadCity } from './compile.ts';
import { generate, type Generated } from './grammar.ts';

// What is seen from the pavement: bases on a slope, shop windows, the lamps of a bar. The whole town passes once, and
// only what the tests ask for is kept, because all of it at once does not fit well in memory.
const { buildings, site } = await loadCity();
const HOMES = new Set(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex']), SHOPS = new Set(['strip', 'downtown', 'fuel', 'fastFood', 'bigBox']);
const kindOf = (p: readonly number[]) => PARTS[p[0]], base = skinOf('base');
const homes = { tall: 0, flights: 0, blank: new Set<string>(), short: [] as string[] }, shops = { windows: 0, empty: [] as string[], strings: 0, away: new Set<string>() };

function home(id: string, i: number, g: Generated) {
  const { panels } = g.building, { ground } = site(i), dressed = new Set(g.look.parts.filter((p) => ['pilaster', 'louvre'].includes(kindOf(p))).map((p) => p[1]));
  let foot = Infinity, treads = 0;
  for (let n = 0; n < g.house; n++) {
    const p = panels[n];
    if (p.kind !== 'floor' || p.storey || p.outline) continue;
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), drop = (out: number) => p.center[1] + p.half[1] - ground(p.center[0] - s * (p.half[2] + out), p.center[2] - c * (p.half[2] + out));
    if (g.meta[n * 4] === base && p.half[2] > 0.45 && p.half[0] > 0.7 && drop(0.15) > 1.1) { homes.tall++; if (!dressed.has(n)) homes.blank.add(id); }
    if (Math.abs(p.half[2] - 0.17) < 1e-6) { treads++; foot = Math.min(foot, drop(0.1)); }
  }
  if (treads > 3) { homes.flights++; if (foot > 0.42) homes.short.push(`${id} ${foot.toFixed(2)}`); }
}
function shop(id: string, i: number, g: Generated) {
  const count = new Map<number, number>(), road = site(i).road;
  for (const p of g.look.parts) {
    count.set(p[1], (count.get(p[1]) ?? 0) + 1);
    if (kindOf(p) !== 'strings' || p[1] < g.house) continue;
    const q = g.building.panels[p[1]], x = road[0] - q.center[0], z = road[1] - q.center[2];
    shops.strings++;
    if ((-Math.sin(q.yaw) * x - Math.cos(q.yaw) * z) / Math.hypot(x, z) < -0.3) shops.away.add(id);
  }
  g.building.panels.forEach((p, n) => { if (p.kind === 'window' && p.storey === 0 && OPENINGS[g.meta[n * 4 + 2]] === 'storefront') { shops.windows++; if ((count.get(n) ?? 0) < 2) shops.empty.push(id); } });
}
buildings.forEach((b, i) => {
  // A house on level ground has neither a tall base nor a long flight.
  if (b.underground || (['house', 'apartment', 'shed', 'garage', 'mobile_home'].includes(b.use) && b.groundMax - b.groundMin < 0.7)) return;
  const g = generate(b, i, site(i));
  if (HOMES.has(g.look.family)) home(b.id, i, g); else if (SHOPS.has(g.look.family)) shop(b.id, i, g);
});

test('no porch stands on a tall blank base', () => {
  assert.ok(homes.tall > 200, `only ${homes.tall} tall bases looked at`);
  assert.deepEqual([...homes.blank], []);
});
test('long flights of steps reach the ground', () => {
  assert.ok(homes.flights > 120, `only ${homes.flights} long flights looked at`);
  assert.ok(homes.short.length <= homes.flights * 0.05, `${homes.short.length} of ${homes.flights} end in the air: ${homes.short.slice(0, 8).join(', ')}`);
});
test('every shop has something in every window', () => {
  assert.ok(shops.windows > 1200, `only ${shops.windows} shop windows looked at`);
  assert.deepEqual(shops.empty, []);
});
test('the lamps of a bar look at the street', () => {
  assert.ok(shops.strings > 200, `only ${shops.strings} strings of lamps looked at`);
  assert.deepEqual([...shops.away], []);
});
