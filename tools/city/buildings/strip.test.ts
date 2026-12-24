import assert from 'node:assert/strict';
import test from 'node:test';
import { PARTS } from '../../../src/client/world/buildings/look.ts';
import { loadCity } from './compile.ts';
import { CLOSED } from './forecourt.ts';
import { generate } from './grammar.ts';

// The commercial strip along the interstate and Aquarena Springs Drive, and every petrol station in town.
const { buildings, site } = await loadCity();
const shops = buildings.flatMap((b, i) => {
  const [x, z] = b.footprint[0][0], strip = x > 1600 && x < 3100 && z > -1000 && z < 0;
  if (b.underground || !site(i).hasLot(i) || !(b.use === 'fuel' || (strip && ['retail', 'restaurant', 'fast_food', 'motel', 'hotel', 'commercial', 'bar', 'cafe'].includes(b.use)))) return [];
  const s = site(i), g = generate(b, i, s), parts = g.look.parts as unknown as number[][];
  return [{ b, s, g, strip, own: g.building.panels.slice(g.house), words: parts.filter((p) => p[1] >= g.house && p[9] >= 0).map((p) => g.look.texts[p[9]]), kinds: parts.filter((p) => p[1] >= g.house).map((p) => PARTS[p[0]]) }];
});
const near = (a: number, b: number) => Math.abs(a - b) < 1e-3;
const isStop = (p: { half: readonly number[] }) => near(p.half[0], 0.88) && near(p.half[2], 0.075);

test('shops along the strip have marked stalls', () => {
  const strips = shops.filter((s) => s.strip && s.g.look.family === 'strip'), marked = strips.filter((s) => s.own.some(isStop) || s.s.cars.some((c) => s.s.painted(c.x, c.z)));
  assert.ok(strips.length > 15, `only ${strips.length} shops looked at`);
  assert.ok(marked.length >= strips.length * 0.8, `${marked.length} of ${strips.length}`);
});

test('nothing of the forecourt stands in a parked car or on a road', () => {
  let seen = 0;
  const bad: string[] = [];
  for (const { b, s, own } of shops) for (const p of own) {
    if (p.kind !== 'column') continue;
    seen++;
    const [x, , z] = p.center;
    if (s.roadGap(x, z) < 0) bad.push(`${b.id} on the road`);
    for (const c of s.cars) { const dx = x - c.x, dz = z - c.z, si = Math.sin(c.yaw), co = Math.cos(c.yaw); if (Math.abs(dx * co - dz * si) < 0.85 && Math.abs(dx * si + dz * co) < 2.1) bad.push(`${b.id} in a car`); }
  }
  assert.ok(seen > 400, `only ${seen} pieces looked at`);
  assert.deepEqual(bad, []);
});

test('two forecourts never use the same ground', () => {
  const all = shops.flatMap(({ b, own }) => own.filter((p) => p.kind === 'column').map((p) => ({ id: b.id, p }))), bad = new Set<string>();
  for (const { id, p } of all) for (const o of all) {
    if (o.id === id || Math.hypot(o.p.center[0] - p.center[0], o.p.center[2] - p.center[2]) > 6) continue;
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), so = Math.sin(o.p.yaw), co = Math.cos(o.p.yaw);
    for (const [a, q] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) { const x = p.center[0] + a * p.half[0] * c + q * p.half[2] * s - o.p.center[0], z = p.center[2] - a * p.half[0] * s + q * p.half[2] * c - o.p.center[2]; if (Math.abs(x * co - z * so) < o.p.half[0] && Math.abs(x * so + z * co) < o.p.half[2]) bad.add(`${id} and ${o.id}`); }
  }
  assert.deepEqual([...bad], []);
});

test('chicken and burgers are handed out of a window', () => {
  const served = shops.filter((s) => s.words.includes('ORDER HERE'));
  assert.ok(served.length >= 3, `${served.length} drive-throughs`);
});

test('petrol is sold on islands under the roof, and nobody sells it where the station is closed', () => {
  const stations = shops.filter((s) => s.b.use === 'fuel');
  assert.ok(stations.length > 10);
  for (const { b, g, own, words } of stations) {
    const pumps = own.filter((p) => near(p.half[0], 0.42) && near(p.half[1], 0.88));
    assert.ok(g.house < 200, `${b.id} is a house again`);
    if (CLOSED[b.id] === 'long ago') assert.equal(pumps.length, 0, b.id);
    else assert.ok(pumps.length > 1, `${b.id} has ${pumps.length} pumps`);
    if (CLOSED[b.id] === 'now') assert.ok(words.includes('NO GAS'));
    else assert.ok(!words.includes('NO GAS'));
  }
  for (const id of Object.keys(CLOSED)) assert.ok(stations.some((s) => s.b.id === id), `${id} is not in the town`);
});

test('without the file of parked cars every lot is still laid out', () => {
  for (const [b, i] of buildings.map((b, i) => [b, i] as const).filter(([b]) => ['c247027', 'c30249', 'c32339'].includes(b.id))) assert.ok(generate(b, i, { ...site(i), cars: [] }).building.panels.some(isStop), b.id);
});
