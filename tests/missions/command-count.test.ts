import assert from 'node:assert/strict';
import test from 'node:test';
import { cast } from '../../content/missions/08-command-performance/show.ts';
import { lines } from '../../content/missions/08-command-performance/lines.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '08-command-performance', level = await levelFor(mission);
test('the driver counts upwards, also when all four get into the bus within a second', () => {
  const s = new Session({ mission, act: 'bridge', seed: 1, players: [{ character: 'raghav', id: 0, name: '' }] }, level()), g = s.game, bus = g.s.vehicles.find((v) => v.tag === 'bus')!;
  s.step([]);
  const count = [lines.count1, lines.count2, lines.count3, lines.count4].map((l) => (l as { line: string }).line), said: [number, number][] = [];
  g.s.counters.called = g.s.counters.shoes = g.s.time;
  for (let t = 0; t < 30 * 8; t++) {
    // With their shoes on they start 0.6 s apart. That is faster than he can say it, and he said "Four" before "Three".
    cast.forEach((id, i) => { const h = g.s.people.find((p) => p.id === id); if (h && t >= i * 10) h.position = [bus.position[0] + 3, bus.position[1], bus.position[2] + i]; });
    g.s.players[0].health = 100;
    for (const e of s.step([]).events) if (e.type === 'line' && count.includes(e.id)) said.push([t, count.indexOf(e.id)]);
  }
  assert.ok(said.length >= 2 && said.at(-1)![1] === 3, `he said ${JSON.stringify(said)}`);
  for (let k = 1; k < said.length; k++) {
    assert.ok(said[k][1] > said[k - 1][1], 'he counts backwards');
    assert.ok(said[k][0] - said[k - 1][0] >= 50, `${JSON.stringify(said)}: two numbers at once`);
  }
});
