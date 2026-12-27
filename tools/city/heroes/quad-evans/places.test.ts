// The rooms of Evans, Flowers and Centennial were furnished later. Missions 12 and 16 use these buildings, so nothing that stood there
// may have moved: every panel keeps its number, name, place, size, opening and set, every place its coordinates, every circuit its name.
//   node --test --experimental-strip-types --no-warnings tools/city/heroes/quad-evans/places.test.ts
// before.json in each folder was recorded on 24 December 2026 from the models as they were then (RECORD=1). Do not record again to make
// a failure go away. New furniture has to come after the old panels, so that no old number changes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as first from '../../../../content/missions/16-first-day/places.ts';
import { cutGround } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import type { Vec3 } from '../../../../src/shared/types.ts';
import { World } from '../../../../src/sim/world.ts';
import { buildHero } from '../../buildings/hero.ts';

type Node = { name: string; translation: number[]; rotation: number[]; extras?: Record<string, unknown> & { panel?: string; size: number[]; opening?: number[]; set?: string } };
type Before = { panels: string[]; places: string[]; circuits: string[]; sets: Record<string, number>; stands: Record<string, [number, number, number, number, number]> };
const root = new URL('../../../../', import.meta.url), RECORD = process.env.RECORD === '1';
const bytes = (p: string) => { const b = readFileSync(new URL('assets/built/' + p, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 1000) / 1000 + 0 : Array.isArray(v) ? v.map(round) : v);

/** Every point mission 16 names, whatever it is for. */
const named: Record<string, Vec3> = {};
(function walk(v: unknown, path: string) {
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number')) { named[path] = v as Vec3; return; }
  for (const [k, w] of Object.entries(v)) walk(w, `${path}/${k}`);
})(first, '16');

for (const slug of ['quad-evans', 'quad-flowers', 'quad-centennial']) {
  const here = fileURLToPath(new URL(`../${slug}/`, import.meta.url)), age = (f: string) => statSync(here + f).mtimeMs;
  if (!existsSync(here + 'model.glb') || readdirSync(here).some((f) => f.endsWith('.py') && age(f) > age('model.glb'))) execFileSync('python3', [here + 'model.py'], { stdio: 'inherit' });
  const glb = readFileSync(here + 'model.glb'), nodes = (JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: Node[] }).nodes.filter((n) => n.extras?.panel);
  const panels = nodes.map((n) => `${n.name} ${createHash('sha1').update(JSON.stringify([round(n.translation), round(n.rotation), Object.entries(n.extras!).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, round(v)])])).digest('hex').slice(0, 8)}`);
  const places = readFileSync(here + 'PLACES.md', 'utf8').split('\n').map((l) => l.match(/^\| ([^|]+) \| (-?[\d.]+) \| (-?[\d.]+) \| (-?[\d.]+) \|/)).filter((m) => m !== null).map((m) => m.slice(1, 5).join(' | '));
  const circuits = [...new Set((JSON.parse(readFileSync(here + 'lights.json', 'utf8')) as { lights: { circuit: string }[] }).lights.map((l) => l.circuit))].sort();
  const sets: Record<string, number> = {};
  for (const n of nodes) if (n.extras!.set) sets[n.extras!.set] = (sets[n.extras!.set] ?? 0) + 1;

  const built = await buildHero(slug, 0), ground = loadHeight(bytes(GROUND_PATH));
  // The surveyed ground with this building's own cuts. What other buildings and the grounds round the Quad dig away is not measured here.
  cutGround(ground, built.cuts);
  const world = new World([built.building], ground), { origin: [ox, oy, oz], yaw } = JSON.parse(readFileSync(here + 'hero.json', 'utf8')) as { origin: Vec3; yaw: number }, c = Math.cos(yaw), s = Math.sin(yaw);
  /** Where people stand: the places, the points of mission 16 in and round the building, and every doorway with a step on either side. */
  const spots: Record<string, Vec3> = {}, halves: Record<string, Vec3[]> = {};
  for (const line of places) { const [name, x, y, z] = line.split(' | '); spots[name] = [+x, +y, +z]; }
  const { min, max } = built.building;
  for (const [name, p] of Object.entries(named)) if (p[0] > min[0] - 3 && p[0] < max[0] + 3 && p[2] > min[2] - 3 && p[2] < max[2] + 3) spots[name] = p;
  for (const { name, translation: [x, y, z], rotation: r, extras: e } of nodes) {
    const hole = e!.opening; if (!hole || hole[1] > -e!.size[1] / 2 + 0.75 || hole[2] - hole[0] < 0.9) continue;
    const a = 2 * Math.atan2(r[1], r[3]), u = (hole[0] + hole[2]) / 2;
    for (const [side, v] of [['', 0], ['+', 0.8], ['-', -0.8]] as const) { const lx = x + u * Math.cos(a) + v * Math.sin(a), lz = z - u * Math.sin(a) + v * Math.cos(a); spots[`${name}${side}`] = [ox + lx * c + lz * s, oy + y + hole[1] + 0.05, oz - lx * s + lz * c]; 
      // A handrail may stand in the middle of a wide doorway: then there has to be room to pass on both sides of it.
      if (hole[2] - hole[0] >= 2.6) halves[`${name}${side}`] = [-1, 1].map((k): Vec3 => { const q = u + (k * (hole[2] - hole[0])) / 4, hx = x + q * Math.cos(a) + v * Math.sin(a), hz = z - q * Math.sin(a) + v * Math.cos(a); return [ox + hx * c + hz * s, oy + y + hole[1] + 0.05, oz - hx * s + hz * c]; }); }
  }
  const stand = ([x, y, z]: Vec3): [number, number] => { const floor = world.groundHeight(x, z, y + 0.6); return [Math.round(floor * 100) / 100, world.blocked(x, floor, z, 0.33, 1.74) ? 0 : 1]; };
  if (RECORD) {
    const stands = Object.fromEntries(Object.entries(spots).map(([n, q]) => { const p = q.map((v) => Math.round(v * 100) / 100) as Vec3; return [n, [...p, ...stand(p)]]; }));
    writeFileSync(here + 'before.json', JSON.stringify({ panels, places, circuits, sets, stands }).replaceAll('","', '",\n"').replaceAll('],"', '],\n"') + '\n');
  }
  const before = JSON.parse(readFileSync(here + 'before.json', 'utf8')) as Before;

  test(`${slug}: every panel has the number, name, place, size, opening and set it had`, () => {
    assert.ok(before.panels.length > 1300, 'the record is empty');
    assert.deepEqual(before.panels.map((p, i) => [i, p, panels[i]]).filter(([, a, b]) => a !== b).slice(0, 12), []);
    assert.equal(new Set(nodes.map((n) => n.name)).size, nodes.length, 'two panels share a name');
  });
  test(`${slug}: every place, circuit and set is still there`, () => {
    assert.deepEqual(before.places.filter((p) => !places.includes(p)), []);
    assert.deepEqual(before.circuits.filter((n) => !circuits.includes(n)), []);
    for (const [name, n] of Object.entries(before.sets)) assert.equal(sets[name], n, `set ${name}`);
  });
  test(`${slug}: whoever stood free at a place, a point of mission 16 or in a doorway still does`, () => {
    assert.ok(Object.keys(before.stands).length > 5);
    const wrong: string[] = [];
    for (const [name, [x, y, z, floor, free]] of Object.entries(before.stands)) {
      const [f, middle] = stand([x, y, z]), ok = middle || (halves[name]?.every((q) => stand(q)[1]) ? 1 : 0);
      if (Math.abs(f - floor) > 0.02 || (free && !ok)) wrong.push(`${name} at ${x}, ${y}, ${z}: floor ${f}, was ${floor}${free && !ok ? ', now blocked' : ''}`);
    }
    assert.deepEqual(wrong, []);
  });
}
