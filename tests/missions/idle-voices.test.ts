import assert from 'node:assert/strict';
import test from 'node:test';
import type { Action, MissionContext } from '../../src/sim/mission.ts';
import lake from '../../content/missions/05-still-water/index.ts';
import gym from '../../content/missions/15-open-gym/index.ts';
import { lines as shore } from '../../content/missions/05-still-water/lines.ts';
import { lines as courts } from '../../content/missions/15-open-gym/lines.ts';

for (const [mission, line, seconds] of [[lake, shore.idleShore, 14], [gym, courts.idleStreet, 25]] as const) {
  test(mission.id + ' gives the player still at the start a direction once, before the first idle timer', () => {
    const actions: Action[] = [], counters = {};
    const c = {
      id: mission.acts![0].id, big: '', elapsed: seconds, tick: 30 * seconds, counters,
      near: () => ({}), act: (a: Action) => actions.push(a), g: { s: { counters, acts: { crew: { spoke: 0 } } } }
    } as unknown as MissionContext;
    const opening = mission.acts![0];
    const beat = opening.beats!.find(b => b.id === (mission === lake ? 'word/idleShore' : 'word/idleStreet'))!;
    beat.when(c);
    assert.deepEqual(actions, [line]);
    Object.assign(c, { elapsed: 65, tick: 1950 });
    opening.nudge!(c);
    assert.deepEqual(actions, [line]);
  });
}
