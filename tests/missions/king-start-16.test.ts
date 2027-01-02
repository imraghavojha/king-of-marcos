// Mission 16: whoever begins at `king` stood in the middle of the foyer, and the lens behind him hung beside the open leaf of the front door:
// its edge was a white line from top to bottom of the picture.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('whoever begins at the king stands so far in the hall that the lens is clear of the front door', async () => {
  const s = new Session({ mission: '16-first-day', players: [{ id: 0, character: 'raghav', name: '' }], seed: 1, act: 'king' }, (await levelFor('16-first-day'))()), g = s.game, p = g.s.players[0];
  const [x, y, z] = p.position, back = [Math.sin(p.yaw), Math.cos(p.yaw)];
  // The leaf that is shut, in the wall behind him. The other one stands open into the hall, as long as this one is wide.
  const doors = g.world.boxes.flatMap((b) => { const q = b?.panel; return q && q.kind === 'window' && q.half[1] > 1 && Math.hypot(q.center[0] - x, q.center[2] - z) < 7 && Math.abs(q.center[1] - y - 1.2) < 0.3 ? [q] : []; });
  assert.equal(doors.length, 1, 'the front door');
  const far = (doors[0].center[0] - x) * back[0] + (doors[0].center[2] - z) * back[1] - 2 * doors[0].half[0];
  // The lens hangs 3.1 m behind him, and a little of the air before it belongs to it.
  assert.ok(far > 3.6, `the open leaf ends ${far.toFixed(2)} m behind him`);
  assert.equal(g.runtime.id, 'king');
});
