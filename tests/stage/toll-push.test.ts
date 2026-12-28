import assert from 'node:assert/strict';
import test from 'node:test';
import type { Mission } from '../../src/sim/mission.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { Frame, type Note } from '../../src/client/stage/score.ts';
import { board } from '../../src/client/stage/missions/toll-board.ts';
import { pushers } from '../../src/client/stage/missions/toll-push.ts';

const roles = ['neighbour', 'student', 'owner', 'roommate'];
const at = (x: number, y: number, z: number): Vec3 => [x, y, z];

for (const starts of [17, 39, 64, 130]) {
  test('the helpers retrace their way through the doors when the engine catches at step ' + starts, () => {
    let last = new Map<string, Note>();
    const cues = new Map([['stall/all', 0], ['stall/walt', -360]]);
    for (let tick = -360; tick <= starts + 76; tick++) {
      if (tick === starts) cues.set('stall/starts', tick);
      const frame = new Frame({ objectives: [] } as unknown as Mission, { tick } as Snapshot, cues, 'stall', 0);
      pushers(frame, at, roles);
      const now = new Map(frame.notes.map((n) => [n.key, n]));
      if (starts === 130 && tick === 129) assert.equal(frame.notes.filter((n) => n.pose === 'push').length, 5);
      for (const n of frame.notes) {
        for (const other of frame.notes) if (n.key < other.key) {
          assert.ok(Math.hypot(n.position[0] - other.position[0], n.position[2] - other.position[2]) > 0.6, 'helpers overlapped at ' + tick);
        }
        const prev = last.get(n.key), [x, y, z] = n.position;
        if (!prev) assert.ok(Math.abs(x) < 0.6 && z < 1.2 && tick <= starts, n.key + ' appeared outside');
        else assert.ok(Math.hypot(x - prev.position[0], y - prev.position[1], z - prev.position[2]) < 0.12, n.key + ' jumped at ' + tick);
        if (n.ground) assert.ok(Math.abs(x) > 1.36 || z > 2.95, n.key + ' cut through a corner');
      }
      for (const n of last.values()) if (!now.has(n.key)) assert.ok(Math.abs(n.position[0]) < 0.6 && n.position[2] < 1.2);
      last = now;
    }
    assert.equal(last.size, 0);
  });
}

test('when the passengers get out before Walt he keeps steering', () => {
  const cues = new Map([['stall/all', 0], ['stall/walt', 30]]);
  const frame = new Frame({ objectives: [] } as unknown as Mission, { tick: 110 } as Snapshot, cues, 'stall', 0);
  pushers(frame, at, roles);
  // The two from the back seat first, then the two before them: the same who sat there.
  assert.deepEqual(frame.notes.map((n) => [n.key, n.role]), [2, 3, 0, 1].map((i) => ['held' + i, roles[i]]));
  assert.ok(frame.notes.every((n) => n.pose === 'push'));
});

test('whoever pushes is one of the eight in the cars, before, meanwhile and after: nobody comes out of nothing', () => {
  const eight = Array.from({ length: 8 }, (_, i) => roles[i % 4]), lot = (x0: number) => (x: number, y: number, z: number): Vec3 => [x0 + x, -29 + y, -386 + z], first = lot(2411), other = lot(2403);
  const cues = new Map([['stall/all', 0], ['stall/walt', -360]]);
  let last = new Map<string, Note>();
  for (let tick = -30; tick <= 200; tick++) {
    if (tick === 90) cues.set('stall/starts', tick);
    const frame = new Frame({ objectives: [] } as unknown as Mission, { tick } as Snapshot, cues, 'stall', 0);
    board(frame, eight, 60, [{ at: first, full: false, near: true }, { at: other, full: false, near: true }], pushers(frame, first, eight));
    const now = new Map(frame.notes.filter((n) => n.key.startsWith('held')).map((n) => [n.key, n]));
    assert.equal(now.size, 8, 'at ' + tick);
    for (const [key, n] of now) { const was = last.get(key)?.position; if (was) assert.ok(Math.hypot(...n.position.map((x, k) => x - was[k])) < 0.2, `${key} jumped at ${tick}: ${was} to ${n.position}`); }
    last = now;
  }
});
