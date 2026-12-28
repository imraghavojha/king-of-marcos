import assert from 'node:assert/strict';
import test from 'node:test';
import { city, ground } from './b-places.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Game } from '../../src/sim/index.ts';
import type { Action, Mission } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { readFileSync } from 'node:fs';
import { breach } from '../../content/missions/10-epiphany/breach.ts';
import { lookout, toSnow, walls } from '../../content/missions/10-epiphany/places.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { stages } from '../../content/missions/09-top-down/stages.ts';
import { areas as river, ladders } from '../../content/missions/07-high-water/places.ts';

// Those that are not made of acts yet. all.test.ts and the lab look after the others.
const loaded = await Promise.all(CAMPAIGN.slice(5, 10).map(loadMission)), missions = loaded.filter((m) => !m.acts);
const at = (n: number) => loaded.find((m) => m.id.startsWith(String(n).padStart(2, '0')))!;
/** What stands in an objective of the old chain ends when the mission is made of acts. */
const chain = (n: number) => ({ skip: at(n).acts ? at(n).id + ' is made of acts now, the objectives this test stands in are gone' : false });
/** Read once. Only a flood changes it, and whoever has one gets ground of its own. */
const earth = ground(), floods = (m: Mission) => JSON.stringify(m).includes('"flood"');
const play = (m: Mission, points: Vec3[], radius = 60) =>
  new Game({ mission: m.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m, buildings: city(points, radius), ground: floods(m) ? ground() : earth, capacity: 3000 });
const begin = (g: Game, id: string) => g.runtime.begin(g.mission.objectives.findIndex((o) => o.id === id));
const step = (g: Game, n: number, moveY = 0, yaw = 0, buttons = 0) => {
  for (let i = 0; i < n; i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch: 0, buttons, weaponSlot: 0 }); g.tick(); }
};

for (const m of missions) test(m.id + ' resolves every name and keeps objectives short', () => {
  const ids = m.objectives.map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length);
  const place = (a: unknown, why: string) => { if (typeof a === 'string') assert.ok(m.areas[a], why + ' ' + a); };
  const go = (id: string | undefined) => { if (id) assert.ok(id === 'complete' || ids.includes(id), 'objective ' + id); };
  const check = (list: Action[] = []) => {
    for (const a of list) {
      if ('goto' in a) go(a.goto);
      if ('setProp' in a) assert.ok(m.props?.some((p) => p.id === a.setProp), a.setProp);
      if ('spawn' in a) place(a.spawn.at, 'spawn');
      if ('at' in a) place(a.at, 'at');
      if ('blast' in a) place(a.blast, 'blast');
      if ('hideAt' in a) place(a.hideAt, 'hideAt');
    }
  };
  check(m.setup);
  for (const p of m.props ?? []) { place(p.at, p.id); check(p.actions); }
  for (const o of m.objectives) {
    assert.ok(o.id.split(/\s+/).length <= 5, o.id);
    place(o.area, o.id); go(o.next); go(o.failTo); check(o.start); check(o.finish);
    for (const t of o.triggers ?? []) { place(t.enter, o.id); check(t.actions); if (t.used) assert.ok(m.props?.some((p) => p.id === t.used), t.used); }
  }
});

test('09 collapse stages match the building', () => {
  const file = JSON.parse(readFileSync('tools/city/heroes/jc-kellam/collapse.json', 'utf8')) as { ids: number[] }[];
  assert.deepEqual(stages, file.map((s) => [...s.ids].sort((a, b) => a - b)));
});

for (const m of missions) test(m.id + ' every usable prop can be worked from standing room', () => {
  const floods = m.setup?.find((a) => 'flood' in a), use = (m.props ?? []).filter((q) => q.via === 'use');
  if (!use.length) return;
  const g = play({ ...m, objectives: [], setup: floods ? [floods] : [] }, use.map((q) => (typeof q.at === 'string' ? m.areas[q.at].center : q.at)), 40), w = g.world;
  for (const q of use) {
    const [x, y, z] = typeof q.at === 'string' ? m.areas[q.at].center : q.at, r = q.radius ?? 2;
    let open = 0;
    for (let a = -r; a <= r; a += 0.5) for (let b = -r; b <= r; b += 0.5) {
      const X = x + a, Z = z + b, floor = w.groundHeight(X, Z, y + 0.4);
      if (Math.hypot(a, floor - y, b) < r && !w.blocked(X, floor, Z, 0.34, 1.75) && !w.covered(X, floor + 1, Z, x, y, z)) open++;
    }
    assert.ok(open >= 8, q.id + ' usable from only ' + open + ' spots');
  }
});

