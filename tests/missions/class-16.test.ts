import test from 'node:test';
import assert from 'node:assert/strict';
import { Button } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { areas, CLASS } from '../../content/missions/16-first-day/places.ts';

// The real floor of Old Main supports the chairs. The flat test level has nothing at this height.
const level = await levelFor('16-first-day');
for (const count of [1, 4]) test(`the first of ${count} can sit from the aisle and stays beside the empty chair`, () => {
  const stage = level();
  const players = (['raghav', 'aadin', 'dhruv', 'mohit'] as const).slice(0, count).map((character, id) => ({ character, id, name: '' }));
  const g = new Game({ seed: 1, mission: stage.mission.id, players }, stage);
  startAt(g, 'class');
  for (let t = 0; t < 30 * 15; t++) g.tick();
  const id = count === 1 ? 0 : 2, first = g.s.players[id], [x, y, z] = areas.seat.center;
  first.position = [x - 1.15, y, z];
  g.input(id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -1.5, pitch: 0, weaponSlot: 0, buttons: Button.use });
  // One press, and the key is up again. He is on his way at once, takes the one step to the chair and sits.
  for (let t = 0; t < 4; t++) g.tick();
  assert.ok(g.s.counters.seated !== undefined || first.nears, 'nothing answers the key');
  g.input(id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -1.5, pitch: 0, weaponSlot: 0, buttons: 0 });
  for (let t = 0; t < 30 && g.s.counters.seated === undefined; t++) g.tick();
  assert.ok(g.s.counters.seated !== undefined, 'he never gets to the chair');
  const chairs = [CLASS.crew[1], CLASS.crew[2], CLASS.crew[0]];
  for (let t = 0; t < 465; t++) {
    let i = 0;
    for (const p of g.s.players) {
      const [a, b, c] = p.id === id ? CLASS.own : chairs[i++];
      assert.ok(Math.hypot(p.position[0] - a, p.position[1] - b, p.position[2] - c) < 0.03, `tick ${t} seat ${p.id} at ${p.position}`);
    }
    g.tick();
  }
  g.tick(); g.tick();
  assert.equal(g.s.objective, null);
});
