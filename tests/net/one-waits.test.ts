import assert from 'node:assert/strict';
import test from 'node:test';
import { arena } from '../sim/arenas.ts';
import { Evening } from './friends.ts';

test('one friend’s line is dead for a second: the others’ picture goes on, and only he waits', async () => {
  const e = new Evening({ ping: 80, jitter: 10, loss: 0 }, 1, { mission: arena() });
  try {
    await e.arrive('arena');
    for (let i = 1; i < 3; i++) await e.arrive();
    const [observer, stuck, runner] = e.friends;
    observer.hand = () => ({});
    // Round in a wide circle, never standing.
    for (const f of [stuck, runner]) f.hand = (tick) => ({ moveY: 1, yaw: tick * 0.04 });
    await e.run(6);
    const from = e.time.now + 200;
    for (const wire of (e as unknown as { wires: Map<number, { stalled: number }> }).wires.values()) if ((wire as unknown as { id: number }).id === 2) wire.stalled = from + 1000;
    let tick = -1, at = 0, rest = 0, x = 0, z = 0, moved = 0, still = 0, longest = 0, own = 0, far = 0; const mine = { x: 0, z: 0 };
    observer.drawn = (_, alpha) => {
      const now = e.time.now, s = observer.snapshot!, id = runner.net.playerId, a = observer.previous?.players.find((p) => p.id === id), b = s.players.find((p) => p.id === id);
      if (s.tick !== tick) { tick = s.tick; at = now; }
      rest = Math.max(rest, now - at);
      if (!a || !b) return;
      const X = a.position[0] + (b.position[0] - a.position[0]) * alpha, Z = a.position[2] + (b.position[2] - a.position[2]) * alpha, step = Math.hypot(X - x, Z - z);
      if (moved++) { still = step < 0.005 ? still + 1 : 0; longest = Math.max(longest, still); far = Math.max(far, step); }
      x = X; z = Z;
    };
    // The one whose line is dead sees himself go on all the same.
    stuck.drawn = (p) => { own += Math.hypot(p[0] - mine.x, p[2] - mine.z) > 0.005 ? 1 : 0; mine.x = p[0]; mine.z = p[2]; };
    await e.run(3);
    const said = JSON.stringify({ rest, longest, far, own, moved });
    assert.ok(moved > 150 && rest < 80, 'the picture stood still: ' + said);
    assert.ok(longest <= 2 && far < 0.2, 'the friend with a good line stopped or jumped: ' + said);
    assert.ok(own > 160, 'he could not move himself: ' + said);
  } finally { e.end(); }
});
