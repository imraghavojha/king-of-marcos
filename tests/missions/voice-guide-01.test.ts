import test from 'node:test';
import assert from 'node:assert/strict';
import { back, guide } from '../../content/missions/01-quiet-hours/guide.ts';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { Turns } from '../../src/client/core/turns.ts';
import type { Action, Mission, MissionContext } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// The neighbour has been waiting in the hall. What can be said from here?
function call(position: Vec3, counters: Record<string, number> = {}, covered = false, aim?: 'crew' | 'solo' | 'fire' | 'behind', tick = 300) {
  const actions: Action[] = [];
  const c = {
    tick,
    counters: { 'lead/back/step': 0, 'lead/back/since': 60, ...counters },
    person: () => ({ position: [0, 0, 0] }),
    players: [{ id: 0, health: 100, position, yaw: aim === 'behind' ? Math.PI : 0, aiming: aim === 'solo' || aim === 'behind' },
      ...(aim === 'crew' ? [{ id: 1, health: 100, position: [1.9,0,8], yaw: 0, aiming: true }] : [])],
    posture: () => aim === 'fire' ? 'fire' : 'lowered',
    near: () => false,
    g: { world: { covered: () => covered }, s: { errands: { [aim === 'crew' ? 'runner0' : 'mate']: { way: [0,0,0,4,0,0], done: 0 } }, army: { view: { count: 0 } } } },
    act: (a: Action) => actions.push(a),
  };
  back(c as unknown as MissionContext);
  return actions;
}

test('for somebody who does not move the guide leads off three times, then he stops, and never calls', () => {
  const p: Vec3 = [-7, 0, 0];
  assert.deepEqual(call(p, { 'lead/back/since': 61 }), []);
  // Each waited for the other: he used to stop beside them the first time already.
  for (const rounds of [0, 2]) assert.ok(call(p, { 'lead/back/rounds': rounds }).every((a) => 'to' in a && !('line' in a)));
  assert.deepEqual(call(p, { 'lead/back/rounds': 3 }), [{ person: 'mate', mode: 'wait' }]);
});

test('the guide stops a running errand at either player’s firing lane, even between escort updates', () => {
  const p: Vec3 = [1.9, 0, 8];
  for (const aim of ['solo', 'fire', 'crew'] as const) {
    assert.deepEqual(call(aim === 'crew' ? [-7,0,0] : p, {}, false, aim, 301), [{ person: aim === 'crew' ? 'runner0' : 'mate', mode: 'wait' }]);
  }
  assert.ok(call(p, {}, false, 'behind').some(a => 'to' in a));
});

test('collecting cables does not announce a closed pool deck from inside the clubhouse', () => {
  const armed = (mission as Mission).acts!.find(q => q.id === 'armed')!;
  const shut = armed.beats?.find(t => t.id === 'shut/pool');
  assert.ok(shut);
  assert.ok(shut.actions.some(a => 'encounter' in a));
  assert.ok(!shut.actions.some(a => 'line' in a));
  assert.deepEqual(armed.nudge!({ used: () => false, near: () => ({}) } as unknown as MissionContext), []);
});

test('a fetch behind a wall, upstairs or too far away starts without a disembodied voice', () => {
  for (const actions of [call([-7, 0, 0], {}, true), call([-7, 3, 0]), call([-30, 0, 0])]) {
    assert.deepEqual(
      actions.filter((a) => 'line' in a),
      []
    );
    assert.ok(actions.some((a) => 'to' in a && 'person' in a));
  }
});

test('a visible guide still leaves six seconds between landmark directions', () => {
  const actions: Action[] = [];
  const c = {
    tick: 300, counters: { 'lead/back/step': 1, 'lead/back/since': 295, 'lead/lastCall': 121 },
    person: () => ({ position: [3508, -31.9, -366] }),
    players: [{ id: 0, health: 100, position: [3513, -31.9, -366], yaw: Math.PI / 2 }],
    posture: () => 'lowered',
    g: { world: { covered: () => false }, s: { errands: {}, army: { view: { count: 0 } } } },
    act: (a: Action) => actions.push(a),
  };
  back(c as unknown as MissionContext);
  assert.equal(actions.filter(a => 'line' in a).length, 0);
  c.counters['lead/lastCall'] = 120;
  back(c as unknown as MissionContext);
  assert.equal(actions.filter(a => 'line' in a).length, 1);
});

test('a phone call cannot talk over a turn or follow the player round it', () => {
  const t = new Turns();
  const guide = { type: 'line', speaker: 'mate', must: true, id: 'Take the lit doorway.' } as const;
  const phone = { type: 'line', speaker: 'phone', id: 'Hello?' } as const;
  const mission = '01-quiet-hours',
    acts = new Set<string>();
  assert.deepEqual(t.pass([phone, guide], 7, mission, acts), [guide]);
  assert.deepEqual(t.pass([phone], 7.5, mission, acts), []);
  assert.deepEqual(t.pass([], 9.99, mission, acts), []);
});

for (const crew of [1, 4]) test('a guide who comes back to the deck keeps going west with the neighbours, crew ' + crew, () => {
  const who = crew === 1 ? 'mate' : 'runner0';
  for (const [x, z] of [[3586, -345], [3576, -341], [3571, -337], [3564, -340]]) {
    const actions: Action[] = [];
    const c = {
      tick: 1800, elapsed: 60, counters: { 'flow/yard': 300 },
      person: () => ({ position: [x, -32, z + 1] }),
      players: Array.from({ length: crew }, (_, id) => ({ id, health: 100, vehicle: null, position: [x, -32, z] })),
      posture: () => 'lowered', used: () => false, near: () => false,
      g: { world: { covered: () => false }, s: { errands: {}, army: { view: { count: 0 } } } },
      act: (a: Action) => actions.push(a),
    } as unknown as MissionContext;
    guide(c);
    const first = actions.find(a => 'person' in a && a.person === who);
    assert.ok(first && 'to' in first && Array.isArray(first.to) && typeof first.to[0] === 'number' && first.to[0] < x, JSON.stringify({ x, z, first }));
  }
});

test('fourteen metres ahead and in sight he stays and beckons, and coming back he comes only as far as he sees them', () => {
  const p: Vec3 = [-14, 0, 1.4], runs = (a: Action[]) => (a as { to?: Vec3 }[]).some(({ to }) => !!to && Math.hypot(to[0] - p[0], to[2] - p[2]) < 1);
  assert.ok(!runs(call(p, { 'lead/back/since': 290 })));
  assert.ok(runs(call(p, { 'lead/back/since': 290 }, true)) || runs(call(p, { 'lead/back/since': 290, 'lead/back/seen': 200 }, true)));
  // Called back by a corner between them: from here he sees them again, and goes no nearer.
  const near: Vec3 = [-9, 0, 0.9];
  assert.ok(call(near, { 'lead/back/since': 290, 'lead/back/fetch': 2 }).every((q) => (q as { to?: Vec3 }).to?.[0] !== near[0]));
});
