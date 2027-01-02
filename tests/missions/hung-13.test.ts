// What the bus shelters and Tower Hall draw and the town gave no body (src/shared/hung.json, tools/furniture/reach.mjs): the boards, benches and panes of the four shelters, and the walls, sofas,
// wardrobes and the desk of the hall. The poster in the shelter of the queue hid whoever stood behind it, and one walked through it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { inside } from '../../src/client/core/solid.ts';
import { Session } from '../../src/lab/session.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

const built = { skip: !existsSync('assets/built/city/buildings/index.json') };
/** One game for all: they only look at it. */
const game = built.skip ? undefined : new Session({ mission: '13-bus-loop', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('13-bus-loop'))()).game, world = game?.world;
const hall = JSON.parse(readFileSync(new URL('../../tools/city/heroes/dorm-tower/hero.json', import.meta.url), 'utf8')) as { origin: Vec3; yaw: number };
/** Metres of the hall as in its model.mjs: along the front, into the house, up. */
const at = (x: number, y: number, z: number): Vec3 => {
  const c = Math.cos(hall.yaw), s = Math.sin(hall.yaw);
  return [hall.origin[0] + x * c - y * s, hall.origin[1] + z, hall.origin[2] - x * s - y * c];
};
/** `blocked` begins to feel at his shins, 0.4 m over the point. */
const solid = (p: Vec3) => world!.blocked(p[0], p[1] - 0.4, p[2], 0.05, 0.5);

test('mission 13: boards, benches and panes of the four bus shelters are solid', built, () => {
  // Middle of each shelter's row of posts, the height of its floor, and its turn.
  const shelters: [number, number, number, number][] = [[-610.52, 13.13, -59.87, 0.99], [-600.42, 13.54, -44.12, 0.82], [-576.13, 13.99, -37.63, 0.78], [-566.85, 13.96, -39.77, 0.55]];
  for (const [n, [x, y, z, yaw]] of shelters.entries()) {
    const c = Math.cos(yaw), s = Math.sin(yaw), to = (u: number, v: number, h: number): Vec3 => [x + u * c + v * s, y + h, z - u * s + v * c];
    const all: [string, Vec3][] = [
      ['the poster', to(-0.97, 3.19, 0.9)], ['the poster at his face', to(-0.97, 3.19, 1.5)],
      ...[-2, 2].flatMap((v): [string, Vec3][] => [['the seat', to(-0.45, v, 0.45)], ['the back of the bench', to(-0.72, v, 0.7)], ['the pane', to(-1.15, v, 1.6)]]),
    ];
    for (const [what, p] of all) {
      assert.ok(solid(p), `shelter ${n}: one walks through ${what}`);
      assert.ok(inside(world!, p), `shelter ${n}: the lens goes into ${what}`);
    }
    // Under its roof and before its benches it stays open from one end to the other.
    for (let v = -4.2; v <= 4.2; v += 0.2) { const p = to(0.4, v, 0); assert.ok(!world!.blocked(p[0], world!.groundHeight(p[0], p[2], p[1] + 0.3) + 0.02, p[2], 0.3, 1.75), `shelter ${n}: shut at ${v.toFixed(1)}`); }
  }
});

test('mission 13: what stands in Tower Hall is solid', built, () => {
  const all: [string, Vec3][] = [
    ['the desk', at(0, 7, 0.9)],
    ['the wall behind it', at(0, 8.53, 2)],
    ['a sofa in the hall', at(3.8, 2.66, 0.67)],
    ['the wall beside the stairs', at(7.12, 1, 2)],
    ['a wardrobe', at(-4.22, 12.89, 5.5)],
    ['a case in it', at(-4.22, 12.45, 5.4)],
    ['the front of a bathroom', at(-6.5, 12.05, 6)],
    ['the back of it', at(-6.5, 15.1, 6)],
    // The game moves it half a metre clear of the door of the bathroom, and the picture with it.
    ['a chest of drawers', at(-10.15, 13.75, 5)],
  ];
  for (const [what, p] of all) {
    assert.ok(solid(p), `${what}: one walks through it`);
    assert.ok(inside(world!, p), `${what}: the lens goes into it`);
  }
  assert.ok(!solid(at(-10.85, 13.75, 5)), 'the chest has a second body where nobody sees it');
});

test('mission 13: every bedroom and both bathrooms of Tower Hall can be walked into, and the stairs lead up', built, () => {
  const w = world!, floor = at(0, 0, 4.65)[1];
  for (const first of [-9.75, 3.25]) {
    // Five centimetres a step, as somebody upright, from the corridor.
    const seen = new Set<string>(), list: [number, number][] = [[Math.round(first * 20), 220]];
    for (const [i, j] of list) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = i + a, v = j + b, key = u + ',' + v;
      if (seen.has(key) || u < first * 20 - 24 || u > first * 20 + 170 || v < 180 || v > 304) continue;
      const [x, , z] = at(u / 20, v / 20, 0), y = w.groundHeight(x, z, floor + 0.5);
      if (Math.abs(y - floor) > 0.3 || w.blocked(x, y + 0.02, z, 0.3, 1.75)) continue;
      seen.add(key); list.push([u, v]);
    }
    for (const [what, x, y] of [['the first bedroom', 0.6, 14.3], ['the bathroom', 3.25, 13.6], ['the second bedroom', 6.9, 14.3]] as const) {
      let there = false;
      for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) there ||= seen.has([Math.round((first + x) * 20) + a, Math.round(y * 20) + b].join());
      assert.ok(there, `${what} from ${first}: no way in`);
    }
  }
  const map = game!.land, below = map.near(at(0, 4, 0.34), 2), above = map.near(at(0, 10, 4.65), 2);
  assert.ok(below >= 0 && above >= 0, 'no place on the map');
  map.spread(below, 200, above);
  assert.ok(map.cost(above) >= 0, 'nobody gets from the hall to the floor above');
});
