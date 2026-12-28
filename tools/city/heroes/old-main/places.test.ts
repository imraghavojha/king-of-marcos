// What mission 16 needs of Old Main: every place, door, panel and floor height it uses stays where it was before the rooms were dressed.
//   node --test --experimental-strip-types --no-warnings tools/city/heroes/old-main/places.test.ts
// structure.json and stands.json were recorded on 24 December 2026 from the model as it was then (RECORD=1). Do not record them again to
// make a failure go away: a failure here is a player who falls through the finale.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, readdirSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { areas, CLASS, corridorStarts, ladders, RIDGE, structures } from '../../../../content/missions/16-first-day/places.ts';
import { INDEX_PATH, cutGround } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import type { Vec3 } from '../../../../src/shared/types.ts';
import { World } from '../../../../src/sim/world.ts';
import { buildHero } from '../../buildings/hero.ts';

const here = fileURLToPath(new URL('./', import.meta.url)), root = new URL('../../../../', import.meta.url), RECORD = process.env.RECORD === '1';
const json = <T>(path: string) => JSON.parse(readFileSync(here + path, 'utf8')) as T;
// The model is made, not kept: make it when a source is newer.
const age = (f: string) => statSync(here + f).mtimeMs;
if (!existsSync(here + 'model.glb') || readdirSync(here).some((f) => f.endsWith('.py') && age(f) > age('model.glb'))) execFileSync('python3', [here + 'model.py'], { stdio: 'inherit' });

const glb = readFileSync(here + 'model.glb'), doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: { name: string; translation: number[]; rotation: number[]; extras?: Record<string, unknown> }[] };
/** Loose furniture may move. Walls, floors, stairs, doors, posts and rails may not. */
const LOOSE = /^(bench|case|adv\.|news|lab|g\d+|ne0|se0|conf|south\.|u2\d\d|dean|sw1|draw|chest|crate|bay\d)/;
/** Floors and roofs that were cut on purpose. Each has a reason in NOTES.md. */
const CUT: string[] = existsSync(here + 'cut.json') ? json('cut.json') : [];
const digest = () => {
  const out: Record<string, string> = {};
  for (const { name, translation, rotation, extras: e } of doc.nodes) {
    if (!e?.panel || e.set || (LOOSE.test(name) && !/^g\d\./.test(name))) continue;
    const r = (n: unknown) => (typeof n === 'number' ? Math.round(n * 200) / 200 + 0 : n), list = (v: unknown) => (Array.isArray(v) ? v.map(r) : null);
    out[name] = createHash('sha1').update(JSON.stringify([e.panel, e.build, e.storey, list(translation), list(rotation), list(e.size), list(e.opening), list(e.outline)])).digest('hex').slice(0, 7);
  }
  return out;
};

const yaw = -3.0085963111451988, C = Math.cos(yaw), S = Math.sin(yaw);
const local = ([x, y, z]: readonly number[]): Vec3 => [(x + 4.04) * C - (z + 10.575) * S, -((x + 4.04) * S + (z + 10.575) * C), y + 0.48];
/** Where the stage puts the wounded, from src/client/stage/missions/16-first-day.ts, which does not export them. */
const WARD: Vec3[] = [[-23, 0.02, -5], [-19.5, 0.02, -8.6], [-15.5, 0.02, -9.6], [-12, 0.02, -8.7], [-8, 0.02, -10.6], [-3, 0.02, -9.8], [2, 0.02, -12], [7, 0.02, -11.2], [-3.6, 0.02, -2], [-0.6, 0.02, 1], [-20, 4.97, -5.2], [-17, 4.97, -9.4], [-12, 4.97, -8.9], [-6, 4.97, -9.7], [3, 4.97, -10.4]];
const spots: Record<string, Vec3> = {};
for (const name of ['westDoor', 'southDoors', 'eastPorch', 'foyer', 'hall', 'westStair', 'eastStair', 'upper', 'studio', 'walk', 'corridor', 'door', 'seat', 'king', 'rope', 'crack'] as const) spots[name] = areas[name].center;
/** The way up through the house. The mission no longer keeps it as a list, and people still walk it. */
const UP: Vec3[] = [areas.foyer.center, areas.westStair.center, areas.upper.center, [-26.163, 10.72, -0.3007], areas.studio.center, areas.walk.center];
UP.forEach((p, i) => (spots['up/' + i] = p));
corridorStarts.forEach((p, i) => (spots['corridor/' + i] = p));
CLASS.others.forEach((p, i) => (spots['class/other' + i] = p as Vec3));
CLASS.crew.forEach((p, i) => (spots['class/crew' + i] = p as Vec3));
Object.assign(spots, { 'class/teacher': CLASS.teacher, 'class/own': CLASS.own, 'class/free': CLASS.free });
for (const l of ladders) spots['ladder/' + l.id] = l.foot as Vec3;
WARD.forEach((p, i) => (spots['ward/' + i] = p));

