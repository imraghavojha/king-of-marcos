import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { Game } from '../../src/sim/index.ts';
import { dineIn } from '../../src/client/stage/missions/03.ts';
import { areas, indoors, room } from '../../content/missions/03-dine-in/places.ts';

// Until 30 December the guard sent the guest round the house to the kitchen, and two tests here asked for the lamps on that way. The
// front door stands open now and the arrow leads in at it (`arriving` in index.ts). So the same is asked of the front door: it is the
// brightest thing on that side before and after he has spoken, one sees it from the porch, and whoever follows the arrow gets in.
const mission = '03-dine-in', skip = !existsSync('assets/built/' + INDEX_PATH), players = [{ id: 0, name: '', character: 'raghav' as const }];

test('the front door stays the brightest thing on its side, before and after the guard speaks', { skip }, async () => {
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  for (const told of [[], [{ id: 'door/told', at: 1 }]]) {
    const { notes } = new Stage(dineIn).read(s.game, { ...snapshot, tick: 90, told }, []), note = (key: string) => notes.find((n) => n.key === key)!;
    const step = note('frontStep');
    for (const key of ['red-4.6', 'red4.6']) assert.ok(step.cd! > note(key).cd!, `${key}, told ${told.length}`);
    for (const x of [-7, 0, 7]) { const [a, , b] = room(x, -17); assert.ok(!world.covered(a, world.groundHeight(a, b, -31) + 1.55, b, ...step.position), `seen from ${x}, told ${told.length}`); }
  }
});

for (const side of [-6, 0, 6]) test(`once the guard has spoken, the lit step and then the arrow lead into the house, from ${side} m beside the porch`, { skip }, async () => {
  const g = new Game({ seed: 1, mission, players }, (await levelFor(mission))()), p = g.s.players[0], at = room(side, -15);
  const walk = (to: readonly number[] | null) => {
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: to ? 1 : 0, yaw: to ? Math.atan2(p.position[0] - to[0], p.position[2] - to[2]) : p.yaw, pitch: 0, buttons: 0, weaponSlot: 0 });
    return g.tick().events;
  };
  const start = areas.porch.center;
  p.position = [start[0], g.world.groundHeight(start[0], start[2], start[1] + 0.6), start[2]];
  let told = false;
  for (let k = 0; k < 14 * 30 && !told; k++) told = walk(null).some((e) => e.type === 'mission' && e.phase === 'door/told');
  assert.ok(told, 'he has said how it goes');
  p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]];
  let took = 0;
  // As one reads it from out there: to the lit step first, then after the arrow. Straight at the arrow from the side is a window.
  for (; took < 20 * 30 && Math.hypot(p.position[0] - start[0], p.position[2] - start[2]) > 0.6; took++) walk(start);
  for (; took < 20 * 30 && !indoors(p.position, -0.5); took++) walk(g.s.objective!.target);
  assert.ok(indoors(p.position, -0.5), `after 20 s he is at ${p.position.map((v) => v.toFixed(1))}, the arrow at ${g.s.objective?.target}`);
  walk(null);
  assert.notEqual(g.s.objective?.id, 'among', 'and the next act begins');
});

test('whoever goes straight to the door, past the violet sign, is not sent back to the sign', { skip }, async () => {
  const g = new Game({ seed: 1, mission, players }, (await levelFor(mission))()), p = g.s.players[0], at = room(-6, -13), porch = areas.porch.center;
  p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]];
  assert.ok(Math.hypot(at[0] - areas.neon.center[0], at[2] - areas.neon.center[2]) > 16, 'he has not been at the sign');
  for (let k = 0; k < 20; k++) { p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); }
  const to = g.s.objective!.target!;
  assert.ok(Math.hypot(to[0] - porch[0], to[2] - porch[2]) < 1, `the arrow is at ${to}`);
});
