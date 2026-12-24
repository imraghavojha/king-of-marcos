import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toWorld } from '../../../src/shared/city-load.ts';
import { PARTS } from '../../../src/client/world/buildings/look.ts';
import { MeshSink, Frame } from '../../../src/client/world/buildings/mesh.ts';
import { YARD, YARD_IDS } from '../../../src/client/world/buildings/yard-list.ts';
import { drawYard } from '../../../src/client/world/buildings/yard.ts';
import { loadCity } from './compile.ts';
import { generate, over } from './grammar.ts';
import { makePanel } from './builds.ts';
import { likeness, styleFor } from './style.ts';

const { buildings, middles, site } = await loadCity();
const sample = buildings.flatMap((b, i) => (i % 9 || b.underground || site(i).place.area > 3000 ? [] : [{ i, g: generate(b, i, site(i)) }]));

test('lots stay off the road, out of other buildings and on the ground', () => {
  let fences = 0, things = 0, road = 0, inside = 0, floating = 0;
  const lots = new Set<number>();
  for (const { i, g } of sample) {
    const s = site(i);
    for (const part of g.look.parts) {
      const kind = PARTS[part[0]];
      if (kind !== 'fence' && kind !== 'yard') continue;
      const p = g.building.panels[part[1]], [x, y, z] = p.center;
      lots.add(i);
      if (kind === 'fence') fences++; else things++;
      if (s.roadGap(x, z) < 0.3) road++;
      const owner = s.owner(x, z);
      if (owner >= 0 && owner !== i) { inside++; console.log(kind, buildings[i].id, buildings[owner].id, p.half); }
      // Things on a porch stand on its floor, everything else on the ground.
      const gap = y - p.half[1] - s.ground(x, z);
      if (gap > 1.4 || gap < -1.2 || (kind === 'yard' && gap > 0.45 && !over(g.building.panels.slice(0, g.house))(x, z))) floating++;
    }
  }
  console.log(`${sample.length} buildings, ${lots.size} with a lot, ${fences} fence pieces, ${things} things`);
  assert.deepEqual({ road, inside }, { road: 0, inside: 0 });
  // Drives, kerbs, plates and whatever else the lot adds, held against the same three rules.
  let loose = 0, high = 0, onRoad = 0;
  for (const { i, g } of sample) for (const p of g.building.panels.slice(g.house)) {
    if (p.kind !== 'column') continue;
    const s = site(i), [x, y, z] = p.center, gap = y - Math.abs(p.half[1] * Math.cos(p.pitch)) - Math.abs(p.half[2] * Math.sin(p.pitch)) - s.ground(x, z), owner = s.owner(x, z);
    loose++;
    if (s.roadGap(x, z) < 0.1 || (owner >= 0 && owner !== i)) onRoad++;
    if (gap > 2.6 || gap < -1.6) high++;
  }
  console.log(`${loose} slabs, kerbs, posts and plates: ${onRoad} on a road or in another building, ${high} off the ground`);
  assert.ok(loose > 300 && onRoad <= loose * 0.004 && high <= loose * 0.01);
  assert.ok(floating <= (fences + things) * 0.004, `${floating} float or are buried`);
  assert.ok(lots.size > sample.length * 0.5 && fences > 1000 && things > 500);
});

test('everything drawn in a yard stays inside the box that stops bullets', () => {
  YARD_IDS.forEach((name, id) => {
    const [w, h, d] = YARD[name], panel = makePanel({ kind: 'rail', build: 'woodPost', center: [0, h / 2, 0], half: [w / 2, h / 2, d / 2] });
    for (const seed of [1, 7, 42]) {
      const solid = new MeshSink(), glass = new MeshSink();
      drawYard(solid, glass, Frame.of(panel), panel, id, seed, { layer: 0, tint: [1, 1, 1] }, false);
      const { position } = solid.finish(), most = [0, 0, 0];
      assert.ok(position.length > 0, `${name} draws nothing`);
      for (let v = 0; v < position.length; v += 3) { most[0] = Math.max(most[0], Math.abs(position[v]) - w / 2); most[1] = Math.max(most[1], position[v + 1] - h, -position[v + 1]); most[2] = Math.max(most[2], Math.abs(position[v + 2]) - d / 2); }
      assert.ok(Math.max(...most) < 0.16, `${name} reaches ${most.map((m) => m.toFixed(2))} m outside its box`);
    }
  });
});

test('neighbours never share window grid, colour and roof at once', () => {
  let pairs = 0, twins = 0, near = 0;
  const looks = buildings.map((b, i) => (b.underground ? null : likeness(styleFor(b, site(i).place, site(i).profile, site(i).salt, site(i).estate).style)));
  for (let i = 0; i < buildings.length; i += 3) for (let j = 0; j < buildings.length; j++) {
    if (j <= i || !looks[i] || !looks[j] || Math.hypot(middles[i][0] - middles[j][0], middles[i][1] - middles[j][1]) > 32) continue;
    // Houses of one estate came from one drawing. They are meant to match, and variety.ts counts them apart.
    const estate = site(i).estate;
    if (estate && estate.kind !== 'park' && estate === site(j).estate) continue;
    const same = looks[i]!.filter((v, k) => v === looks[j]![k]).length;
    pairs++;
    if (same === 3) twins++; else if (same === 2) near++;
  }
  console.log(`${pairs} neighbouring pairs: ${twins} alike in all three, ${near} in two`);
  assert.ok(twins <= pairs * 0.002, `${twins} pairs look the same`);
});

test('streets have different faces', () => {
  const on = (name: RegExp) => { const n: Record<string, number> = {}; let all = 0; buildings.forEach((b, i) => { const s = site(i); if (b.underground || !name.test(s.place.street) || !['house', 'apartment'].includes(b.use)) return; const layer = styleFor(b, s.place, s.profile, s.salt, s.estate).style.skins.wall[0]; n[layer] = (n[layer] ?? 0) + 1; all++; }); return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v / all])); };
  const streets = [/^West Hopkins/, /Holland/, /North LBJ/, /Hutchison/, /San Antonio/, /^Belvin/].map((s) => ({ s: String(s), mix: on(s) }));
  for (let i = 0; i < streets.length; i++) for (let j = i + 1; j < streets.length; j++) {
    const keys = new Set([...Object.keys(streets[i].mix), ...Object.keys(streets[j].mix)]), far = [...keys].reduce((n, k) => n + Math.abs((streets[i].mix[k] ?? 0) - (streets[j].mix[k] ?? 0)), 0) / 2;
    assert.ok(far > 0.12 || [streets[i].s, streets[j].s].every((x) => /Belvin|San Antonio|Hopkins/.test(x)), `${streets[i].s} and ${streets[j].s} are built of the same things (${far.toFixed(2)})`);
  }
  void toWorld;
});
