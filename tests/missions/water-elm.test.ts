import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Build 3, act after: a man on the elm jumped 2.7 m, eight metres from a player. A blast had thrown him off, and the next tick put him back up.
test('whoever is torn off the elm is not put back up into it, and the others hold on', async () => {
  const mission = '07-high-water', s = new Session({ mission, act: 'water', seed: 1, players: [{ id: 0, character: 'raghav' as const, name: '' }] }, (await levelFor(mission))()), g = s.game, a = g.s.army, v = a.view;
  // At the foot of the dam, more than sixty metres from the elms: nobody appears in front of anybody.
  for (let t = 0; t < 60; t++) { g.s.players[0].position = [464.2, -43.8, 49]; s.step([]); }
  const men = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.groups[a.group[i]] === 'marooned').map((i) => v.id[i]);
  assert.equal(men.length, 4);
  const at = (id: number) => { const i = v.id.indexOf(id); return [v.x[i], v.y[i], v.z[i]]; }, was = men.map(at), i = v.id.indexOf(men[0]);
  v.x[i] += 2.2; v.z[i] += 1.4;
  for (let t = 0, last = at(men[0]); t < 60; t++) {
    s.step([]);
    if (v.id.indexOf(men[0]) < 0) break;
    const now = at(men[0]);
    assert.ok(Math.hypot(now[0] - last[0], now[2] - last[2]) < 0.6, `put back after ${t} ticks`);
    last = now;
  }
  for (const k of [1, 2]) assert.ok(Math.hypot(...at(men[k]).map((n, q) => n - was[k][q])) < 0.05, `number ${k} let go`);
});
