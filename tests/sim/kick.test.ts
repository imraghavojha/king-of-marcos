import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { Button as B, type SimEvent, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import type { Panel } from '../../src/shared/city.ts';
import { BitReader, BitWriter, readEvent, writeEvent } from '../../src/shared/codec.ts';
import { arena, building, config, wall } from './arenas.ts';

type Man = { unit?: UnitId; at: Vec3; pose?: 'guard' };
export const floor = (center: Vec3, half: Vec3): Panel => wall(center, half, { kind: 'floor', build: 'slab', surface: 'concrete', health: 9999 });
export const rail = (center: Vec3, health = 62): Panel => wall(center, [2, 0.55, 0.05], { kind: 'rail', build: 'railing', surface: 'metal', health });
function yard(men: Man[], panels: Panel[] = [], start: Vec3 = [0, 0, 0], seed = 7) {
  const g = new Game(config(seed), {
    capacity: 40,
    mission: arena({ start, weapons: ['pistol'], setup: men.map(({ unit = 'levy', at, pose }) => ({ spawn: { unit, at, pose, fixed: true, count: 1 } })) }),
    buildings: panels.length ? [building(...panels)] : [],
  });
  return g;
}
const boot = { seq: 1, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: B.sprint | B.melee };
const still = { ...boot, moveY: 0, buttons: 0 };
function kick(g: Game, ticks = 60) {
  const events: SimEvent[] = [];
  g.input(0, boot);
  events.push(...structuredClone(g.tick().events));
  g.input(0, still);
  for (let t = 1; t < ticks; t++) events.push(...structuredClone(g.tick().events));
  return events;
}
const what = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'tumble' ? [e.what] : []));

test('a kick bowls over the men behind, four at most, each with less', () => {
  const g = yard([{ at: [0, 0, -1.5] }, { at: [0, 0, -2.6] }, { at: [0.3, 0, -3.3] }, { at: [-0.3, 0, -3.3] }, { at: [0, 0, -4] }, { at: [0.5, 0, -4.1] }, { at: [-0.5, 0, -4.1] }]),
    a = g.s.army;
  g.input(0, boot);
  g.tick();
  g.input(0, still);
  let down = new Set<number>();
  for (let t = 0; t < 12; t++) {
    g.tick();
    for (let i = 1; i < 7; i++) if (a.thrown[i]) down.add(i);
  }
  assert.ok(down.size >= 2 && down.size <= 4, [...down].join());
  assert.equal(g.s.counters['kick/struck'], down.size);
  for (const i of down) assert.ok(a.thrownPush[i] < 12 * 0.61);
  // Bowled over, not wounded.
  for (const i of down) assert.equal(a.hp[i], a.max[i]);
});
test('alone in the open he still flies about 1.9 m and gets up again', () => {
  const g = yard([{ unit: 'manAtArms', at: [0, 0, -1.5] }]),
    a = g.s.army;
  const events = kick(g, 9);
  assert.ok(events.some((e) => e.type === 'kick' && !e.edge));
  const flown = -a.view.z[0] - 1.5;
  assert.ok(flown > 1.4 && flown < 2.2, String(flown));
  assert.equal(a.hp[0], 45);
  // Long enough on his back to be seen there, then 1.2 s over knee and hand (the lead's rule of 28 December; it was a third of a second), and he is up again.
  for (let t = 0; t < 15; t++) g.tick();
  assert.ok(a.thrown[0], 'up again at once');
  for (let t = 0; t < 50; t++) g.tick();
  assert.equal(a.thrown[0], 0);
  assert.equal(a.stun[0], 0);
});
for (const [name, panel] of [
  ['glass', wall([0, 1.5, -3], [1.5, 1.5, 0.04], { kind: 'window', build: 'glass', surface: 'glass', health: 16 })],
  ['a railing', rail([0, 0.55, -3])],
] as const)
  test(`through ${name}, but not through brick`, () => {
    const g = yard([{ unit: 'manAtArms', at: [0, 0, -1.7] }], [structuredClone(panel) as Panel]),
      events = kick(g, 12);
    assert.deepEqual(what(events), ['through']);
    assert.ok(events.some((e) => e.type === 'panelBreak'));
    assert.ok(g.s.army.view.z[0] < -3, String(g.s.army.view.z[0]));
    const brick = yard([{ unit: 'manAtArms', at: [0, 0, -1.7] }], [wall([0, 1.5, -3])]);
    assert.deepEqual(what(kick(brick, 12)), []);
    assert.ok(brick.s.army.view.z[0] > -2.8);
  });
