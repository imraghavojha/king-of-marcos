import assert from 'node:assert/strict';
import test from 'node:test';
import { pull } from '../../content/missions/07-high-water/dam.ts';
import { next, own } from '../../content/missions/07-high-water/pins.ts';
import { wedges } from '../../content/missions/07-high-water/places.ts';
import { POST, TOW } from '../../content/missions/07-high-water/posts.ts';
import { Session } from '../../src/lab/session.ts';
import { Button } from '../../src/shared/types.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
for (const crew of [1, 4]) test(`after falling back to the east wall, finish the brace by hand (crew of ${crew})`, () => {
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'dam', seed: 1, players }, level()).game;
  const c = g.runtime, bus = g.s.vehicles.find(v => v.tag === 'gate')!;
  pull(c, 'wedge0');
  pull(c, 'wedge2');
  for (const p of g.s.players) p.position = [472.8, -42.9, 57.2 + p.id];
  const approach = next(c);
  assert.ok(approach && approach[0] > 474);
  // A stray press while passing does not change the plan.
  c.counters['work/wedge1'] = 1;
  assert.deepEqual(next(c), approach);
  // The crew had worked the oak 37% loose when the column came up the bed.
  c.counters['work/wedge1'] = 311;
  assert.deepEqual(next(c), wedges[TOW]);
  const driver = g.s.players[crew - 1];
  driver.vehicle = bus.id;
  bus.occupants = [driver.id];
  assert.ok(next(c)![0] > bus.position[0], 'the driver still pulls the chain');
  driver.vehicle = null;
  bus.occupants = [];
  assert.deepEqual(next(c), wedges[TOW]);
  delete c.counters['work/wedge1'];
  assert.deepEqual(next(c), approach, 'a repaired brace resets the choice');
});

test('behind the dam nothing lies over the head of somebody in the river, and the arrow does not walk along with him', () => {
  const g = new Session({ mission, act: 'dam', seed: 2, players: [{ character: 'raghav', id: 0, name: '' }] }, level()).game, p = g.s.players[0];
  // Hurt and alone he went to and fro under the bandage on the road bridge for twenty minutes.
  for (const q of g.s.pickups) if (q.position[0] > 452 && q.position[0] < 476 && q.position[2] > 24 && q.position[2] < 44) assert.fail(`${q.reward} lies over the river at ${q.position}`);
  const arrows = [34, 35.5, 37, 39].map((z) => { p.position = [456, g.world.groundHeight(456, z, -42), z]; return next(g.runtime)!.join(); });
  assert.equal(new Set(arrows).size, 1, `the arrow walks: ${arrows}`);
});

const still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
test('whoever has fallen into the river behind the dam is led to an end of it where he can climb out, and is out in half a minute', () => {
  for (const [x, z] of [[457, 36], [464, 38], [463, 43], [470, 35], [455.5, 34.5], [456, 31]]) {
    const s = new Session({ mission, act: 'dam', seed: 1, players: [{ character: 'raghav', id: 0, name: '' }] }, level()), g = s.game, p = g.s.players[0];
    s.step([{ ...still }]);
    p.position = [x, g.world.groundHeight(x, z, -41.6), z];
    assert.ok(p.position[1] < -42.5, 'he does not stand in the river');
    let t = 0;
    for (; t < 30 * 30 && p.position[1] < -41.9; t++) {
      const to = next(g.runtime)!;
      p.health = 100;
      // Straight at the arrow, and a jump when he comes no further.
      s.step([{ ...still, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), moveY: 1, buttons: t % 20 === 10 ? Button.jump : 0 }]);
    }
    assert.ok(p.position[1] >= -41.9, `from ${x},${z} he is still at ${p.position.map((q) => q.toFixed(1))}`);
  }
});
// Everybody at the arrow he sees. It left him while he still hung on the timber, and he fell back in every second and a half. And it was for the first of them only:
// with the first one out and the post in the middle next, it held the other three under the wall there, and none of them ever got out (2 January).
for (const [name, places] of [['all four', [[470, 35], [463, 43], [457, 36], [464, 38]]], ['three, with the first already out', [[490, 100], [470, 35], [463, 43], [457, 36]]]] as const) test(`${name} in the river behind the dam get out of it and stay out, each by his own arrow`, () => {
  const s = new Session({ mission, act: 'dam', seed: 1, players: CHARACTERS.slice(0, 4).map((character, id) => ({ character, id, name: '' })) }, level()), g = s.game, P = g.s.players, ashore = places[0][0] > 480;
  s.step(P.map(() => ({ ...still })));
  if (ashore) g.runtime.counters['dam/next'] = POST;
  P.forEach((p, k) => { const [x, z] = places[k]; p.position = [x, g.world.groundHeight(x, z, -41.6), z]; assert.ok((ashore && !k) || p.position[1] < -42.5, 'he does not stand in the river'); });
  const dry: number[] = P.map((_, k) => (ashore && !k ? 30 : 0));
  for (let t = 0; t < 30 * 30 && dry.some((n) => n < 30); t++) {
    s.step(P.map((p, k) => {
      const to = own(g.runtime, p) ?? next(g.runtime)!;
      p.health = 100;
      dry[k] = dry[k] >= 30 ? dry[k] : p.position[1] >= -41.9 ? dry[k] + 1 : 0;
      // Whoever has been out for a second stays where he is: the others are still below.
      return { ...still, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), moveY: dry[k] >= 30 ? 0 : 1, buttons: dry[k] < 1 && t % 20 === 10 ? Button.jump : 0 };
    }));
  }
  P.forEach((p, k) => assert.ok(dry[k] >= 30, `from ${places[k]} player ${k} is still at ${p.position.map((q) => q.toFixed(1))}`));
});
