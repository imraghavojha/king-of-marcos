import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { WALKIN } from '../../content/missions/02-toll-road/harold.ts';

// The blind player of 2 January stood two metres before the door of the burger place and nothing happened; inside the mark went from the door to the walk-in and back to the
// door, and the goal ended a minute later out on the car park. What the goal says and what the mark shows is one place, and whoever is there has reached it.
const level = await levelFor('02-toll-road');
/** The mark moves only when the goal changes, or within a tenth of a second of it. While they talk and he hears them there is none. How many goals there were. */
function steady(seen: { goal?: string; at: number[] | null }[]) {
  let goals = 1, changed = 0, last = seen[0].at;
  for (let i = 1; i < seen.length; i++) {
    const b = seen[i];
    if (seen[i - 1].goal !== b.goal) { goals++; changed = i; last = null; }
    if (b.at && last && i - changed > 3) assert.ok(Math.hypot(last[0] - b.at[0], last[2] - b.at[2]) < 1, `the mark goes from ${last} to ${b.at}, and the goal is still “${b.goal}”`);
    if (b.at && i - changed >= 3) last = b.at;
  }
  return goals;
}
function visit() {
  const g = new Game({ seed: 1, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  startAt(g, 'strip');
  const p = g.s.players[0], seen: { goal?: string; at: number[] | null }[] = [];
  const stay = (x: number, z: number, seconds: number, until = () => false) => {
    for (let t = 0; t < seconds * 30 && !until() && g.runtime.id === 'strip'; t++) {
      g.s.army.hp.fill(0); p.health = 100; p.vehicle = null; p.velocity = [0, 0, 0]; p.position = [x, g.world.groundHeight(x, z, -26.5), z];
      g.tick();
      const o = g.s.objective; if (g.runtime.id === 'strip') seen.push({ goal: o?.goal, at: o?.target ? [...o.target] : null });
    }
  };
  return { g, n: g.s.counters, seen, stay, off: () => { const t = g.s.objective!.target; if (!t) return Infinity; return Math.hypot(p.position[0] - t[0], p.position[2] - t[2]); } };
}
test('from far away the mark is at the door, and whoever stands before the door has reached it', () => {
  const { g, n, seen, stay, off } = visit();
  stay(2430, -395, 1);
  const first = g.s.objective!.goal;
  stay(2392, -364, 1); assert.ok(n['door/asks'] === undefined && off() < 7, 'the mark is at the door, and six metres from it he is not there yet');
  stay(2390, -361, 1);
  assert.ok(n['door/asks'] !== undefined, 'two metres before the door nothing happens');
  assert.notEqual(g.s.objective!.goal, first, 'the goal still says the same');
  assert.equal(g.s.objective!.target, null, 'he hears them, and a mark sends him round the house');
  stay(2405, -380, 1); assert.ok(off() < 30 && g.s.objective!.target![0] > 2386, 'whoever walks off is led back to the door');
  steady(seen);
});
test('whoever comes in through a wall and not by the door has reached it too', () => {
  const { n, stay } = visit();
  stay(2374, -357, 1);
  assert.ok(n['door/asks'] !== undefined);
});
test('along the far wall, by its window, he is in the house as well: no mark sends him out again, and they go on talking', () => {
  const { g, n, stay } = visit();
  stay(2374, -357, 1);
  assert.ok(n['door/asks'] !== undefined);
  for (const z of [-361, -358, -356]) { stay(2364.3, z, 1); assert.equal(g.s.objective!.target, null, `at ${z} the mark leads out of the house`); }
  stay(2364.3, -358, 20, () => n.freed !== undefined);
  assert.ok(n.freed !== undefined, 'they stopped talking');
});
test('inside and out again: the mark moves only together with the goal, and ends at Harold’s door', () => {
  const { g, n, seen, stay, off } = visit();
  stay(2430, -395, 0.5);
  const walk = [[2388.4, -359.2], [2380, -361], [2374, -366], [2384, -366]];
  for (let k = 0; k < 20 && n['harold/asked'] === undefined; k++) stay(walk[k % 4][0], walk[k % 4][1], 2.5);
  stay(2360, -381, 3); stay(2380, -361, 3);
  assert.ok(n['harold/asked'] !== undefined && n['harold/knocked'] === undefined);
  stay(WALKIN[0] + 1, WALKIN[2] - 1, 1); assert.ok(off() < 2, 'the mark is on his door');
  stay(WALKIN[0] + 1, WALKIN[2] - 1, 40);
  assert.equal(g.runtime.id, 'ines');
  const goals = steady(seen);
  assert.ok(goals <= 3, `${goals} changes of the goal`);
});
