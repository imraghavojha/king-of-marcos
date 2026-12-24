// The proof for Mathematics, Derrick and Comal: whatever stood there on 24 December 2026, before the rooms were furnished, still stands
// there, under the same name and the same number. Missions 12 and 16 are played in and around these buildings.
//   node --test --experimental-strip-types --no-warnings 'tools/city/heroes/quad-{math,derrick,comal}/places.test.ts'
// frozen.json was recorded from the models of commit ed2a0a7 (RECORD=1). Do not record it again to make a failure go away.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { INDEX_PATH, cutGround } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { World } from '../../../../src/sim/world.ts';
import { buildHero } from '../../buildings/hero.ts';

type Node = { name: string; translation: number[]; rotation: number[]; extras?: Record<string, unknown> };
interface Frozen { panels: Record<string, string>; built: string[]; places: string[]; circuits: string[]; hero: Record<string, unknown>; stands: Record<string, [number, number]> }

export async function frozen(slug: string, least: number, spots: Record<string, number[]> = {}) {
  const here = fileURLToPath(new URL(`../${slug}/`, import.meta.url)), root = new URL('../../../../', import.meta.url);
  const age = (f: string) => statSync(here + f).mtimeMs, read = (f: string) => readFileSync(here + f, 'utf8');
  if (!existsSync(here + 'model.glb') || readdirSync(here).some((f) => f.endsWith('.py') && age(f) > age('model.glb'))) execFileSync('python3', [here + 'model.py'], { stdio: 'inherit' });
  const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 1000) / 1000 + 0 : Array.isArray(v) ? v.map(round) : v);
  const hash = (v: unknown) => createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 8);
  const glb = readFileSync(here + 'model.glb'), doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: Node[]; scenes: { nodes: number[] }[] };
  const nodes = doc.scenes[0].nodes.map((i) => doc.nodes[i]).filter((n) => n.extras?.panel);
  const made = await buildHero(slug, 0), hero = JSON.parse(read('hero.json')) as Record<string, unknown>;
  const bytes = (p: string) => { const b = readFileSync(new URL('assets/built/' + p, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
  const ground = loadHeight(bytes(GROUND_PATH));
  cutGround(ground, JSON.parse(readFileSync(new URL('assets/built/' + INDEX_PATH, root), 'utf8')).cuts ?? []);
  cutGround(ground, made.cuts);
  const world = new World([made.building], ground);
  const places = read('PLACES.md').split('\n').filter((l) => /^\| .*-?\d/.test(l));
  for (const row of places) { const c = row.split('|').map((s) => s.trim()); if (!spots['place/' + c[1]]) spots['place/' + c[1]] = c.slice(2, 5).map(Number); }
  const now: Frozen = {
    panels: Object.fromEntries(nodes.map((n, i) => [n.name, i + ':' + hash([round(n.translation), round(n.rotation), ...['panel', 'build', 'storey', 'size', 'opening', 'outline', 'supports', 'health', 'mass', 'need', 'set', 'surface'].map((k) => round(n.extras![k] ?? null))])])),
    // What the game makes of them, in the order in which it numbers them. Supports are left out: furniture may help to carry.
    built: made.building.panels.map((p) => hash([p.kind, p.surface, p.build, p.storey, round(p.center), round(p.half), round(p.yaw), round(p.pitch), round(p.health), round(p.mass), round(p.opening), round(p.outline)])),
    places, circuits: existsSync(here + 'lights.json') ? [...new Set((JSON.parse(read('lights.json')) as { lights: { circuit: string }[] }).lights.map((l) => l.circuit))].sort() : [],
    hero: Object.fromEntries(['slug', 'name', 'replaces', 'origin', 'yaw', 'footprints', 'groundMin', 'eave', 'ridge', 'storeys', 'cuts', 'probes', 'open'].map((k) => [k, hero[k] ?? null])),
    stands: Object.fromEntries(Object.entries(spots).map(([name, [x, y, z]]) => { const floor = world.groundHeight(x, z, y + 0.6); return [name, [Math.round(floor * 100) / 100, world.blocked(x, floor, z, 0.33, 1.74) ? 0 : 1]]; })),
  };
  if (process.env.RECORD === '1') writeFileSync(here + 'frozen.json', JSON.stringify(now, null, 0).replaceAll(/","(?=[A-Za-z|])/g, '",\n"') + '\n');
  const was = JSON.parse(read('frozen.json')) as Frozen;

  test(`${slug}: every panel has its name, number, place, size, opening and strength`, () => {
    assert.ok(Object.keys(was.panels).length === least && was.built.length === least, `the record holds ${Object.keys(was.panels).length} panels, not ${least}`);
    assert.deepEqual(Object.keys(was.panels).filter((n) => now.panels[n] !== was.panels[n]), [], 'moved, renumbered, resized or missing');
    assert.deepEqual(was.built.map((h, i) => (now.built[i] === h ? -1 : i)).filter((i) => i >= 0), [], 'the game sees these differently');
  });
  test(`${slug}: places, circuits, sets and survey are the same`, () => {
    assert.deepEqual(was.places.filter((p) => !now.places.includes(p)), []);
    assert.deepEqual(was.circuits.filter((c) => !now.circuits.includes(c)), []);
    // New cuts may follow the old ones (the hole in Pickard Street); the old ones stay, first and unchanged.
    const old = (was.hero.cuts ?? []) as unknown[];
    assert.deepEqual({ ...now.hero, cuts: ((now.hero.cuts ?? []) as unknown[]).slice(0, old.length) }, { ...was.hero, cuts: old });
    const names = new Set(nodes.slice(0, least).map((n) => n.extras!.set ?? null));
    assert.deepEqual([...names], [null], 'an old panel went into a set');
  });
  test(`${slug}: whoever stood somewhere still stands there, and nothing stands in him`, () => {
    for (const [name, [floor, free]] of Object.entries(was.stands)) {
      assert.ok(Math.abs(now.stands[name][0] - floor) < 0.06, `${name}: floor ${now.stands[name][0]}, was ${floor}`);
      if (free) assert.ok(now.stands[name][1], `${name} is blocked`);
    }
  });
  return { nodes, made, now, was, world, ground };
}
