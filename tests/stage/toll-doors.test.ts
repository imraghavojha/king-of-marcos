import assert from 'node:assert/strict';
import test from 'node:test';
import type { Mission } from '../../src/sim/mission.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { board } from '../../src/client/stage/missions/toll-board.ts';
import { pushers } from '../../src/client/stage/missions/toll-push.ts';

const roles = Array(8).fill('neighbour');
const at = (x: number, y: number, z: number): Vec3 => [2411 + x, -29 + y, -386 + z];
function picture(tick: number, cues = new Map<string, number>()) {
  const f = new Frame({ objectives: [] } as unknown as Mission, { tick, vehicles: [{ id: 7 }, { id: 14 }, { id: 29 }] } as Snapshot, cues, 'fare', 0);
  const doors = new Set<string>();
  f.holdDoor = (id, door) => { doors.add(id + '/' + door); };
  return { f, doors };
}

test('the eight enter through their own doors and let go once seated', () => {
  const opened = new Set<string>();
  for (let tick = 0; tick < 540; tick++) {
    const { f, doors } = picture(tick);
    board(f, roles, tick / 30, [{ at, full: false, near: true }, { at, full: false, near: true }]);
    for (const door of doors) opened.add(door);
    for (const n of f.notes) if (!n.ground && n.pose === 'hide') {
      const i = Number(n.key.slice(4));
      assert.ok(doors.has((i < 4 ? '14/' : '29/') + (i % 4 < 2 ? 'doorF' : 'doorR') + (i % 2 ? 'R' : 'L')));
    }
    if (tick === 539) assert.equal(doors.size, 0);
  }
  assert.equal(opened.size, 8);
});

test('the helpers use the same doors to leave and to return', () => {
  const cues = new Map([['stall/all', 0], ['stall/walt', -360]]);
  const leaving = new Set<string>(), returning = new Set<string>();
  for (let tick = 0; tick < 210; tick++) {
    if (tick === 120) cues.set('stall/starts', tick);
    const { f, doors } = picture(tick, cues);
    pushers(f, at, roles);
    for (const door of doors) (tick < 120 ? leaving : returning).add(door);
    if (tick === 119 || tick === 209) assert.equal(doors.size, 0);
  }
  assert.equal(leaving.size, 4);
  assert.deepEqual(returning, leaving);
});
