import assert from 'node:assert/strict';
import test from 'node:test';
import type { Action, MissionContext } from '../../src/sim/mission.ts';
import camp from '../../content/missions/03-dine-in/index.ts';
import { lines as dinner } from '../../content/missions/03-dine-in/lines.ts';
import { roundBack } from '../../content/missions/03-dine-in/kitchen.ts';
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

test('lingering at the slip reveals where the key is, unless a friend has already found out', () => {
  const beat = lake.acts!.find(a => a.id === 'coats')!.beats!.find(b => b.id === 'word/idleHall')!;
  for (const reason of ['waiting', 'boat/key', 'say/sign', 'hotel']) {
    const actions: Action[] = [], counters: Record<string, number> = {};
    const c = {
      id: 'coats', big: '', counters, act: (a: Action) => actions.push(a),
      inside: (area: string) => area === 'slip' || area === reason,
      g: { s: { counters, acts: { crew: { spoke: 0 } } } },
    } as unknown as MissionContext;
    if (reason === 'boat/key' || reason === 'say/sign') counters[reason] = 0;
    for (const tick of [0, 239, 240, 241, 500]) {
      Object.assign(c, { tick });
      beat.when(c);
      assert.deepEqual(actions, reason === 'waiting' && tick >= 240 ? [shore.idleHall] : []);
    }
  }
});

test('after the porch the marshal sends stragglers to the kitchen and never back to the sign', () => {
  const counters: Record<string, number> = {};
  const c = { id: 'among', piece: () => -1, tick: 900, counters, g: { s: { counters } } } as unknown as MissionContext;
  const nudge = camp.acts!.find(a => a.id === 'among')!.nudge!;
  assert.deepEqual(nudge(c), [dinner.idleCamp]);
  counters['door/told'] = 880;
  assert.deepEqual(nudge(c), []);
  Object.assign(c, { tick: 1200 });
  assert.deepEqual(nudge(c), [dinner.helpFront]);
  assert.deepEqual(nudge(c), []);
  assert.deepEqual(roundBack(c), []);
  Object.assign(c, { tick: 1500 });
  counters.rude = 1500;
  assert.deepEqual(nudge(c), [dinner.rude]);
});
