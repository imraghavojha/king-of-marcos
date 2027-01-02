import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Button } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { lines } from '../../content/missions/02-toll-road/lines.ts';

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
// The reviewer of the same night: let in, and while they went on talking inside he was struck dead in five seconds by those who had followed him to the door. Their lines wait for each other, and
// the goal "Get Harold out" was to be read only twenty-two seconds after it had been set: the display drops a goal that shares a long word with what is being said, and Rosa says "Where's Harold?".
const READ = 22;
for (const [x, z] of [[2384, -362], [2374, -357], [2369, -361]]) test(`and they leave him alone until he can read what comes next, also those who have followed him in: ${x}, ${z}`, () => {
  const g = new Game({ seed: 1, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  startAt(g, 'strip');
  const p = g.s.players[0], n = g.s.counters, c = g.runtime;
  const stay = (X: number, Z: number) => { p.vehicle = null; p.position = [X, g.world.groundHeight(X, Z, -26.5), Z]; p.velocity = [0, 0, 0]; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); };
  for (let t = 0; t < 30 * 25 && n.freed === undefined; t++) stay(2390, -361);
  assert.ok(n.freed !== undefined, 'they let him in');
  for (const k of [-1, 0, 1]) c.act({ spawn: { unit: 'manAtArms', at: [x + 1.3, -28.1, z + k * 1.1], group: 'after' } });
  c.act({ group: 'after', pose: 'join' }); p.health = 100;
  const seen: string[] = []; let told = -1, near = 99;
  for (let t = 0; t < 30 * 45 && (told < 0 || t - told < 30 * READ); t++) {
    stay(x, z);
    if (told < 0 && /walk-in/.test(g.s.objective?.goal ?? '')) told = t;
    const a = g.s.army, group = a.groups.indexOf('after');
    for (let i = 0; i < a.view.count; i++) if (a.group[i] === group && a.hp[i] > 0) near = Math.min(near, Math.hypot(a.view.x[i] - x, a.view.z[i] - z));
    if (t % 60 === 0) seen.push(`${t / 30}:${Math.round(p.health)}`);
    assert.ok(p.health >= 90, `${seen}, goal “${g.s.objective?.goal}”, they stand ${near.toFixed(1)} m from him`);
  }
  if (process.env.SEE) console.log(JSON.stringify({ x, z, told: told / 30, near, knocked: n['harold/knocked'], now: c.tick, seen }));
  assert.ok(told >= 0 && near < 1.6, `told ${told}, near ${near}`);
});
// "Cart batteries to cars" went away the same way, with "They took the batteries."
for (const [where, find] of [['at Harold’s door', /HAROLD = '([^']+)'/], ['of the battery cart', /id: 'batteries',[^]*?goal: '([^']+)'/]] as const) test(`the goal ${where} is not swallowed by what they say meanwhile`, () => {
  // As sameCue() in src/client/ui/index.ts: a word of six letters or more in both.
  const long = (text: string): string[] => text.toLowerCase().match(/[a-zà-ÿ]{6,}/g) ?? [], goal = find.exec(readFileSync(new URL('../../content/missions/02-toll-road/index.ts', import.meta.url), 'utf8'))![1];
  for (const line of Object.values(lines)) if ('line' in line && typeof line.line === 'string') assert.ok(!long(goal).some((w) => long(JSON.stringify(line)).includes(w)), `“${goal}” and ${JSON.stringify(line)}`);
});
