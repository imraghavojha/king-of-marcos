import assert from 'node:assert/strict';
import test from 'node:test';
import type { Action, MissionContext } from '../../src/sim/mission.ts';
import { alarm, direction, kitchen, leadOut, leave, STAIR_DOOR } from '../../content/missions/01-quiet-hours/guide.ts';
import { lines } from '../../content/missions/01-quiet-hours/lines.ts';

for (const crew of [1, 4]) test('one kitchen call after the dogs stop, crew ' + crew, () => {
  const actions: Action[] = [];
  let upstairs = false;
  const c = { players: Array(crew), inside: () => upstairs, tick: 500, counters: {}, act: (a: Action) => actions.push(a),
    g: { s: { told: [{ id: 'moment/dogs', at: 460 }] } } };
  const ctx = c as unknown as MissionContext;
  assert.equal(kitchen(ctx), false);
  upstairs = true;
  assert.equal(kitchen(ctx), false);
  c.tick = 520;
  assert.equal(kitchen(ctx), true);
  assert.deepEqual(actions, [{ ...(crew === 1 ? lines.mate1 : lines.dogs), must: true }]);
  assert.deepEqual(direction(ctx, lines.gallery), []);
  c.tick += 180;
  assert.equal(kitchen(ctx), false);
  assert.equal(direction(ctx, lines.gallery).length, 1);
  c.tick += 180;
  assert.deepEqual(direction(ctx, lines.gallery), []);
});

test('the walk ends once, after the turn into the stair and clear of the monitor', () => {
  const actions: Action[] = [];
  let at = [3536.98, -25.36, -274.02];
  const c = { tick: 1500, elapsed: 50, counters: {}, act: (a: Action) => actions.push(a),
    near: ([x, , z]: number[], r: number) => Math.hypot(x - at[0], z - at[2]) < r,
    players: [], person: () => undefined } as unknown as MissionContext;
  leadOut(c);
  assert.deepEqual(actions, []);
  at = [...STAIR_DOOR];
  leadOut(c);
  leadOut(c);
  assert.deepEqual(actions, [{ pace: 'run' }]);
});

test('the mechanic calls once from the bonnet and the starter keeps carrying after another wrong turn', () => {
  const actions: Action[] = [];
  const c = { tick: 450, counters: {}, act: (a: Action) => actions.push(a) };
  const ctx = c as unknown as MissionContext;
  alarm(ctx, true);
  c.tick += 149;
  alarm(ctx, false);
  assert.deepEqual(actions, []);
  c.tick++;
  alarm(ctx, false);
  const crank = { signal: 'truck/cranks' };
  assert.deepEqual(actions, [{ ...lines.idleTruck, must: true }, crank]);
  c.tick += 12 * 30;
  alarm(ctx, false);
  alarm(ctx, true);
  c.tick += 5 * 30;
  alarm(ctx, false);
  assert.deepEqual(actions.slice(2), [crank, crank]);
});

for (const crew of [1, 4]) test('the guide waits inside the lit arch until a player reaches the opening, crew ' + crew, () => {
  const actions: Action[] = [], who = crew === 1 ? 'mate' : 'runner0';
  const players = Array.from({ length: crew }, (_, id) => ({ id, health: 100, position: [3561.5, -31.72, -285.5] }));
  const c = {
    tick: 3300, players, counters: { 'lead/home/step': 8, 'lead/home/since': 3270 },
    person: (id: string) => id === who ? { position: [3564.5, -31.3, -283.5] } : undefined,
    g: { s: { errands: {}, army: { view: { count: 0 } } }, world: { covered: () => false } },
    posture: () => 'stand', act: (a: Action) => actions.push(a),
  } as unknown as MissionContext;
  leave(c);
  assert.ok(!actions.some(a => 'person' in a));
  players[crew - 1].position = [3564.2, -31.3, -282.7];
  leave(c);
  assert.ok(actions.some(a => 'person' in a && a.person === who && 'to' in a));
});

test('the guide waits beyond the first yard exit instead of coming back through the player', () => {
  const actions: Action[] = [], who = 'mate';
  const p = [3545.19, -31.86, -283.81], q = [3549, -31.94, -286.8];
  const c = {
    tick: 600, players: [{ id: 0, health: 100, position: p }],
    counters: { 'lead/home/step': 7, 'lead/home/since': 90, 'lead/home/seen': 120, 'lead/home/x': p[0], 'lead/home/z': p[2] },
    person: () => ({ id: who, position: q }), posture: () => 'stand',
    g: { s: { errands: {}, army: { view: { count: 0 } } }, world: { covered: () => true } },
    act: (a: Action) => actions.push(a),
  } as unknown as MissionContext;
  leave(c);
  assert.ok(!actions.some(a => 'to' in a && Array.isArray(a.to) && typeof a.to[0] === "number" && a.to[0] <= p[0]), 'returned into the doorway');
});

test('the horn does not send the patrol upstairs before anyone reaches the yard', async () => {
  const { default: m } = await import('../../content/missions/01-quiet-hours/index.ts');
  const run = m.acts!.find(a => a.id === 'run')!;
  const joins = (a: Action) => 'group' in a && a.group === 'lanterns' && 'pose' in a && a.pose === 'join';
  assert.ok(!run.arrive?.some(joins));
  const pursuit = run.beats!.find(b => Array.isArray(b.actions) && b.actions.some(joins));
  assert.ok(pursuit?.when);
  let roof = true;
  const c = { elapsed: 90, big: '', players: [{ health: 100, position: [3545.19, -31.86, -283.81] }],
    g: { world: { ray: () => roof ? 1 : -1 } } } as unknown as MissionContext;
  assert.equal(pursuit.when(c), false);
  roof = false;
  assert.equal(pursuit.when(c), true);
});
