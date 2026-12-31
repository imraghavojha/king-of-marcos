import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { course } from '../../content/missions/01-quiet-hours/run.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Doors, fire doors and gates that only stand there. The key at them says "Locked", as at the door of a house, and does not stay without an answer.
const DOORS = ['gamesLeaf', 'poolGlass', 'secondBay', 'studyLeaf', 'officeLeaf', 'gymLeaf', 'quietNeighbour', 'southFlat', 'galleryEnd', 'northLeaf', 'southLeaf', 'westLeaf',
  'upperGallery', 'midGallery', 'middleLanding', 'groundEast', 'groundCross', 'streetGate', 'fourGate', 'parkingGate'];
test('01-quiet-hours: whoever tries the key at a door that never opens is told that it is locked', { skip: existsSync('assets/built/' + INDEX_PATH) ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const g = new Game({ seed: 1, mission: '01-quiet-hours', players: [{ id: 0, character: 'raghav', name: '' }] } as never, (await levelFor('01-quiet-hours'))() as never);
  const p = g.s.players[0], silent: string[] = [];
  let seq = 0;
  for (const id of DOORS) {
    const piece = course.pieces!.find((d) => d.id === id)!, yaw = piece.yaw ?? 0;
    // A step before the middle of one leaf, from either side: one of the two is a room, the other may be a wall.
    const side = piece.blocks.length > 3 && !/Gate/.test(id) ? 0.4 : 0;
    const said = [0, Math.PI].map((turn): string | undefined => {
      const a = yaw + turn;
      p.position = [piece.at[0] + Math.sin(a) * 0.8 + Math.cos(yaw) * side, piece.at[1], piece.at[2] + Math.cos(a) * 0.8 - Math.sin(yaw) * side];
      p.velocity = [0, 0, 0]; p.health = 100; delete p.no;
      for (const buttons of [0, Button.use]) {
        g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw: a, pitch: 0, buttons, weaponSlot: 0 });
        g.tick();
      }
      return p.no as string | undefined;
    });
    if (!said.includes('locked')) silent.push(`${id}: ${said}`);
  }
  assert.deepEqual(silent, []);
});