for (const m of missions) test(m.id + ' supplies lie on the floor, not under it', () => {
  const spots = new Set<string>();
  const collect = (list: Action[] = []) => { for (const a of list) if ('reward' in a && typeof a.at === 'string') spots.add(a.at); };
  collect(m.setup);
  for (const q of m.props ?? []) collect(q.actions);
  for (const o of m.objectives) { collect(o.start); collect(o.finish); for (const t of o.triggers ?? []) collect(t.actions); for (const f of o.phases ?? []) { collect(f.enter); collect(f.finish); } }
  if (!spots.size) return;
  const g = play({ ...m, objectives: [], props: [], setup: [] }, [...spots].map((k) => m.areas[k].center), 40);
  for (const k of spots) { const [x, y, z] = m.areas[k].center, floor = g.world.groundHeight(x, z, y + 0.45); assert.ok(y - floor > -0.12, k + ' is ' + (floor - y).toFixed(2) + ' m under its floor'); }
});

for (const m of missions) test(m.id + ' every signal and prop has a staging direction', () => {
  const file = readFileSync('content/missions/SIGNALS.md', 'utf8'), number = m.id.slice(0, 2);
  const rows = new Set([...file.slice(file.indexOf('## ' + number + ' ·')).split(/\n## /)[0].matchAll(/^\| ([^|]+?) \|/gm)].map((r) => r[1]));
  const names = new Set((m.props ?? []).map((q) => q.id));
  const collect = (list: Action[] = []) => { for (const a of list) if ('signal' in a) names.add(a.signal); };
  collect(m.setup);
  for (const q of m.props ?? []) collect(q.actions);
  for (const o of m.objectives) { collect(o.start); collect(o.finish); for (const t of o.triggers ?? []) collect(t.actions); for (const f of o.phases ?? []) { names.add(f.id); collect(f.enter); collect(f.blocked); collect(f.finish); } }
  const missing = [...names].filter((n) => !rows.has(n) && !rows.has(n.replace(/\d$/, 'n')));
  assert.deepEqual(missing, []);
});

test('10 every party-wall piece is where the mission expects it', () => {
  const g = play({ ...at(10), objectives: [] }, walls.flat(), 30);
  for (const list of walls) for (const p of list) assert.ok(breach(g.runtime, [p]) > 0, 'nothing stands at ' + p);
});

test('10 every ladder carries a player from the street to the roof or the window it leads to', () => {
  const m = at(10);
  for (const l of m.ladders!) {
    const g = play({ ...m, setup: [], objectives: [], props: [] }, [l.foot], 40), p = g.s.players[0];
    // The coats hang out of a window: whoever climbs them goes in over the sill and stands on the floor of the room, a metre below it,
    // whichever way he looks. He used to stand on the sill, or to fall back into the street from there.
    const room = l.id === 'coats', up = room ? 5.4 : Math.min(7, l.height - 0.5);
    let ways = 0;
    for (let k = 0; k < 8; k++) { p.position = [...l.foot]; p.velocity = [0, 0, 0]; step(g, 130, 1, (k * Math.PI) / 4); if (p.position[1] > l.foot[1] + up && (!room || Math.abs(g.world.groundHeight(p.position[0], p.position[2], p.position[1] + 0.3) - p.position[1]) < 0.05)) ways++; step(g, 1); }
    assert.ok(ways >= (room ? 8 : 1), l.id + ' leads nowhere, or only ' + ways + ' ways of looking lead there');
  }
});

// Mission 6 has its own file: home-court.test.ts, mission 5 too: still-water.test.ts.

test('09 every dressed floor of the tower stands where the stage expects it', () => {
  const floors = JSON.parse(readFileSync('src/client/stage/missions/09-floors.json', 'utf8')) as Record<string, { spots: number[][] }>;
  const g = play({ ...at(9), objectives: [], setup: [] }, [at(9).start], 40);
  for (const [n, f] of Object.entries(floors)) for (const [x, y, z] of f.spots) assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.4) - y) < 0.15, 'floor ' + n + ' moved at ' + [x, y, z] + ': run tests/missions/b-floors.ts');
});
