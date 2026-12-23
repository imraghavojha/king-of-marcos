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
import { mess, toShelter } from '../../content/missions/06-home-court/places.ts';
import { boardAt } from '../../content/missions/06-home-court/board.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { stages } from '../../content/missions/09-top-down/stages.ts';
import { areas as river, ladders } from '../../content/missions/07-high-water/places.ts';

const missions = await Promise.all(CAMPAIGN.slice(5, 10).map(loadMission));
const at = (n: number) => missions[n - 6];
const play = (m: Mission, points: Vec3[], radius = 60) =>
  new Game({ mission: m.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: m, buildings: city(points, radius), ground: ground(), capacity: 3000 });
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

test('07 every dam ladder ends with a player standing on the deck', () => {
  for (const l of ladders) {
    const g = play({ ...at(7), setup: at(7).setup!.filter((a) => 'flood' in a), objectives: [], props: [] }, [river.crib2.center], 40), p = g.s.players[0];
    p.position = [...l.foot];
    step(g, 90, 1, Math.PI);
    // Walking on carries them across the plates, so look at the best footing they had on the way.
    assert.ok(p.position[2] > 155.2, l.id + ' stayed at the face ' + p.position);
    assert.ok(p.health === 100, l.id + ' hurt');
  }
});

test('07 the wave catches the column and leaves the deck dry', () => {
  const g = play(at(7), [river.crib2.center, river.bedNorth.center], 60), p = g.s.players[0], a = g.s.army;
  p.position = [...river.eastSteps.center];
  begin(g, 'Get off the riverbed');
  const column = [...a.hp.keys()].filter((i) => i < a.view.count && a.group[i] === a.groups.indexOf('column')), before = column.filter((i) => a.hp[i] > 0).length;
  step(g, 30 * 21);
  const after = column.filter((i) => a.hp[i] > 0).length;
  console.log('column', before, 'alive after the wave', after, 'player', p.health);
  assert.ok(before > 150 && after < before / 2, before + ' to ' + after);
  assert.ok(p.health > 0);
});

test('09 collapse stages match the building', () => {
  const file = JSON.parse(readFileSync('tools/city/heroes/jc-kellam/collapse.json', 'utf8')) as { ids: number[] }[];
  assert.deepEqual(stages, file.map((s) => [...s.ids].sort((a, b) => a - b)));
});