const names = doc.nodes.filter((n) => n.extras?.panel).map((n) => n.name);
const built = await buildHero('old-main', 0), bytes = (p: string) => { const b = readFileSync(new URL('assets/built/' + p, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const ground = loadHeight(bytes(GROUND_PATH));
cutGround(ground, JSON.parse(readFileSync(new URL('assets/built/' + INDEX_PATH, root), 'utf8')).cuts ?? []);
cutGround(ground, built.cuts);
/** The building with some of its sets taken away. */
const house = (...without: string[]) => {
  const w = new World([built.building], ground);
  for (const s of without) for (const [from, n] of built.sets[s] ?? []) for (let i = 0; i < n; i++) w.hp[from + i] = 0;
  w.revision++;
  return w;
};
/** `crack` has moved out onto the staging along the ridge (the bearers walk there, CROSSING), and that belongs to the mission and not to the house: there the house is 0.8 m lower. Its height in stands.json is that of the staging, 23.22. */
const staging = new World(structures.filter((b) => b.id === RIDGE), ground);
const stands = (w: World) => Object.fromEntries(Object.entries(spots).map(([name, [x, y, z]]) => {
  const floor = Math.max(w.groundHeight(x, z, y + 0.6), name === 'crack' ? staging.groundHeight(x, z, y + 0.6) : -Infinity);
  return [name, [Math.round(floor * 100) / 100, w.blocked(x, floor, z, 0.33, 1.74) ? 0 : 1]];
}));

if (RECORD) {
  const w = house(), [x, y, z] = areas.walk.center, ridge = [-0.55, 0, 0.55].flatMap((dz) => [-0.55, 0, 0.55].map((dx) => w.ray(x + dx, y + 0.5, z + dz, 0, 1, 0, 9))).filter((i) => i >= 0);
  writeFileSync(here + 'ridge.json', JSON.stringify([ridge.length, [...new Set(ridge.map((i) => names[w.boxes[i].id]))].sort()]) + '\n');
  writeFileSync(here + 'structure.json', JSON.stringify(digest(), null, 0).replaceAll('","', '",\n"') + '\n');
  writeFileSync(here + 'stands.json', JSON.stringify(stands(house()), null, 0).replaceAll('],"', '],\n"') + '\n');
}

test('walls, floors, stairs, doors and rails are where they were', () => {
  const now = digest(), before = json<Record<string, string>>('structure.json'), gone = Object.keys(before).filter((n) => now[n] !== before[n] && !CUT.includes(n));
  assert.ok(Object.keys(before).length > 1300, 'the record is empty');
  assert.deepEqual(gone, [], 'moved, resized or missing');
});
test('everybody in mission 16 stands on the floor he stood on, and nothing stands in him', () => {
  const before = json<Record<string, [number, number]>>('stands.json');
  assert.deepEqual(Object.keys(before).sort(), Object.keys(spots).sort());
  for (const sets of [[], ['court'], ['after'], ['court', 'occupation'], ['court', 'after', 'occupation']]) {
    const now = stands(house(...sets));
    for (const [name, [floor, free]] of Object.entries(before)) {
      assert.ok(Math.abs(now[name][0] - floor) < 0.06, `${name}: floor ${now[name][0]}, was ${floor}, without [${sets}]`);
      if (free) assert.ok(now[name][1], `${name} at ${local(spots[name]).map((v) => v.toFixed(2))} is blocked, without [${sets}]`);
    }
  }
});
test('the two pieces of ridge over the walk are still the first thing above it', () => {
  // king.ts looks for them with these rays, and takes them away. The one in the middle goes through the joint of the ridge.
  const w = house(), [x, y, z] = areas.walk.center, found = new Set<string>();
  let hits = 0;
  for (const dz of [-0.55, 0, 0.55]) for (const dx of [-0.55, 0, 0.55]) { const i = w.ray(x + dx, y + 0.5, z + dz, 0, 1, 0, 9); if (i < 0) continue; hits++; assert.equal(w.boxes[i].panel.kind, 'roof'); found.add(names[w.boxes[i].id]); }
  assert.deepEqual([hits, [...found].sort()], json('ridge.json'));
});
test('the stage can hide `occupation`, and its circuits are still there', () => {
  assert.ok(built.sets.occupation?.length);
  const have = new Set(json<{ lights: { circuit: string }[] }>('lights.json').lights.map((l) => l.circuit));
  for (const c of ['attic', 'braziers', 'corner0n', 'corner0s', 'corner1', 'foyer', 'hall0', 'hall1', 'lecture1', 'north00', 'north01', 'north02', 'north03', 'north10', 'north11', 'north12', 'north13', 'northeast0', 'south', 'southeast0', 'southeast1', 'southwest0', 'southwest1', 'stairs0', 'stairs1', 'towerEN', 'towerES', 'towerWN', 'towerWS', 'walk']) assert.ok(have.has(c), c);
});
/** Straight lines the film looks along, from src/client/stage/film/scenes/first-day.ts. */
test('the film sees what it saw: down the corridor, and the first row from the board', () => {
  const w = house('court', 'occupation'), [bx, by, bz] = CLASS.board, [sx, sy, sz] = CLASS.own;
  for (const [a, b] of [[[-24.6, 6.7, -7.6], [-6, 6.1, -10.2]], [[-23.9, 6.62, -7.75], [-6, 6.1, -10.2]], [[bx - 0.55, by - 0.12, bz + 0.3], [sx - 0.6, sy + 1.02, sz + 0.35]], [[bx - 0.25, by + 0.16, bz + 0.22], [sx - 0.8, sy + 1.12, sz + 0.4]]]) {
    const d = a.map((v, i) => b[i] - v), l = Math.hypot(...d), hit = w.ray(a[0], a[1], a[2], d[0] / l, d[1] / l, d[2] / l, l);
    assert.ok(hit < 0, `${a} to ${b} meets a ${hit >= 0 ? w.boxes[hit].panel.kind : ''}`);
  }
});
