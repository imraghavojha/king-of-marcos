import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button } from '../../src/shared/types.ts';
import { arena } from '../sim/arenas.ts';
import { Evening, LINES } from './friends.ts';

test('use beside a pickup starts the walk before the answer, including when earlier steps are replayed', async () => {
  const e = new Evening(LINES[150], 6, { mission: arena({ setup: [{ vehicle: 'pickup', at: [2.2, 0, 0], yaw: 0 }] as never }) });
  try {
    const f = await e.arrive('arena');
    f.hand = () => ({});
    await e.run(2);
    const me = () => f.mirror.predictor.current!;
    assert.equal(me().use, 'drive');
    const start = [...me().position];
    f.pulls.length = f.steps = 0;
    f.hand = t => ({ buttons: t < 3 ? Button.use : 0 });
    await e.run(1 / 30);
    assert.deepEqual(me().boards, { car: 0, side: -1, fore: -0.625 }, 'route on the press');
    await e.run(2 / 30);
    assert.ok(me().position[0] > start[0] && me().position[2] > start[2], 'moving before the answer');
    assert.equal(e.game.s.players[0].boards, undefined);
    await e.run(1.5);
    assert.equal(e.game.s.players[0].vehicle, 0);
    assert.equal(me().vehicle, 0);
    assert.deepEqual(f.pulls.filter(p => p.why !== 'getting in or out' && p.metres > 0.1), []);
  } finally { e.time.restore(); }
});
test('over the side of a boat on a slow line: his own machine takes the same steps, and nothing pulls him back', async () => {
  const e = new Evening(LINES[150], 6, { mission: arena({ setup: [{ vehicle: 'glassBoat', at: [2.9, 0, 0], yaw: 0 }] as never }) });
  try {
    const f = await e.arrive('arena');
    f.hand = () => ({});
    await e.run(2);
    const me = () => f.mirror.predictor.current!;
    assert.equal(me().use, 'drive');
    f.pulls.length = f.steps = 0;
    f.hand = t => ({ buttons: t < 3 ? Button.use : 0 });
    await e.run(1 / 30);
    assert.equal(me().boards?.side, -1, 'route on the press');
    let climbs = 0;
    for (let k = 0; k < 90 && e.game.s.players[0].vehicle === null; k++) { await e.run(1 / 30); if (me().motion?.action === 'climb') climbs++; }
    await e.run(0.5);
    assert.equal(e.game.s.players[0].vehicle, 0);
    assert.equal(me().vehicle, 0);
    assert.ok(climbs > 10, `${climbs} steps over the side on his own machine`);
    assert.deepEqual(f.pulls.filter(p => p.why !== 'getting in or out' && p.metres > 0.1), []);
  } finally { e.time.restore(); }
});
