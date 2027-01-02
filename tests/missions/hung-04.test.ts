// What the stadium draws and the town gave no body (src/shared/hung.json, tools/furniture/reach.mjs): the low wall before the first row, the piers of the arcade, lockers and plates in the
// training rooms, planters on the terrace, sofas in the club, the parapet of the upper walk.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { inside } from '../../src/client/core/solid.ts';
import { Session } from '../../src/lab/session.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

const built = { skip: !existsSync('assets/built/city/buildings/index.json') };
/** One game for all three: they only look at it. */
const game = built.skip ? undefined : new Session({ mission: '04-new-year', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('04-new-year'))()).game, world = game?.world;
/** Metres of the stadium, heights from its own ground as in model.mjs. */
const at = (x: number, y: number, z: number): Vec3 => bowl(x, z, y);

test('mission 4: what stands in the stadium is solid', built, () => {
  const w = world!;
  const all: [string, Vec3][] = [
    ['the low wall before the west seats', at(-40.05, 0.6, 0.5)],
    ['the one before the east seats', at(40.05, 0.6, 26.5)],
    ['the one before the north seats', at(6.75, 0.6, -32.05)],
    ['a pier of the north arcade', at(-22.8, 2, -75.25)],
    ['a pier of the corner', at(-41.35, 2, -65.7)],
    ['a locker, where its boards stand out', at(-16.1, 1.4, 88.3)],
    ['the plates on a bar', at(5, 1.64, 97.7)],
    ['a planter on the terrace', at(25.2, 6.5, 96)],
    ['a sofa in the club', at(-75, 13.6, 9.5)],
    ['the parapet of the upper walk', at(74.3, 13.4, 20)],
    ['a letter in the lounge', at(5.3, 7.1, 127.1)],
  ];
  for (const [what, p] of all) {
    // `blocked` begins to feel at his shins, 0.4 m over these points.
    assert.ok(w.blocked(...p, 0.05, 0.1), `${what}: somebody walks through it`);
    assert.ok(inside(w, p), `${what}: the lens goes into it`);
  }
});

test('mission 4: nobody walks through the wall before the seats, and every block has a way in', built, () => {
  const w = world!, map = game!.land, through = (x: number, z: number, u: number, v: number) => {
    // A step at a time, thirteen of them, as somebody upright.
    for (let k = 0; k <= 26; k++) { const [X, , Z] = at(x + u * k * 0.1, 0, z + v * k * 0.1), y = w.groundHeight(X, Z, at(0, 2.2, 0)[1]); if (w.blocked(X, y + 0.02, Z, 0.3, 1.75)) return false; }
    return true;
  };
  for (const side of [-1, 1]) for (let block = 0; block < 7; block++) {
    const z = 26.5 + (block - 3) * 13;
    // The king's box stands over the middle of the west side.
    if (side < 0 && block === 3) continue;
    assert.ok(!through(side * 38.8, z, side, 0), `${side < 0 ? 'west' : 'east'} block ${block}: one walks through the wall`);
    // Five blocks touch no aisle. Without a gap in their wall the map lost two of them and led 77 steps round to a third, and who sat there was out of everybody's reach.
    const grass = map.near(at(side * 31, 0.3, z), 3), seat = map.near(at(side * 46, 3, z), 2);
    assert.ok(grass >= 0 && seat >= 0, `block ${block}: no place on the map`);
    map.spread(grass, 60, seat);
    // Fifteen metres as the crow flies.
    assert.ok(map.cost(seat) >= 0 && map.cost(seat) <= 45, `${side < 0 ? 'west' : 'east'} block ${block}: ${map.cost(seat)} steps from the grass to the eighth row`);
  }
});

test('mission 4: the parapet leaves the two stairs and the ramp open on the east side', built, () => {
  const w = world!;
  for (const z of [-7, 37.8, 42.2]) {
    let free = 0;
    for (let u = -1; u <= 1; u += 0.1) {
      let ok = true;
      for (let x = 72.9; x <= 76 && ok; x += 0.1) { const [X, , Z] = at(x, 0, z + u), y = w.groundHeight(X, Z, at(0, 13.6, 0)[1]); ok = Math.abs(y - at(0, 13.1, 0)[1]) < 0.3 && !w.blocked(X, y + 0.02, Z, 0.3, 1.75); }
      if (ok) free++;
    }
    assert.ok(free >= 4, `at ${z} only ${free} of 21 lanes are free`);
  }
});
