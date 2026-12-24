// What the missions and the open town need of the three quad buildings: dressing their rooms may add things, and move nothing.
// Shared by the places.test.ts of quad-academic, quad-nueces and quad-brazos. `keep.json` was recorded on 24 December 2026 from the models
// as they were before the rooms were dressed (RECORD=1). Do not record again to make a failure go away.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { areas, aisles, files } from '../../../../content/missions/16-first-day/places.ts';
import { areas as library } from '../../../../content/missions/12-quiet-floor/places.ts';
import { INDEX_PATH, cutGround } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import type { Vec3 } from '../../../../src/shared/types.ts';
import { Game } from '../../../../src/sim/index.ts';
import { World } from '../../../../src/sim/world.ts';
import { buildHero } from '../../buildings/hero.ts';

interface Keep {
  /** Every panel: a digest of kind, build, storey, place, turn, size, opening, outline, set and what holds it up. */
  panels: Record<string, string>;
  /** Every named place of PLACES.md: x, y, z, height of the floor there, 1 if a person fits, the same without the set `occupied`. */
  places: Record<string, number[]>;
  /** Both sides of every door and opening a person fits through: x, height, z, 1 if free. */
  doors: Record<string, number[]>;
  circuits: Record<string, number>;
  /** Points of missions 12 and 16 within 25 m of the walls: ground height and whether it is free. */
  missions: Record<string, number[]>;
}
const root = new URL('../../../../', import.meta.url), round = (n: number, k = 100) => Math.round(n * k) / k + 0;
const bytes = (p: string) => { const b = readFileSync(new URL('assets/built/' + p, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
type Node = { name: string; translation: number[]; rotation: number[]; extras?: Record<string, unknown> };

export async function keep(slug: string) {
  const here = fileURLToPath(new URL(`../${slug}/`, import.meta.url)), age = (f: string) => statSync(f).mtimeMs, record = process.env.RECORD === '1';
  // The model is made, not kept: make it when a source is newer.
  const kits = [here, `${here}../quad-kit/`, `${here}../science-kit/`, `${here}../landmark-commons/`].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.py')).map((f) => d + f));
  if (!record && (!existsSync(here + 'model.glb') || kits.some((f) => age(f) > age(here + 'model.glb')))) execFileSync('python3', [here + 'model.py'], { stdio: 'ignore' });
  const glb = readFileSync(here + 'model.glb'), nodes = (JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: Node[] }).nodes.filter((n) => n.extras?.panel);
  const info = JSON.parse(readFileSync(here + 'hero.json', 'utf8')) as { origin: Vec3; yaw: number; footprints: [number, number][][] }, C = Math.cos(info.yaw), S = Math.sin(info.yaw), [ox, oy, oz] = info.origin;
  const local = ([x, y, z]: readonly number[]): Vec3 => [(x - ox) * C - (z - oz) * S, -((x - ox) * S + (z - oz) * C), y - oy], world = ([x, y, z]: readonly number[]): Vec3 => [ox + x * C - y * S, oy + z, oz - x * S - y * C];
  const built = await buildHero(slug, 0), ground = loadHeight(bytes(GROUND_PATH));
  const cuts = (JSON.parse(readFileSync(new URL('assets/built/' + INDEX_PATH, root), 'utf8')) as { cuts?: { hero?: string; outline: [number, number][] }[] }).cuts ?? [];
  cutGround(ground, cuts as never[]); cutGround(ground, built.cuts);
  // Where a neighbour stands the ground is his. His floor is not loaded here, only the hole for it.
  const his = (x: number, z: number) => cuts.some((c) => c.hero && c.hero !== slug && c.outline.reduce((odd, a, i) => { const b = c.outline[(i + 1) % c.outline.length]; return a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false));
  const names = nodes.map((n) => n.name);
  assert.equal(names.length, built.building.panels.length, 'one node for each panel');
  const house = (without: string[] = []) => { const w = new World([built.building], ground); for (const s of without) for (const [from, n] of built.sets[s] ?? []) for (let i = 0; i < n; i++) w.hp[from + i] = 0; w.revision++; return w; };
  const full = house(), bare = house(['occupied']);
  const stand = (w: World, x: number, y: number, z: number) => { const floor = w.groundHeight(x, z, y + 0.6); return [round(floor), w.blocked(x, floor, z, 0.33, 1.74) ? 0 : 1]; };

  const now: Keep = { panels: {}, places: {}, doors: {}, circuits: {}, missions: {} };
  nodes.forEach(({ name, translation, rotation, extras: e }, i) => {
    const r = (v: unknown): unknown => (typeof v === 'number' ? round(v, 200) : Array.isArray(v) ? v.map(r) : v ?? null), p = built.building.panels[i];
    now.panels[name] = createHash('sha1').update(JSON.stringify([e!.panel, e!.build, e!.storey, r(translation), r(rotation), r(e!.size), r(e!.opening), r(e!.outline), e!.set ?? null, p.supports.map((s) => names[s]).sort()])).digest('hex').slice(0, 8);
    const [w, h] = e!.size as number[], hole = e!.opening as number[] | undefined;
    // A door is its own panel; a doorway without a leaf is a hole that reaches the floor.
    const wide = hole ? hole[2] - hole[0] : w, tall = hole ? hole[3] - hole[1] : h, foot = hole ? hole[1] : -h / 2;
    if ((e!.panel !== 'door' && !hole) || wide < 0.8 || tall < 1.9 || p.pitch) return;
    const middle = hole ? (hole[0] + hole[2]) / 2 : 0, ax = Math.cos(p.yaw), az = -Math.sin(p.yaw), at = local(p.center);
    for (const side of [-1, 1]) {
      const x = p.center[0] + ax * middle + Math.sin(p.yaw) * 0.75 * side, z = p.center[2] + az * middle + Math.cos(p.yaw) * 0.75 * side, y = p.center[1] + foot, s = stand(full, x, y, z);
      if (Math.abs(s[0] - y) < 0.35) now.doors[`${name}${side < 0 ? '-' : '+'}`] = [round(x), s[0], round(z), s[1]];
    }
    void at;
  });
  for (const line of readFileSync(here + 'PLACES.md', 'utf8').split('\n')) {
    const m = /^\| ([^|]+) \| (-?[\d.]+) \| (-?[\d.]+) \| (-?[\d.]+) \|/.exec(line); if (!m) continue;
    let key = m[1]; while (now.places[key]) key += "'";
    const p = [Number(m[2]), Number(m[3]), Number(m[4])]; now.places[key] = [...p, ...stand(full, p[0], p[1], p[2]), ...stand(bare, p[0], p[1], p[2])];
  }
  for (const { circuit } of (JSON.parse(readFileSync(here + 'lights.json', 'utf8')) as { lights: { circuit: string }[] }).lights) now.circuits[circuit] = (now.circuits[circuit] ?? 0) + 1;
  const near = (x: number, z: number) => { const [u, v] = local([x, 0, z]); return info.footprints.some((ring) => ring.some((a, i) => { const b = ring[(i + 1) % ring.length], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((u - a[0]) * (b[0] - a[0]) + (v - a[1]) * (b[1] - a[1])) / l)); return Math.hypot(u - a[0] - t * (b[0] - a[0]), v - a[1] - t * (b[1] - a[1])) < 25; })); };
  const look = (name: string, x: number, y: number, z: number) => { if (near(x, z)) now.missions[name] = [round(x), ...stand(full, x, y, z), round(z)]; };
  for (const [name, a] of Object.entries({ ...Object.fromEntries(Object.entries(library).map(([k, v]) => ['12/' + k, v])), ...Object.fromEntries(Object.entries(areas).map(([k, v]) => ['16/' + k, v])) })) { const c = (a as { center?: Vec3 }).center; if (c) look(name, c[0], c[1], c[2]); }
  aisles.forEach((way, i) => way.forEach((p, k) => look(`16/aisle${i}.${k}`, p[0], p[1], p[2])));
  files.forEach(([x0, z0, x1, z1, rows], i) => { const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l; for (let k = 0; k <= l; k += 4) for (let r = 0; r < Math.abs(rows); r += 2) { const x = x0 + ((x1 - x0) * k) / l + nx * r * 1.3 * Math.sign(rows), z = z0 + ((z1 - z0) * k) / l + nz * r * 1.3 * Math.sign(rows); look(`16/host${i}.${k}.${r}`, x, ground.heightAt(x, z), z); } });

  if (record) { writeFileSync(here + 'keep.json', JSON.stringify(now).replace(/(["\]\d]),"/g, '$1,\n"') + '\n'); console.log(slug, Object.fromEntries(Object.entries(now).map(([k, v]) => [k, Object.keys(v).length]))); return; }
  const before = JSON.parse(readFileSync(here + 'keep.json', 'utf8')) as Keep;

  test(`${slug}: every wall, floor, door, rail and desk is where it was, and hangs on what it hung on`, () => {
    assert.ok(Object.keys(before.panels).length > 400, 'the record is empty');
    assert.deepEqual(Object.keys(before.panels).filter((n) => now.panels[n] !== before.panels[n]), [], 'moved, resized, renamed or missing');
    assert.equal(new Set(names).size, names.length, 'two panels share a name');
  });
  test(`${slug}: what is new stands inside, or belongs to a set`, () => {
    const inside = (u: number, v: number) => info.footprints.some((ring) => { let odd = false; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a[1] > v !== b[1] > v && u < ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd; }); return odd; });
    assert.deepEqual(nodes.filter((n, i) => !(n.name in before.panels) && !n.extras!.set && !inside(...(local(built.building.panels[i].center).slice(0, 2) as [number, number]))).map((n) => n.name), []);
  });
  test(`${slug}: every named place is there, has the same floor, and a person fits`, () => {
    assert.ok(Object.keys(before.places).length >= 10);
    for (const [name, p] of Object.entries(before.places)) {
      const q = now.places[name]; assert.ok(q, `${name} is gone`); assert.deepEqual(q.slice(0, 3), p.slice(0, 3), `${name} was moved`);
      for (const k of [3, 5]) { assert.ok(Math.abs(q[k] - p[k]) < 0.06, `${name}: floor ${q[k]}, was ${p[k]}`); if (p[k + 1]) assert.ok(q[k + 1], `${name} is blocked${k === 5 ? ' without the set' : ''}`); }
    }
  });
  test(`${slug}: both sides of every door are as free as they were`, () => {
    assert.ok(Object.keys(before.doors).length > 20);
    assert.deepEqual(Object.entries(before.doors).filter(([n, d]) => d[3] && !(now.doors[n]?.[3] && Math.abs(now.doors[n][1] - d[1]) < 0.06)).map(([n, d]) => `${n} at ${local([d[0], d[1], d[2]]).map((v) => v.toFixed(2))}`), []);
  });
  test(`${slug}: every light circuit is there, with at least its lamps`, () => { for (const [c, n] of Object.entries(before.circuits)) assert.ok((now.circuits[c] ?? 0) >= n, `${c}: ${now.circuits[c] ?? 0} of ${n}`); });
  test(`${slug}: missions 12 and 16 find the ground beside it unchanged`, () => {
    const beside = (m: Keep['missions']) => Object.fromEntries(Object.entries(m).filter(([, p]) => !his(p[0], p[3])));
    assert.ok(Object.keys(before.missions).length < 9 || Object.keys(beside(before.missions)).length > Object.keys(before.missions).length * 0.8, 'a neighbour has taken nearly all of it');
    assert.deepEqual(beside(now.missions), beside(before.missions));
  });
  test(`${slug}: every route in walks.json can be walked, with the army there and without it`, () => {
    const routes = Object.entries(JSON.parse(readFileSync(here + 'walks.json', 'utf8')) as Record<string, Vec3[]>), bad: string[] = [];
    assert.ok(routes.length >= 4);
    for (const sets of [[], ['occupied']]) {
      const g = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings: [structuredClone(built.building)] });
      for (const s of sets) for (const [from, n] of built.sets[s] ?? []) for (let i = 0; i < n; i++) g.world.hp[from + i] = 0;
      g.world.revision++;
      for (const [name, points] of routes) {
        const p = g.s.players[0], a = world(points[0]); p.position = [a[0], g.world.groundHeight(a[0], a[2], a[1] + 0.6), a[2]]; p.velocity = [0, 0, 0]; let seq = 0;
        for (const point of points.slice(1)) {
          const to = world(point); let best = Infinity, wait = 0;
          while (wait < 60) { const dx = to[0] - p.position[0], dz = to[2] - p.position[2], d = Math.hypot(dx, dz); if (d < 0.45) break; if (d < best - 0.02) { best = d; wait = 0; } else wait++; g.input(0, { seq: seq++, moveX: 0, moveY: 1, buttons: 0, yaw: Math.atan2(-dx, -dz), pitch: 0, weaponSlot: 0 }); g.tick(); p.health = 100; }
          const at = local(p.position); if (wait >= 60 || Math.abs(at[2] - point[2]) > 0.7) { bad.push(`${name}${sets.length ? ' without the set' : ''}: stops at ${at.map((v) => v.toFixed(2))} on the way to ${point}`); break; }
        }
      }
    }
    assert.deepEqual(bad, []);
  });
}
