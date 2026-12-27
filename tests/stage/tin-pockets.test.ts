import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Make } from '../../src/client/stage/things/make.ts';
import { tinPockets } from '../../src/client/stage/things/tin-pockets.ts';
import { BOX } from '../../content/missions/05-still-water/places.ts';
import { boxes } from '../../content/missions/05-still-water/house.ts';

test('The three tin skins stay on the host walls and clear the dive hole and grate', () => {
  const lids = boxes.blocks.filter(block => block.half[1] < 0.1);
  assert.equal(lids.length, Object.keys(tinPockets).length);
  for (const [i, model] of Object.values(tinPockets).entries()) {
    const m = new Make();
    model.draw(m);
    const [x,,z] = lids[i].at, vertices = m.out.position;
    let max = 0;
    for (let j = 0; j < vertices.length; j += 3) {
      const [u,y,v] = vertices.slice(j, j+3);
      const distance = Math.min(...boxes.blocks.map(({at, half}) => Math.hypot(
        Math.max(0, Math.abs(x+u-at[0])-half[0]),
        Math.max(0, Math.abs(y-at[1])-half[1]),
        Math.max(0, Math.abs(z+v-at[2])-half[2])
      )));
      max = Math.max(max, distance);
      if (y < 1.12) assert.ok(Math.max(Math.abs(u), Math.abs(v)) >= BOX - 0.009);
    }
    console.log(i, m.triangles, max);
    assert.ok(max <= 0.05);
    assert.ok(m.triangles < 4000);
  }
});
