import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Course, type CourseDef, type Key } from '../../src/shared/course.ts';
import { footing, joltNow, newFooting, type Footing } from '../../src/shared/footing.ts';
import type { BodyEvent, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const floor = (keys: Key[]): CourseDef => ({ pieces: [{ id: 'floor', at: [0, 20, 0], blocks: [{ at: [0, -0.2, 0], half: [8, 0.2, 8] }, { at: [3, 1.5, 0], half: [0.3, 1.5, 0.3] }], keys }], edges: [{ id: 'lip', on: 'floor', a: [-8, 0, -8], b: [8, 0, -8], out: [0, -1] }] });
const course = (keys: Key[], start = 100) => { const c = new Course(floor(keys)); c.state.starts[0] = start; return c; };
const near = (a: readonly number[], b: readonly number[], off: number, what: string) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < off), `${what}: ${a.map((v) => v.toFixed(3))}, not ${b}`);

test('speed and acceleration of the floor are those of the place under his feet, also between two ticks', () => {
  // Three metres to the side in two seconds, faster and faster: x = 0.75 t².
  const c = course([{ t: 2, move: [3, 0, 0], ease: 'fall' }]), f = newFooting();
  for (const t of [30, 30.4, 45.75]) {
    const s = t / 30, x = 0.75 * s * s;
    assert.ok(footing(c, [x, 20, 0], 100 + t, f));
    near(f.v, [1.5 * s, 0, 0], 0.02, 'speed');
    near(f.a, [1.5, 0, 0], 0.05, 'acceleration');
    assert.ok(Math.hypot(...f.jolt) < 0.3 && f.slip === 0, 'nothing sudden about it');
  }
  // On a floor that turns about its middle the far end is the fast one.
  const turns = course([{ t: 10, turn: [2, 0, 0], ease: 'linear' }]);
  footing(turns, [0, 20, 6], 130, f);
  assert.ok(Math.abs(Math.hypot(...f.v) - 1.2) < 0.02, 'round and round: ' + f.v);
  assert.ok(!footing(c, [40, 0, 0], 130, f), 'whoever stands on the earth is told nothing');
});

test('a floor that stops dead is a jolt of its whole speed, told in exactly one tick', () => {
  const c = course([{ t: 1, move: [1, 0, 0], ease: 'fall' }]), f = newFooting(), told: [number, Vec3][] = [];
  for (let k = 95; k < 160; k++) { const at: Vec3 = [Math.min(1, Math.max(0, (k - 100) / 30) ** 2), 20, 0], j = joltNow(c, 0, at, k); if (j) told.push([k, j]); }
  assert.equal(told.length, 1, JSON.stringify(told));
  assert.ok(told[0][0] >= 129 && told[0][0] <= 131, 'as it stops, at ' + told[0][0]);
  near(told[0][1], [-1.9, 0, 0], 0.15, 'it was doing 2 m/s');
  footing(c, [1, 20, 0], 132, f);
  assert.ok(f.jolt[0] < -1.7);
  footing(c, [1, 20, 0], 170, f);
  near([...f.v, ...f.a, ...f.jolt], Array(9).fill(0), 1e-9, 'and then it is over');
});

test('it knows the way up, how much footing is left, the lip and the pillar', () => {
  const c = course([{ t: 1, turn: [0, -0.3, 0] }]), f = newFooting(), pose = c.pose(0, 200), on = (x: number, z: number): Vec3 => [pose.r[0] * x + pose.r[6] * z + pose.p[0], pose.r[1] * x + pose.r[7] * z + pose.p[1], pose.r[2] * x + pose.r[8] * z + pose.p[2]];
  assert.ok(footing(c, on(2.2, 0), 200, f, 0.9));
  assert.ok(Math.abs(Math.acos(f.up[1]) - 0.3) < 1e-6 && f.slip > 0.3 && f.slip < 0.5, `${f.slip}`);
  assert.ok(f.hold && f.hold.d < 0.8 && f.hold.n[0] < -0.9, 'the pillar is to his right');
  assert.equal(f.edge, null);
  footing(c, on(-4, -7.6), 200, f, 0.9);
  const lip = f.edge as Footing['edge'];
  assert.ok(lip && Math.abs(lip.d - 0.4) < 0.03 && lip.out[1] < -0.99 && !f.hold);
  footing(c, on(-4, -7.6), 200, f);
  assert.equal(f.edge, null, 'only when asked for');
});

