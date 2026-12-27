import test from 'node:test';
import assert from 'node:assert/strict';
import { lead } from '../../content/missions/01-quiet-hours/guide.ts';
import { lines } from '../../content/missions/01-quiet-hours/lines.ts';
import type { Action, MissionContext } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// The guide is coming back for the player. Their destination is 40 m ahead of the guide.
function call(position: Vec3, counters: Record<string, number> = {}, calls = [lines.onward, lines.here2]) {
  const actions: Action[] = [];
  const c = {
    tick: 301, counters: { 'lead/back/fetch': 1, ...counters },
    person: () => ({ position: [0, 0, 0] }), players: [{ health: 100, position }],
    g: { s: { army: { view: { count: 0 } } } }, act: (a: Action) => actions.push(a),
  };
  lead(c as unknown as MissionContext, 'mate', [[40, 0, 0]], calls, 'back');
  return actions.filter((a) => 'line' in a);
}

test('the roommate leaves eight seconds after either guide has called, including across a change of route', () => {
  for (const key of ['ahead/said', 'lead/lastCall']) {
    assert.deepEqual(call([-7, 0, 0], { [key]: 62 }), []);
    assert.deepEqual(call([-7, 0, 0], { [key]: 61 }), [lines.here2]);
  }
  assert.deepEqual(call([-7, 0, 0], { 'lead/lastCall': 20, 'ahead/said': 81 }, [lines.here2, lines.onward]), []);
});

test('the long encouragement is reserved for a real gap of more than twelve metres', () => {
  assert.deepEqual(call([-12, 0, 0]), []);
  assert.deepEqual(call([-12.01, 0, 0]), [lines.onward]);
  assert.deepEqual(call([-11, 1, 0]), []);
  assert.deepEqual(call([-14, 3, 0]), []);
  assert.deepEqual(call([0, 0, 14]), []);
  assert.deepEqual(call([14, 0, 0]), []);
  assert.deepEqual(call([-30, 0, 0]), []);
  assert.deepEqual(call([-15, 0, 0], {}, [lines.clubhouse]), []);
  assert.deepEqual(call([-15, 0, 0], { 'lead/back/said': 302 }), []);
});
