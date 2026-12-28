import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/12-quiet-floor/index.ts';
import type { Act, MissionContext } from '../../src/sim/mission.ts';

for (const [act, beat] of [['candles', 'door/quad'], ['dark', 'dark/stair']]) {
  test('the first direction in ' + act + ' waits for a lagging player and does not repeat', () => {
    const phase: Act = mission.acts!.find(a => a.id === act)!;
    const call = phase.beats!.find(b => b.id === beat)!;
    const counters = { 'said/chain': 100, 'said/blind': 401 };
    let near = false;
    const c = { counters, g: { s: { counters } }, tick: 470, elapsed: 15, near: () => near } as unknown as MissionContext;
    near = true;
    assert.equal(call.when(c), false);
    Object.assign(c, { tick: 900, elapsed: 30 });
    near = false;
    assert.equal(call.when(c), false);
    near = true;
    assert.ok(call.when(c));
    assert.deepEqual(phase.nudge!(c), []);
  });
}