test('people sway before they slide: soldiers catch themselves, players are only told, and on a floor at rest nobody is', () => {
  const keys: Key[] = [{ t: 1, turn: [0, -0.1, 0], ease: 'fall' }, { t: 6, turn: [0, -0.27, 0], ease: 'linear' }, { t: 8, turn: [0, -0.7, 0] }];
  const g = new Game(config(), { mission: arena({ start: [-5, 20, 5], course: floor(keys), setup: [{ spawn: { unit: 'levy', at: [0, 20, 3], count: 12, fixed: true, pose: undefined } }] }) }), { army } = g.s;
  const seen: { t: number; e: BodyEvent }[] = [], tick = () => { g.s.players[0].health = 100; for (const e of g.tick().events) if (e.type === 'body' && e.cause === 'floor') seen.push({ t: g.s.time, e }); };
  for (let t = 0; t < 60; t++) tick();
  assert.equal(seen.length, 0);
  g.runtime.act({ piece: 'floor', do: 'start' });
  const start = g.s.time + 12;
  let slid = 0;
  for (let t = 0; t < 280; t++) { tick(); if (!slid && g.s.counters['heave/slid']) slid = g.s.time; }
  const men = seen.filter((x) => !x.e.player && x.e.what !== 'fall'), mine = seen.filter((x) => x.e.player), first = men[0].t;
  assert.ok(slid && first < slid - 90, `the first sways ${((first - start) / 30).toFixed(1)} s after it began, the first slides after ${((slid - start) / 30).toFixed(1)} s`);
  assert.ok(new Set(men.filter((x) => x.t < slid).map((x) => x.e.who)).size >= 9, 'nearly all of them');
  assert.ok(men.every((x) => x.e.what === 'stagger' && Math.hypot(...x.e.push) <= 3.01 && x.e.metres < 0.6));
  // It tips towards -z, so that is where they are drawn.
  assert.ok(men.filter((x) => x.t > start + 45 && x.t < slid && x.e.push[2] < 0).length > 8);
  assert.ok(mine.length >= 3 && mine.every((x) => x.e.what === 'shove' && x.e.ticks === 0 && x.e.metres === 0), 'nothing is taken from a player');
  void army;
});

test('they lose their footing one after another, and each is told once that he falls and once that he is up', () => {
  const keys: Key[] = [{ t: 6, turn: [0, -0.34, 0], ease: 'linear' }, { t: 7, turn: [0, -0.34, 0] }, { t: 9, turn: [0, 0, 0] }];
  const g = new Game(config(), { mission: arena({ start: [-6, 20, 6], course: floor(keys), setup: [{ spawn: { unit: 'levy', at: [0, 20, 5], count: 14, fixed: true } }] }) }), falls = new Map<number, number>(), ups = new Map<number, number>();
  g.runtime.act({ piece: 'floor', do: 'start' });
  for (let t = 0; t < 420; t++) {
    g.s.players[0].health = 100;
    for (const e of g.tick().events) if (e.type === 'body' && !e.player) {
      if (e.what === 'fall' && e.cause === 'floor') { assert.ok(!falls.has(e.who), 'told twice'); falls.set(e.who, g.s.time); assert.ok(e.push[2] < 0, 'downhill'); }
      if (e.what === 'up') ups.set(e.who, (ups.get(e.who) ?? 0) + 1);
    }
  }
  const when = [...falls.values()].sort((a, b) => a - b);
  assert.ok(falls.size >= 6, falls.size + ' fell');
  assert.ok(new Set(when).size >= 4 && when.at(-1)! - when[0] >= 12, 'in these ticks: ' + when);
  const alive = Array.from({ length: g.s.army.view.count }, (_, i) => i).filter((i) => g.s.army.hp[i] > 0).map((i) => g.s.army.view.id[i]);
  assert.ok([...falls.keys()].filter((id) => alive.includes(id)).every((id) => ups.get(id) === 1), 'and up again');
});

test('nobody is swayed over the brink', () => {
  const g = new Game(config(), { mission: arena({ start: [6, 20, 6], course: floor([{ t: 0.8, move: [0, 0, 2.2], ease: 'fall' }, { t: 3, move: [0, 0, 2.2] }, { t: 3.8, move: [0, 0, 0], ease: 'fall' }]), setup: [{ spawn: { unit: 'levy', at: [0, 20, -7.7], count: 1, fixed: true } }] }) }), b = g.s.army.view;
  g.runtime.act({ piece: 'floor', do: 'start' });
  for (let t = 0; t < 150; t++) { g.s.players[0].health = 100; g.tick(); }
  assert.ok(g.s.counters['heave/sways'] >= 1);
  assert.ok(b.y[0] > 19.9, 'he is still up there: ' + b.y[0]);
});
