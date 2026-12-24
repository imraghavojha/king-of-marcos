import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Structure, rayPanel, toWorld } from '../../../src/shared/city-load.ts';
import type { CompiledBuilding } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { loadCity } from './compile.ts';
import { generate } from './grammar.ts';

// How ordinary buildings stand and fall. Every eleventh building in the city, which reaches every family.
const { buildings, site } = await loadCity();
const sample: { b: CompiledBuilding; family: string; loose: number; house: number }[] = [];
for (let i = 0; i < buildings.length; i += 11) {
  if (buildings[i].underground || site(i).place.area > 5000) continue;
  const g = generate(buildings[i], i, site(i));
  sample.push({ b: g.building, family: g.look.family, loose: g.floating, house: g.house });
}
const label = (s: (typeof sample)[number]) => `${s.family} ${buildings[s.b.id].id}`;
const holds = (kind: string) => ['wall', 'column', 'partition'].includes(kind);

test('nothing floats: every piece reaches the ground', () => {
  const dropped = sample.reduce((n, s) => n + s.loose, 0), all = sample.reduce((n, s) => n + s.b.panels.length, 0);
  console.log(`${sample.length} buildings, ${all} panels, ${dropped} loose pieces left out`);
  assert.ok(dropped < all * 0.002);
  for (const s of sample) {
    const reach = new Uint8Array(s.b.panels.length), queue = s.b.panels.flatMap((p, i) => (p.supports.length ? [] : [i])), above: number[][] = s.b.panels.map(() => []);
    s.b.panels.forEach((p, i) => { for (const q of p.supports) above[q].push(i); });
    for (const i of queue) reach[i] = 1;
    for (let k = 0; k < queue.length; k++) for (const i of above[queue[k]]) if (!reach[i]) { reach[i] = 1; queue.push(i); }
    assert.ok(reach.every(Boolean), `${label(s)} has a piece with no path to the ground`);
    // On a steep site the slab can be well above the lowest ground, so compare with the slab, at the piece's lowest corner.
    const slab = Math.max(s.b.min[1] + 1, ...s.b.panels.filter((p) => p.kind === 'floor' && p.storey === 0).map((p) => p.center[1] + p.half[1]));
    // Fences and yard things follow the hill, not the slab. lots.test.ts holds them against the real ground.
    for (const p of s.b.panels.slice(0, s.house)) if (!p.supports.length && p.kind !== 'rail') assert.ok(p.center[1] - p.half[1] * Math.cos(p.pitch) - Math.abs(p.half[2] * Math.sin(p.pitch)) < slab + 0.3, `${label(s)}: a ${p.kind} stands on air`);
  }
});

test('losing one ground wall never brings the house down', () => {
  const worst: [number, string][] = [];
  for (const s of sample) {
    const walls = s.b.panels.flatMap((p, i) => (p.kind === 'wall' && p.storey === 0 && !p.outline ? [i] : [])), solid = s.b.panels.filter((p) => !['window', 'door', 'rail'].includes(p.kind)).length;
    if (walls.length < 6) continue;
    for (const w of walls.filter((_, k) => k % Math.ceil(walls.length / 8) === 0)) {
      const fell = new Structure(s.b).remove([w]).filter((i) => !['window', 'door', 'rail'].includes(s.b.panels[i].kind)).length;
      worst.push([fell / solid, `${label(s)} ${fell} of ${solid}`]);
    }
  }
  worst.sort((a, b) => b[0] - a[0]);
  console.log(`one wall gone: worst ${worst.slice(0, 3).map((w) => w[1]).join('; ')}`);
  const easy = worst.filter(([share]) => share > 0.3);
  assert.ok(easy.length <= worst.length * 0.005, `${easy.length} of ${worst.length}: ${easy.slice(0, 6).map((w) => w[1]).join('; ')}`);
});

test('losing the ground storey always brings everything down', () => {
  for (const s of sample) {
    const state = new Structure(s.b), ground = s.b.panels.flatMap((p, i) => (p.storey === 0 && holds(p.kind) ? [i] : []));
    state.remove(ground);
    const left = s.b.panels.filter((p, i) => state.standing[i] && !(p.storey === 0 && ['floor', 'stair', 'rail'].includes(p.kind)));
    assert.equal(left.length, 0, `${label(s)}: ${left.length} pieces still hang, first a ${left[0]?.kind} on storey ${left[0]?.storey}`);
  }
});

test('losing half the ground walls is dangerous, and losing most of them is worse', () => {
  const run = (share: number) => {
    let some = 0, whole = 0, lost = 0, tried = 0;
    for (const s of sample) {
      const walls = s.b.panels.flatMap((p, i) => (p.kind === 'wall' && p.storey === 0 && !p.outline ? [i] : []));
      if (walls.length < 8) continue;
      tried++;
      // One whole side and what is next to it, as a truck and a few grenades would leave it.
      const c = s.b.panels[walls[0]].center, far = (i: number) => Math.hypot(s.b.panels[i].center[0] - c[0], s.b.panels[i].center[2] - c[2]), near = walls.slice().sort((x, y) => far(x) - far(y)).slice(0, Math.round(walls.length * share));
      // Only what something else holds up can fall. Slabs and ground walls rest on the earth.
      const solid = (i: number) => !['window', 'door', 'rail'].includes(s.b.panels[i].kind) && s.b.panels[i].supports.length > 0, rest = s.b.panels.filter((_, i) => solid(i)).length, fell = new Structure(s.b).remove(near).filter(solid).length;
      if (fell > 2) some++;
      if (fell > rest * 0.8) whole++;
      lost += fell / rest;
    }
    console.log(`${share * 100}% of the ground walls gone: ${Math.round((some / tried) * 100)}% of buildings lose more, ${Math.round((lost / tried) * 100)}% of what they carry falls on average, ${Math.round((whole / tried) * 100)}% come down whole`);
    return { some: some / tried, whole: whole / tried, lost: lost / tried };
  };
  const half = run(0.5), most = run(0.8);
  assert.ok(half.some > 0.5 && half.whole < 0.35);
  assert.ok(most.lost > 0.7, 'a building with a fifth of its ground walls left should mostly come down');
});

test('intact walls have no holes', () => {
  let rays = 0, holes = 0;
  const seen: string[] = [];
  for (const s of sample) {
    if (['canopy', 'deck', 'crane', 'site'].includes(s.family)) continue;
    const { panels } = s.b;
    panels.forEach((p, i) => {
      if (p.kind !== 'wall' || p.outline || i % 5) return;
      // Straight at the wall from outside, near its edges, where a gap to the next panel would show.
      for (const [x, y] of [[0.999, 0.3], [-0.999, -0.4], [0.2, 0.998]]) {
        const from = toWorld(p, x * p.half[0], y * p.half[1], -p.half[2] - 0.5), to = toWorld(p, x * p.half[0], y * p.half[1], -p.half[2] + 0.5), d: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
        rays++;
        if (!panels.some((q) => Math.abs(q.center[0] - from[0]) + Math.abs(q.center[2] - from[2]) < 12 && rayPanel(q, from, d, 1.2) >= 0)) { holes++; if (seen.length < 4) seen.push(label(s)); }
      }
    });
  }
  console.log(`${rays} rays at walls, ${holes} went through`);
  assert.ok(holes <= rays * 0.0005, seen.join(', '));
});
