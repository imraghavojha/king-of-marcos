import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { stillWater } from '../../src/client/stage/missions/05.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { SEAT } from '../../content/missions/05-still-water/house.ts';
import { BOX, inHouse, LAKE, POCKETS, walk } from '../../content/missions/05-still-water/places.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('the freed swimmer dives under the metal lip and stays in the current all the way to the planks', async () => {
  const mission = '05-still-water', scene = (await levelFor(mission))();
  const players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'house', seed: 1, players }, scene).game;
  const { snapshot: s } = g.tick(), film = new Timeline();
  const to = walk(0.5, 2, LAKE - 1.15).at, [cx, cz] = POCKETS[2];
  let previous: Vec3 | undefined, under = false;
  for (let tick = -1; tick <= 660; tick++) {
    const f = film.read(scene.mission, {
      ...s, tick: 100 + tick, objective: { ...s.objective!, id: tick < 120 ? 'house' : 'reeds' },
      told: tick < 0 ? [] : [{ id: 'house/current', at: 100 }],
      props: s.props!.map(p => p.id === 'swimmer' ? { ...p, position: tick < 660 ? SEAT : to } : p)
    });
    stillWater(f);
    const found = f.notes.filter(n => n.key === 'swimmer');
    assert.equal(found.length, 1, 'tick ' + tick);
    const at = found[0].position, [x, y, z] = inHouse(at);
    if (previous) assert.ok(Math.hypot(...at.map((v, k) => v - previous![k])) < 0.43, 'jump at ' + tick);
    if (Math.abs(x - cx) < BOX && Math.abs(z - cz - BOX) < 0.25) {
      assert.ok(y < -2.1, 'crosses the side of the box');
      under = true;
    }
    if (tick === 650) assert.ok(Math.hypot(...at.map((v, k) => v - to[k])) < 0.1);
    previous = at;
  }
  assert.ok(under);
});
