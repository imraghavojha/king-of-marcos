import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B } from '../../src/shared/types.ts';
import { arena, building, wall } from '../sim/arenas.ts';
import { Evening, LINES } from './friends.ts';

const DOORWAY = [building(wall([-1.45, 1.5, 0], [1, 1.5, 0.15], { health: 1e9 }), wall([1.45, 1.5, 0], [1, 1.5, 0.15], { health: 1e9 }))];
/** One friend sprints from z = 4 at the place where the other one stands, or comes from. */
async function meet(ping: 80 | 150, other: 'away' | 'stands' | 'comes', doorway = false) {
  const e = new Evening({ ...LINES[ping], loss: 0 }, 6, { mission: arena({}), ...(doorway && { buildings: DOORWAY }) });
  const felt = [0, 0];
  let nearest = 9;
  try {
    await e.arrive('arena'); await e.arrive();
    for (const f of e.friends) f.hand = () => ({});
    const [p, q] = e.game.s.players;
    p.position = [0, 0, 4]; q.position = [other === 'away' ? 9 : 0, 0, other === 'comes' ? -4 : 0];
    await e.run(1.2);
    for (const f of e.friends) { f.pulls.length = 0; f.heardAll = (events) => { for (const x of events) if (x.type === 'body' && x.player && x.what === 'shove' && x.who === f.n) felt[f.n]++; }; }
    const tick = e.game.tick.bind(e.game);
    e.game.tick = () => { const r = tick(); nearest = Math.min(nearest, Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2])); return r; };
    e.friends[0].hand = () => ({ moveY: 1, buttons: B.sprint });
    if (other === 'comes') e.friends[1].hand = () => ({ moveY: 1, yaw: Math.PI, buttons: B.sprint });
    await e.run(1.6);
    return { felt, nearest, way: 4 - p.position[2], pulls: e.friends.flatMap((f) => f.pulls.map((x) => x.metres)) };
  } finally { e.time.restore(); }
}

// Red without brush() in src/shared/movement.ts: they run through each other, 3 cm from middle to middle.
test('two friends who run at each other meet with their shoulders, both feel it, and nobody loses his way by it', async () => {
  for (const ping of [80, 150] as const) {
    const alone = await meet(ping, 'away');
    for (const other of ['stands', 'comes'] as const) {
      const { felt, nearest, way, pulls } = await meet(ping, other), name = `${ping} ms, he ${other}`;
      assert.ok(nearest > 0.42 && nearest < 0.6, `${name}: ${nearest.toFixed(2)} m from middle to middle`);
      assert.deepEqual(felt, [1, 1], name);
      assert.ok(way > alone.way - 0.1, `${name}: ${way.toFixed(2)} m, alone ${alone.way.toFixed(2)}`);
      assert.ok(pulls.every((m) => m < 0.15), `${name}: pulled ${pulls.map((m) => m.toFixed(2))}`);
    }
  }
});
test('a friend in a doorway stops nobody', async () => {
  const alone = await meet(80, 'away', true);
  for (const other of ['stands', 'comes'] as const) {
    const { felt, way } = await meet(80, other, true);
    assert.ok(way > alone.way * 0.9, `he ${other}: ${way.toFixed(2)} m, alone ${alone.way.toFixed(2)}`);
    assert.deepEqual(felt, [1, 1]);
  }
});
