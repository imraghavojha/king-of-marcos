import assert from 'node:assert/strict';
import test from 'node:test';
import { LATE, onMast, pieces, SINKS } from '../../content/missions/10-epiphany/mast.ts';
import { moment, TIMES } from '../../content/missions/10-epiphany/moment.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Seed 1 on the roof. At the old deadline he was still running uphill
// at 2.68 m/s, 22 metres from the far end of the truss.
test('the tip waits for a runner on the final uphill stretch and releases when he reaches it', async () => {
  const mission = '10-epiphany', level = await levelFor(mission);
  const g = new Session({ mission, act: 'star', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
  const c = g.runtime, w = g.world.course!, p = g.s.players[0];
  c.counters['mo/go'] = 40;
  const start = c.counters['mo/go'] + Math.round(TIMES.hits * 30);
  for (const piece of pieces) w.state.starts[w.piece(piece.id)] = start;
  // The three jolts have already landed before this stretch. The runner
  // is back on his feet when he reaches the final incline.
  SINKS.forEach((t, i) => { c.counters['mo/jolt' + i] = start + Math.round((t + 0.2) * 30); });
  p.stance = 'stand';
  function at(seconds: number, distance: number) {
    w.now = g.s.time = start + Math.round(seconds * 30);
    p.position = onMast(w, g.s.time, distance);
    p.velocity = [0, 0, 2.68];
    moment(c);
  }
  at(LATE, 37);
  assert.equal(c.counters['mo/dive'], undefined);
  at(LATE + 4, 48);
  assert.equal(c.counters['mo/dive'], undefined);
  at(LATE + 5.5, 52);
  assert.equal(c.counters['mo/dive'], g.s.time);
});
