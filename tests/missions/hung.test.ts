// What a named building draws past its own walls is solid (src/shared/hung.json, tools/furniture/reach.mjs), and the backs of the seats stop the lens (src/client/core/seat-backs.json).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { inside } from '../../src/client/core/solid.ts';
import { trimRay } from '../../src/client/core/trims.ts';
import { Session } from '../../src/lab/session.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { levelFor } from '../../tools/lab/level.ts';

const built = { skip: !existsSync('assets/built/city/buildings/index.json') };
const open = async (mission: string): Promise<World> =>
  new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()).game.world;
/** How far a shot flies from here towards there, in metres. Undefined: it arrives. */
const shot = (w: World, a: Vec3, b: Vec3) => {
  const d = b.map((v, k) => v - a[k]), far = Math.hypot(...d), hit = w.ray(...a, d[0] / far, d[1] / far, d[2] / far, far);
  return hit >= 0 ? w.distance : undefined;
};

test('mission 6: the brick piers of the entry, the sides of the lockers and the plates on the bars are solid', built, async () => {
  const w = await open('06-home-court');
  // A place in each of them, outside of the wall it hangs on.
  const all: [string, Vec3][] = [
    ['the pier beside the door', [631.02, -34.9, 82.3]],
    ['the next one', [631.03, -34.9, 83.05]],
    ['the pillar by the ticket booth', [569.11, -34.9, 106.06]],
    ['a locker', [615.88, -34.9, 143.09]],
    ['the one beside it', [614.99, -34.9, 143.12]],
    ['the plates on a bar', [609, -34.84, 118.617]],
  ];
  for (const [what, at] of all) {
    assert.ok(w.blocked(at[0], at[1], at[2], 0.05, 0.1), `${what}: nobody stands in it`);
    assert.ok(inside(w, at), `${what}: nor does the lens`);
    // From all sides a shot ends at it.
    let met = 0;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8, from: Vec3 = [at[0] + Math.sin(a) * 1.1, at[1], at[2] + Math.cos(a) * 1.1];
      if (shot(w, from, at) !== undefined) met++;
    }
    assert.equal(met, 16, `${what}: a shot goes through it from ${16 - met} of 16 sides`);
  }
});

test('mission 6: a pier falls with its wall, and nothing of it hangs in the air', built, async () => {
  const w = await open('06-home-court'), i = w.boxes.findIndex((b) => b.b === 5), at: Vec3 = [631.03, -34.9, 83.05];
  assert.ok(w.blocked(...at, 0.05, 0.1));
  w.hp[i + 159] = 0;
  assert.ok(!w.blocked(...at, 0.05, 0.1));
});

test('mission 4 and 6: the back of a seat stops the lens, and nobody else', built, async () => {
  const backs = (await import('../../src/client/core/seat-backs.json', { with: { type: 'json' } })).default as unknown as Record<string, { list: number[][] }>;
  for (const [mission, house] of [['04-new-year', 2], ['06-home-court', 5]] as const) {
    const w = await open(mission), first = w.boxes.findIndex((b) => b.b === house), before = w.boxes.length;
    let tried = 0, met = 0, solid = 0;
    for (let k = 0; k < backs[house].list.length; k += 9) {
      const [id, x, y, z, , , hz, yaw] = backs[house].list[k], [X, Y, Z] = w.boxes[first + id].panel.center,
        at: Vec3 = [X + x, Y + y + 0.1, Z + z],
        // Across the back: it is thinnest along its own z.
        d: Vec3 = [Math.sin(yaw), 0, Math.cos(yaw)], from = at.map((v, i) => v - d[i] * 0.4) as Vec3;
      if (w.ray(...from, ...d, 0.8) >= 0) { solid++; continue; }
      tried++;
      if (trimRay(w, from, d, 0.8) < 0.4 - hz + 0.06) met++;
    }
    assert.ok(tried > 15, `${mission}: ${tried} tried, ${solid} behind something solid`);
    assert.equal(met, tried, `${mission}: the lens goes through ${tried - met} of ${tried} backs`);
    assert.equal(w.boxes.length, before, 'the simulation knows none of them');
  }
});