test('07 nobody stays wedged in the dam when the middle plate goes', () => {
  const g = play(at(7), [river.crib2.center], 40), p = g.s.players[0];
  begin(g, 'Stop them bracing it');
  g.runtime.act({ collapse: 505, panels: [108, 109] });
  p.position = [427, g.world.groundHeight(427, 155.6, -42.6), 155.6];
  step(g, 3);
  const from = [...p.position];
  step(g, 30, 1, 0);
  assert.ok(Math.hypot(p.position[0] - from[0], p.position[2] - from[2]) > 0.8, 'still at ' + p.position);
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

test('10 a player wedged inside a wall is set free', () => {
  const g = play({ ...at(10), setup: [] }, [at(10).areas.roofEast.center], 40), p = g.s.players[0], w = g.world;
  begin(g, 'Drop to the alley');
  // The end of any standing wall will do, whichever model the block has today.
  const wall = w.boxes.find((q) => q.panel.kind === 'wall' && q.panel.center[1] > -24 && q.panel.center[1] < -22 && Math.hypot(q.panel.center[0] + 184, q.panel.center[2] - 655) < 12)!.panel;
  p.position = [wall.center[0], w.groundHeight(wall.center[0], wall.center[2], wall.center[1] - 0.6), wall.center[2]];
  assert.ok(w.blocked(...p.position, 0.3, 1.1));
  step(g, 45);
  assert.ok(!w.blocked(...p.position, 0.3, 1.1), 'still inside at ' + p.position);
});

test('10 the lookout shows the bench, the woman and the crowd', () => {
  const m = at(10), g = play({ ...m, objectives: [] }, [m.areas.roofView.center, m.areas.bench.center], 60), [x, y, z] = m.areas.roofView.center;
  assert.equal(breach(g.runtime, lookout), 3);
  for (const k of ['bench', 'witness', 'crowdWest', 'crowdEast']) { const c = m.areas[k].center; assert.ok(!g.world.covered(x, y + 1.6, z, c[0], c[1] + 1.2, c[2]), k + ' is hidden'); }
});

test('10 every party-wall piece is where the mission expects it', () => {
  const g = play({ ...at(10), objectives: [] }, walls.flat(), 30);
  for (const list of walls) for (const p of list) assert.ok(breach(g.runtime, [p]) > 0, 'nothing stands at ' + p);
});

test('10 both ladders carry a player between street and roof', () => {
  const m = at(10);
  for (const l of m.ladders!) {
    const g = play({ ...m, setup: [], objectives: [], props: [] }, [l.foot], 40), p = g.s.players[0];
    let best = Infinity;
    for (let k = 0; k < 8; k++) { p.position = [...l.foot]; p.velocity = [0, 0, 0]; step(g, 130, 1, (k * Math.PI) / 4); if (p.position[1] > l.foot[1] + 7) best = Math.min(best, k); step(g, 1); }
    assert.ok(best < 8, l.id + ' reaches no roof');
  }
});

test('10 a player who lights a wall and steps back is not hurt by it', () => {
  for (const [n, id, away] of [[1, 'Break into the saloon', 'alley']] as const) {
    const m = at(10), g = play({ ...m, setup: [] }, [m.areas['wall' + n].center], 45), p = g.s.players[0];
    begin(g, id);
    g.runtime.activate(m.props!.findIndex((q) => q.id === 'wall/' + n));
    p.position = [...m.areas[away].center];
    step(g, 30 * 6);
    assert.ok(g.runtime.id !== id, id + ' did not finish');
    assert.equal(p.health, 100, id + ' hurt the player');
  }
});

test('06 and 10 everyone who is freed reaches safety', () => {
  const run = (n: number, from: string, ids: string[], ends: Vec3[], seconds: number, before?: (g: Game) => void) => {
    const m = at(n), g = play(m, [...ends, ...m.areas[n === 6 ? 'court' : 'waiting'] ? [m.areas[n === 6 ? 'court' : 'waiting'].center] : []], 60), a = g.s.army;
    before?.(g);
    begin(g, from);
    if (n === 6) for (const s of ['NW', 'SW', 'NE', 'SE']) g.runtime.activate(m.props!.findIndex((q) => q.id === 'cell/' + s));
    else for (const id of ids) g.runtime.act({ person: id, mode: 'hide' });
    for (let i = 0; i < 30 * seconds; i++) { a.hp.fill(0); for (const p of g.s.players) p.health = 100; step(g, 1); }
    ids.forEach((id, i) => { const p = g.runtime.person(id)!.position; assert.ok(Math.hypot(p[0] - ends[i][0], p[2] - ends[i][2]) < 0.8, id + ' stopped at ' + p.map((v) => v.toFixed(1))); });
  };
  run(6, 'Open the pens', Object.keys(toShelter), Object.values(toShelter).map((r) => r.at(-1)!), 14);
  run(10, 'Walk them out', Object.keys(toSnow), Object.values(toSnow).map((r) => r.at(-1)!), 24, (g) => g.runtime.run(at(10).objectives.find((o) => o.id === 'Go in for the rest')!.start));
});

test('06 the scoreboard is cover once it has landed, and only then', () => {
  const m = at(6), g = play(m, [boardAt], 50), [x, y, z] = boardAt, solid = () => g.world.blocked(x, y + 0.1, z + 1.6, 0.3, 1.2);
  g.s.players[0].position = [...m.areas.shelter.center];
  begin(g, 'Shoot the scoreboard down');
  step(g, 5);
  g.world.collapse(g, 5, mess);
  assert.ok(!solid(), 'solid before it falls');
  g.runtime.activate(m.props!.findIndex((q) => q.id === 'winch'));
  step(g, 60);
  assert.ok(solid(), 'not solid after it lands');
});

test('06 and 08 a timed scene waits for somebody to stand up', () => {
  for (const [n, id, area, seconds] of [[6, 'Fight from the seats', 'perch', 84], [8, 'Set the second half', 'wingR', 90]] as const) {
    const m = at(n), g = play(m, [m.areas[area].center], 50), p = g.s.players[0];
    p.position = [...m.areas[area].center];
    begin(g, id);
    for (let i = 0; i < 30 * seconds; i++) { p.health = 0; p.stance = 'downed'; g.s.army.hp.fill(0); g.s.retry = false; step(g, 1); if (g.runtime.id !== id) break; }
    assert.equal(g.runtime.id, id, id + ' moved on with everyone on the floor');
  }
});

test('07 the square walks to the drum and comes apart when it stops', () => {
  const m = at(7), g = play(m, [m.areas.stage.center], 60), p = g.s.players[0], a = g.s.army, v = a.view;
  p.position = [...m.areas.eastSteps.center];
  begin(g, 'Stop the drum');
  const men = () => [...a.hp.keys()].filter((i) => i < v.count && a.hp[i] > 0 && a.group[i] === a.groups.indexOf('square')), first = g.s.counters['square/x'] ?? m.areas.stage.center[0];
  for (let i = 0; i < 30 * 12; i++) { p.health = 100; step(g, 1); }
  assert.ok(g.s.counters['square/x'] < first - 3, 'it did not walk');
  assert.ok(men().every((i) => v.pose[i] === 3), 'somebody left the wall');
  a.hp[[...v.unit.subarray(0, v.count)].indexOf(UNITS.indexOf('drummer'))] = 0;
  step(g, 3);
  assert.ok(men().length > 15 && men().every((i) => v.pose[i] !== 3 && !v.shield[i]), 'the wall still stands');
});

test('08 a new floor lies over the broken trap', () => {
  const m = at(8), g = play(m, [m.areas.trapWest.center], 40), [x, y, z] = m.areas.trapWest.center;
  g.runtime.act({ collapse: 106, panels: [487] });
  step(g, 3);
  assert.ok(g.world.groundHeight(x, z, y + 0.4) < y - 1, 'the trap did not open');
  begin(g, 'Set the second half');
  step(g, 3);
  assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.4) - y) < 0.05, 'nothing to stand on');
});

test('09 every dressed floor of the tower stands where the stage expects it', () => {
  const floors = JSON.parse(readFileSync('src/client/stage/missions/09-floors.json', 'utf8')) as Record<string, { spots: number[][] }>;
  const g = play({ ...at(9), objectives: [], setup: [] }, [at(9).start], 40);
  for (const [n, f] of Object.entries(floors)) for (const [x, y, z] of f.spots) assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.4) - y) < 0.15, 'floor ' + n + ' moved at ' + [x, y, z] + ': run tests/missions/b-floors.ts');
});
