import assert from 'node:assert/strict';
import test from 'node:test';
import { COPYISTS } from '../../content/missions/12-quiet-floor/places.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';
import { layout } from '../../src/client/stage/missions/12-rooms.ts';
import { inside } from './rooms-12.ways.ts';

test('the books and lamps have support before and after the lights go out on seven', async () => {
  const mission = '12-quiet-floor', level = await levelFor(mission);
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const { snapshot } = g.tick();
  const desks = layout().filter((o) => o.kind === 'pulpit' && o.at[1] > 26);
  for (const dark of [false, true]) {
    const f = new Frame(g.mission, snapshot, dark ? new Map([['fire/line', 0]]) : new Map(), dark ? 'fire' : 'quiet', 1);
    quietFloor(f);
    let onDesk = 0;
    for (const i of COPYISTS.keys()) {
      const note = (key: string) => f.notes.find((n) => n.key === key + i)!;
      const book = note('book'), scale = book.size ?? 1;
      const [x, y, z] = note('seven').position;
      const [u, , v] = inside([x, y, z]);
      const desk = desks.find((o) => Math.hypot(o.at[0] - u, o.at[2] - v) < 0.2);
      if (desk) onDesk++;
      const top = desk ? desk.at[1] + 0.735 : g.world.groundHeight(x, z, 26.42);
      assert.ok(Math.abs(y - top) < 0.006, 'lamp ' + i);
      assert.ok(Math.abs(book.position[1] - top - 0.011 * scale) < 0.006, 'book ' + i);
      assert.ok(Math.abs(note('quill').position[1] - top - 0.09 * scale) < 0.006, 'quill ' + i);
      assert.equal(!!f.notes.find((n) => n.key === 'seven' + i + 'wick'), !dark);
    }
    assert.equal(onDesk, 2);
  }
});
