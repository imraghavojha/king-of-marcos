import assert from 'node:assert/strict';
import test from 'node:test';
import { T } from '../../content/missions/06-home-court/board.ts';
import { court, HALL, inHall } from '../../content/missions/06-home-court/places.ts';
import { Session } from '../../src/lab/session.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('after the scoreboard lands, forward alone gets him up the rows and onto the fixed stand', async () => {
  const mission = '06-home-court', level = await levelFor(mission);
  const g = new Session({ mission, act: 'board', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
  const c = g.world.course!, clock = 1 + Math.round((T.hits + 2.9) * 30);
  c.now = clock;
  c.state.starts[c.piece('board')] = 1;
  for (const id of ['rowsSouth', 'rowsNorth']) c.state.starts[c.piece(id)] = 1 + T.hits * 30;
  c.state.starts[c.piece('bannister')] = 1 + (T.hits + 1) * 30;

  // From the row where he got up in solo play, including either side of the aisle.
  for (const buttons of [0, Button.sprint]) for (const z of [2.75, 4.2, 5.21, 6.52]) {
    c.now = clock;
    const position = court(-14.93, 2.2, z);
    position[1] = g.world.groundHeight(position[0], position[2], position[1]);
    let p = structuredClone(g.s.players[0]);
    Object.assign(p, { clock, position, stance: 'stand', velocity: [0, 0, 0] });
    let rise = 0;
    for (let seq = 1; seq <= 96 && inHall(p.position)[0] > -19.8; seq++) {
      const y = p.position[1];
      p = stepMovement(p, { seq, moveY: 1, moveX: 0, buttons, yaw: Math.PI / 2 + HALL, pitch: 0, weaponSlot: 0 }, g.world);
      rise = Math.max(rise, p.position[1] - y);
      assert.equal(p.stance, 'stand', 'lost footing on the way up');
    }
    const [x, y, side] = inHall(p.position);
    assert.ok(x <= -19.8 && y > 4.4 && Math.abs(side - z) < 0.15, 'stopped or pushed sideways at ' + [x, y, side]);
    assert.ok(rise < 0.22, 'one step lifted him ' + rise + ' m');
  }
});
