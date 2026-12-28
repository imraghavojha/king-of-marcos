import assert from 'node:assert/strict';
import test from 'node:test';
import { startAt } from '../../src/sim/start-at.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// A checkpoint of an older build gives only the name of its act, and a fresh game begins there. In the chase nobody had stolen the truck then:
// it stood at the Square, whoever got in drove about for good, and the act never ended.
const level = await levelFor('11-last-mile');

for (const count of [1, 4]) test(`the chase begun by itself, ${count} playing: the truck is stolen, it drives off, and the act ends`, () => {
  const players = Array.from({ length: count }, (_, id) => ({ id, name: '', character: 'raghav' as const }));
  const g = new Game({ seed: 41, mission: '11-last-mile', players }, level());
  startAt(g, 'chase');
  const truck = g.s.vehicles.find((v) => v.tag === 'truck')!, from = [...truck.position];
  let stolen = 0, off = 0, left = 0;
  for (let i = 1; i < 60 * 30 && !left; i++) {
    for (const p of g.s.players) p.health = 100;
    g.tick();
    if (!stolen && g.s.counters.stolen !== undefined) stolen = i;
    if (!off && Math.hypot(truck.position[0] - from[0], truck.position[2] - from[2]) > 40) {
      off = i;
      // Nobody comes after them here. That ends the act by the clock, and nobody has to sit through those eight minutes.
      g.s.counters.stolen -= 481 * 30;
    }
    if (g.s.objective?.id !== 'chase') left = i;
  }
  assert.ok(stolen > 0 && stolen < 5 * 30, `stolen after ${stolen} ticks`);
  assert.ok(off > 0 && off < 30 * 30, `40 m away after ${off} ticks`);
  assert.ok(left > 0, 'the chase never ends');
  assert.equal(g.s.objective?.id, 'garage');
});
