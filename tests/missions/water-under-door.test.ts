import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
test('whoever stands up under the edge of the floating door is not on top of it in the next moment', () => {
  const g = new Session({ mission, act: 'tide', seed: 1, players: [{ character: CHARACTERS[0], id: 0, name: '' }] }, level()).game;
  const [p] = g.s.players, w = g.world, course = w.course!, door = course.piece('door');
  let tried = 0, worst = 0, where = '';
  for (let k = 0; k < 900; k++) {
    g.tick();
    const { p: at } = course.pose(door);
    if (k % 6) continue;
    for (const [u, v] of [[1.57, 1.38], [1.6, 1.35], [1.45, 1.45], [-1.6, 1.35], [1.6, -1.35]]) {
      const x = at[0] + u, z = at[2] + v, y = w.groundHeight(x, z, at[1] - 0.6);
      // His head is in it, his shoulders are not.
      if (at[1] - y < 1.2 || at[1] - y > 1.75 || course.overlap(x, y, z, 0.34, 1.29) > 0.005 || !(course.overlap(x, y, z, 0.34, 1.75) > 0.03)) continue;
      p.position = [x, y, z]; p.velocity = [0, 0, 0]; p.stance = 'stand';
      delete p.swimming;
      g.tick();
      tried++;
      if (p.position[1] - y > worst) [worst, where] = [p.position[1] - y, `${u} ${v}, door ${(at[1] - y).toFixed(2)} m above his feet`];
    }
  }
  assert.ok(tried > 5, `${tried} places tried`);
  assert.ok(worst < 0.4, `${worst.toFixed(2)} m up in one tick at ${where}`);
});
