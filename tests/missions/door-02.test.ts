import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Button } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';

// "Hear them out": the blind player of 2 January stood before the door and listened, and was shot at from the car park: from 100 to 14 in twenty-one seconds, on easy.
const level = await levelFor('02-toll-road');
function stands(seed: number, shoots: boolean) {
  const g = new Game({ seed, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  startAt(g, 'strip');
  const p = g.s.players[0], n = g.s.counters, at = [2390, -361];
  let least = 100, asked = 0;
  // They have seen him on the way: he comes across the car park.
  for (let t = 0; t < 30 * 32 && n.freed === undefined; t++) {
    const listens = t > 30 * 6;
    if (!listens) p.health = 100;
    p.vehicle = null; p.position = listens ? [at[0], g.world.groundHeight(at[0], at[1], -26.5), at[1]] : [2394, g.world.groundHeight(2394, -370, -26.5), -370]; p.velocity = [0, 0, 0];
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.PI, pitch: 0, weaponSlot: 0, buttons: (shoots || !listens) && t % 20 < 3 ? Button.fire : 0 });
    g.tick();
    if (listens) { least = Math.min(least, p.health); if (n['door/asks'] !== undefined) asked++; }
  }
  return { least: Math.round(least), asked, freed: n.freed !== undefined, awake: g.s.acts.squads.filter((q) => q.awake).length };
}
const seeds = [1, 2, 3];
test('whoever stands before the door and hears them out is not shot meanwhile', () => {
  const all = seeds.map((seed) => stands(seed, false));
  if (process.env.SEE) console.log(JSON.stringify(all));
  assert.ok(all.every((r) => r.freed), 'they let him in');
  assert.ok(all.every((r) => r.least >= 70), JSON.stringify(all));
});
test('whoever shoots from there is shot at as anywhere else', () => {
  const all = seeds.map((seed) => stands(seed, true));
  if (process.env.SEE) console.log(JSON.stringify(all));
  assert.ok(all.some((r) => r.least < 70), JSON.stringify(all));
});