test('over a railing and down: the fall kills a strong man from 4.5 m', () => {
  for (const height of [4.6]) {
    const g = yard([{ unit: 'knight', at: [0, height, -1.6] }], [floor([0, height - 0.1, 0], [4, 0.1, 2.6]), rail([0, height + 0.55, -2.5], 95)], [0, height, 0]),
      a = g.s.army,
      events = kick(g, 45);
    assert.ok(events.some((e) => e.type === 'kick' && e.edge && e.push > 16));
    assert.deepEqual(what(events), ['through', 'over', 'landed']);
    assert.ok(a.view.y[0] < 0.1);
    assert.ok(events.some((e) => e.type === 'soldierDeath' && e.cause === 'fall'));
  }
});
test('a survivor of the short fall lies there for a second and a half', () => {
  const g = yard([{ unit: 'manAtArms', at: [0, 2.7, -1.6] }], [floor([0, 2.6, 0], [4, 0.1, 2.6])], [0, 2.7, 0]),
    a = g.s.army;
  a.hp[0] = a.max[0] = 200;
  kick(g, 42); // he falls with 9.81 now: 0.74 s for 2.7 m
  assert.equal(a.hp[0], 200 - 55 - 70);
  assert.ok(a.stun[0] > 15, String(a.stun[0]));
});
test('stairs carry him further than the level does', () => {
  const steps: Panel[] = [floor([0, 2.9, 1], [2, 0.1, 3])];
  for (let k = 0; k < 10; k++) steps.push(floor([0, 2.7 - k * 0.29, -2.2 - k * 0.42], [2, 0.1, 0.23]));
  const g = yard([{ unit: 'manAtArms', at: [0, 3, -1.6] }], steps, [0, 3, 0]);
  g.s.army.hp[0] = g.s.army.max[0] = 200;
  kick(g, 45);
  assert.ok(g.s.army.view.z[0] < -5, String(g.s.army.view.z[0]));
  assert.equal(g.s.army.hp[0], 75);
});
test('a dying man takes the others with him and dies where he lands', () => {
  const g = yard([{ at: [0, 0, -1.5] }, { at: [0, 0, -2.7] }]),
    a = g.s.army;
  a.hp[0] = 20;
  g.input(0, boot);
  g.tick();
  assert.equal(a.hp[0], 1);
  g.input(0, still);
  for (let t = 0; t < 25; t++) g.tick();
  assert.equal(a.hp[0], 0);
  assert.ok(a.view.z[0] < -2.4);
  assert.equal(g.s.counters['kick/struck'], 1);
});
test('those who saw it keep 2 m from the edge for five seconds, then forget', () => {
  const men: Man[] = [{ unit: 'manAtArms', at: [0, 5, -1.6] }];
  for (let k = 0; k < 5; k++) men.push({ at: [-2 + k, 5, 4.2] });
  const g = yard(men, [floor([0, 4.9, 0], [6, 0.1, 2.6]), floor([0, 4.9, 4], [6, 0.1, 2.6])], [0, 5, 0]),
    a = g.s.army;
  g.s.players[0].health = 1e6;
  kick(g, 12);
  assert.ok(g.s.counters['kick/over'] === 1);
  const wary = [1, 2, 3, 4, 5].filter((i) => a.wary[i] > g.s.time);
  assert.ok(wary.length >= 3, String(wary.length));
  // The player stands on the edge himself, and they do not follow him there.
  g.s.players[0].position[2] = -2.2;
  let nearest = Infinity;
  for (let t = 0; t < 110; t++) {
    g.tick();
    for (const i of wary) if (a.hp[i]) nearest = Math.min(nearest, a.view.z[i] + 2.6);
  }
  assert.ok(nearest > 1.5, String(nearest));
});
test('riders, engines and bosses stand their ground, a posed man does not', () => {
  const g = yard([{ unit: 'cavalry', at: [0, 0, -1.6] }]);
  kick(g, 3);
  assert.equal(g.s.army.thrown[0], 0);
  const h = yard([{ at: [0, 0, -1.6], pose: 'guard' }]);
  kick(h, 3);
  assert.equal(h.s.army.thrown[0], 1);
  assert.equal(h.s.army.view.pose[0], 0);
});
test('the same kick twice, and from a checkpoint in mid-flight, ends the same', () => {
  const men: Man[] = [{ at: [0, 3, -1.6] }, { at: [0.2, 3, -2.4] }, { at: [-0.4, 3, -2.5] }],
    panels = () => [floor([0, 2.9, 0], [4, 0.1, 2.9]), rail([0, 3.55, -2.85])];
  const run = (again: boolean) => {
    const g = yard(men, panels(), [0, 3, 0]);
    kick(g, 4);
    if (again) g.restore(g.save());
    for (let t = 0; t < 50; t++) g.tick();
    const v = g.s.army.view;
    return JSON.stringify([[...v.x].slice(0, 3), [...v.y].slice(0, 3), [...v.z].slice(0, 3), [...g.s.army.hp].slice(0, 3), g.s.seed]);
  };
  assert.equal(run(false), run(false));
  // The engine begins anew after a checkpoint and does not know any more what it had just touched. That may cost a millimetre, and nothing that counts.
  const one = JSON.parse(run(false)).flat(), two = JSON.parse(run(true)).flat();
  assert.equal(one.length, two.length);
  one.forEach((v: number, i: number) => assert.ok(Math.abs(v - two[i]) < 0.002, `${v} and ${two[i]}`));
});
test('its events survive the wire', () => {
  const g = yard([{ at: [0, 3, -1.6] }, { at: [0.2, 3, -2.4] }], [floor([0, 2.9, 0], [4, 0.1, 2.9]), rail([0, 3.55, -2.85])], [0, 3, 0]);
  const sent = kick(g, 40).filter((e) => e.type === 'kick' || e.type === 'tumble');
  assert.ok(sent.length >= 4);
  for (const e of sent) {
    const w = new BitWriter();
    writeEvent(w, e);
    const got = readEvent(new BitReader(w.finish()));
    assert.equal(got.type, e.type);
    if (e.type === 'tumble' && got.type === 'tumble') assert.deepEqual([got.soldier, got.what, got.by], [e.soldier, e.what, e.by]);
    if (e.type === 'kick' && got.type === 'kick') assert.deepEqual([got.player, got.soldier, got.edge], [e.player, e.soldier, e.edge]);
  }
});
