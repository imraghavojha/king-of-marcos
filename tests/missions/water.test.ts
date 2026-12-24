import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { MEN } from '../../content/missions/07-high-water/bed.ts';
import { areas, DAM, wedges } from '../../content/missions/07-high-water/places.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Mission 7 on the real ground, because its river is the mission. One test for each way it can be played wrongly.
const level = await levelFor('07-high-water');
function start(players = 1) {
  return new Game({ seed: 5, mission: '07-high-water', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: 'raghav' as const })) }, level());
}
const LAWN: Vec3 = [490, -41.2, 128], WEST: Vec3 = [440, -41.2, 90];
function run(g: Game, seconds: number, at?: Vec3, buttons = 0) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const p = g.s.players[0];
    if (at) { p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]]; p.velocity = [0, 0, 0]; p.health = 100; }
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const beside = (k: number): Vec3 => [wedges[k][0], -41.35, 44.6];
const inBed = (g: Game) => { let n = 0; for (let i = 0; i < MEN; i++) if (g.s.army.hp[i] > 0) n++; return n; };

test('everybody has a place to stand, and the bed is full of men', () => {
  const g = start();
  assert.deepEqual(problems(g), []);
  assert.equal(inBed(g), MEN);
  run(g, 20);
  assert.equal(inBed(g), MEN);
});
test('two wedges are enough, and the river takes everybody who stands in it', () => {
  const g = start();
  assert.ok(said(run(g, 9, beside(1), Button.use), 'dam/jet1'));
  assert.equal(act(g), 'dam');
  assert.ok(said(run(g, 9, beside(0), Button.use), 'dam/groan'));
  const events = run(g, 58, LAWN);
  assert.ok(said(events, 'dam/breaks') && said(events, 'wave/after'));
  assert.ok(inBed(g) < 20, `${inBed(g)} men are still alive`);
  assert.equal(act(g), 'after');
  assert.ok(said(run(g, 14, LAWN), 'complete'));
});
test('the third wedge does it at once', () => {
  const g = start();
  for (const k of [2, 1, 0]) run(g, 9, beside(k), Button.use);
  assert.ok(said(run(g, 8, LAWN), 'dam/breaks'));
});
test('an explosion takes a wedge out, and whoever starts at the dam has skipped nothing', () => {
  const g = start();
  run(g, 1, [464, -41.35, 44.6]);
  assert.equal(act(g), 'dam');
  g.runtime.act({ blast: [464.2, -42.4, 46.4], radius: 6, kind: 'dynamite' });
  assert.ok(said(run(g, 1, LAWN), 'dam/first') || g.runtime.used('wedge1'));
  assert.equal(inBed(g) > MEN * 0.9, true);
});
test('left alone with one wedge out, the crew drives it back in', () => {
  const g = start();
  run(g, 9, beside(2), Button.use);
  g.runtime.act({ spawn: { unit: 'engineer', at: areas.crown.center, group: 'crew', pose: 'work', fixed: true } });
  assert.ok(said(run(g, 46, LAWN), 'dam/mended2'));
  assert.ok(g.runtime.prop('wedge2')?.active);
  assert.ok(said(run(g, 9, beside(2), Button.use), 'dam/jet2'), 'and it can be taken out again');
});
test('the wave does not kill a player who is in its way', () => {
  const g = start();
  for (const k of [2, 1, 0]) run(g, 9, beside(k), Button.use);
  const p = g.s.players[0];
  g.s.army.hp.fill(0);
  p.position = [474, -44, 104];
  p.health = 100;
  for (let i = 0; i < 14 * 30; i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.ok(p.health > 0, 'alive');
});
test('a checkpoint puts the dam back', () => {
  const g = start(), base = g.world.panelBase(DAM)!, stands = () => g.world.blocked(464, -43, 44.6, 0.3, 1.5);
  run(g, 1, beside(1));
  const save = g.save();
  for (const k of [2, 1, 0]) run(g, 9, beside(k), Button.use);
  run(g, 8, WEST);
  assert.ok(!stands());
  g.restore(save);
  run(g, 0.2, WEST);
  assert.ok(stands() && g.world.hp[base] > 0);
  assert.equal(inBed(g), MEN);
});
