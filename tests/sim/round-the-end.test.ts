// A player who had never seen the game ran on the spot at the end of a wall, half a step beside the way on, three times in one mission. A wall that stood square to his way held him for good.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

/** He runs straight at z = 0 from three metres away. Seconds from a metre before it until he is through, or null, and how often he went to and fro. */
function runs(x: number, walls: ReturnType<typeof wall>[], buttons: number) {
  const g = new Game(config(3, 1), { mission: arena({ start: [x, 0, 3], structures: [building(...walls)] } as never) }), p = g.s.players[0];
  let near = 0, turns = 0, side = 0;
  for (let i = 0; i < 120; i++) {
    const was = p.position[0];
    g.input(0, { seq: i + 1, buttons, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0 }); g.tick();
    const d = p.position[0] - was;
    if (Math.abs(d) > 0.01) { if (side && Math.sign(d) !== side) turns++; side = Math.sign(d); }
    if (p.position[2] < 1 && p.position[2] > -0.5) near++;
  }
  return { through: p.position[2] < -0.5 ? near / 30 : null, turns, at: p.position.map((q) => +q.toFixed(2)) };
}
const door = (wide: number) => [wall([-3 - wide / 2, 1.5, 0], [3, 1.5, 0.1]), wall([3 + wide / 2, 1.5, 0], [3, 1.5, 0.1])];
for (const [pace, buttons] of [['at a run', 0], ['at a sprint', B.sprint]] as const) {
  test(`${pace}, square at the last bit of a wall: he goes round its end`, () => {
    for (const inside of [0.05, 0.15, 0.25]) for (const side of [1, -1]) {
      const r = runs(-inside * side, [wall([-3 * side, 1.5, 0], [3, 1.5, 0.15])], buttons);
      assert.ok(r.through !== null && r.through < 1.1 && !r.turns, `${inside} m inside, side ${side}: ${JSON.stringify(r)}`);
    }
  });
  test(`${pace}, beside or in the middle of a doorway: he goes through it`, () => {
    for (const wide of [0.8, 0.9, 1.2]) for (const x of [0, 0.2, 0.45, 0.6, -0.45]) {
      const r = runs(x, door(wide), buttons);
      assert.ok(r.through !== null && r.through < 1.6 && r.turns < 2, `${wide} m wide, ${x} m from its middle: ${JSON.stringify(r)}`);
    }
  });
  test(`${pace}, a wall that goes on, a slot and a niche hold him where he is`, () => {
    for (const [name, x, walls] of [['a long wall', 0, [wall([0, 1.5, 0], [5, 1.5, 0.1])]], ['a slot of half a metre', 0.4, door(0.5)], ['a niche', -0.1, [wall([-3, 1.5, 0], [3, 1.5, 0.15]), wall([2, 1.5, -0.4], [2.5, 1.5, 0.1])]]] as [string, number, ReturnType<typeof wall>[]][]) {
      const r = runs(x, walls, buttons);
      assert.ok(r.through === null && Math.abs(r.at[0] - x) < 0.02, `${name}: ${JSON.stringify(r)}`);
    }
  });
}
