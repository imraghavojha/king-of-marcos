// Men stand in the way of a player. The room and his own machine have to know the same men, or he runs through one of them at home and is pulled back.
// A packet names only those whose way has changed: whoever stood still, or marched on evenly, was not there for his own machine at all.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arena } from '../sim/arenas.ts';
import { spawn } from '../../src/sim/army.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Evening, LINES } from './friends.ts';

/** He runs straight ahead for four seconds. `men`: where they stand, whatever happens. */
async function runs(ping: 80 | 150, men: Vec3[]) {
  const e = new Evening(LINES[ping], 3, { mission: arena({ start: [0, 0, 8] } as never) });
  try {
    const f = await e.arrive('arena');
    f.hand = () => ({});
    const g = e.game, a = g.s.army, from = a.view.count;
    for (const m of men) spawn(g, { unit: 'levy', at: m, passive: true } as never);
    const tick = g.tick.bind(g);
    g.tick = () => { const out = tick(); men.forEach((m, i) => { a.view.x[from + i] = m[0]; a.view.y[from + i] = 0; a.view.z[from + i] = m[2]; }); return out; };
    await e.run(2);
    f.pulls.length = 0;
    f.hand = () => ({ moveY: 1 });
    await e.run(4);
    return { pulls: f.pulls.map((p) => `${p.metres.toFixed(2)} m ${p.why} at ${p.at}`), worst: Math.max(0, ...f.pulls.map((p) => p.metres)), z: g.s.players[0].position[2] };
  } finally { e.time.restore(); }
}
for (const ping of [80, 150] as const) {
  test(`at ${ping} ms he runs past men who stand in his way, and nothing pulls him back`, async () => {
    const r = await runs(ping, [-0.25, 0.3, -0.35, 0.2].map((x, i) => [x, 0, 5 - i * 3] as Vec3));
    assert.ok(r.z < -1, `he came to ${r.z}`);
    assert.ok(r.worst < 0.2, r.pulls.join('\n'));
  });
}
