import assert from 'node:assert/strict';
import test from 'node:test';
import { fall } from '../../content/missions/06-home-court/fall.ts';
import { inHall } from '../../content/missions/06-home-court/places.ts';
import { toLocal, toWorld } from '../../src/shared/course.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('after pulling up at the west corners he can brace there and lets go without gaining a second board speed', async () => {
  const mission = '06-home-court', level = await levelFor(mission);
  const g = new Session({ mission, act: 'board', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
  const c = g.world.course!, board = c.piece('board'), p = g.s.players[0];
  c.state.starts[board] = 2;
  c.now = g.s.time = p.clock = 560;
  for (const z of [-2.1, 2.34]) {
    p.position = toWorld(c.pose(board), [-2.02, 1.98, z]);
    p.stance = 'stand';
    delete p.stunt;
    fall(g.runtime);
    const hold = g.s.players[0].stunt;
    assert.ok(hold && hold.kind === 'climb', 'missed the rail at ' + z);
    assert.equal(c.def.lines![hold.on].id, z > 0 ? 'railSouth' : 'railNorth');
  }
  let released = false, landed = false;
  for (let seq = 1; seq <= 300; seq++) {
    const held = p.stunt?.kind === 'climb';
    stepMovement(p, { seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }, g.world, p);
    g.s.time++;
    fall(g.runtime);
    if (held && !p.stunt) {
      assert.ok(Math.hypot(...p.velocity) < 0.05, 'on release the moving floor will already carry him');
      released = true;
    }
    if (!released) assert.ok(Math.abs(toLocal(c.pose(board), p.position)[0] + 2.02) < 0.04, 'towed along the bar at ' + seq + ' to ' + toLocal(c.pose(board), p.position));
    if (released && p.floored && p.velocity[1] === 0) {
      const [x, y] = inHall(p.position);
      assert.ok(x < -13 && x > -18.5 && y > 0.5, 'missed the lower stand');
      landed = true;
    }
  }
  assert.ok(released && landed && !p.floored, 'did not recover on the rows');
});
