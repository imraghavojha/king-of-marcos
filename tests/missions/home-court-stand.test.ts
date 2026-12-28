import assert from 'node:assert/strict';
import test from 'node:test';
import { inHall } from '../../content/missions/06-home-court/places.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the bedding on both retractable stands stays beside its aisle when the board strikes', async () => {
  const mission = '06-home-court', level = await levelFor(mission);
  const run = new Session({ mission, act: 'board', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const c = run.game.world.course!;
  const { snapshot } = run.step([{ seq: 1, yaw: 0, pitch: 0, moveX: 0, moveY: 0, weaponSlot: 0, buttons: 0 }]);
  function foot(tick: number, side: number) {
    const f = new Frame(run.game.mission, { ...snapshot, tick, course: c.state }, new Map(), 'board', 0);
    homeCourt(f);
    return inHall(f.notes.find(n => n.key === 'campRows-1' + side)!.position);
  }
  for (const side of [-1, 1]) {
    const [x, y, z] = foot(1, side), name = side === 1 ? 'South' : 'North';
    c.state.starts[c.piece('rows' + name)] = 2;
    c.state.starts[c.piece('slide' + name)] = 40;
    for (const tick of [2, 8, 36, 112, 230, 260]) {
      const [a, b, d] = foot(tick, side);
      assert.ok(Math.abs(d - z) < 0.01, name + ' moved across the aisle by ' + (d - z));
      assert.ok(Math.abs(y - b) < 0.2);
      if (tick > 240) assert.ok(Math.abs(x - a - 6.2) < 0.05);
    }
  }
});
