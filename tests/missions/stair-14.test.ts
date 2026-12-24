import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { lines } from '../../content/missions/14-office-hours/lines.ts';
import { OTHER } from '../../content/missions/14-office-hours/stair.ts';

// The open stair of the building site: the marker never stands above a hole.
const level = await levelFor('14-office-hours');
const start = () => { const g = new Game({ seed: 5, mission: '14-office-hours', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); g.runtime.act({ director: false }); return g; };
const run = (g: Game, seconds: number) => { const out = []; for (let i = 0; i < seconds * 30; i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); out.push(...g.tick().events); } return out; };
const column = (g: Game) => { const w = g.world; return [...w.around(-795.2, 264.47, 0.3)].find((j) => w.boxes[j].owner === j && w.boxes[j].panel.kind === 'column' && Math.abs(w.boxes[j].panel.center[1] - 9.46) < 0.3)!; };
const hit = (g: Game, j: number, amount: number) => g.world.damage(g, j, amount, [0, 0, 0], [-795.2, 9.5, 264.2]);
const floor = (g: Game) => g.world.groundHeight(-792.6, 269.4, 25.8);
test('forty bullets into the column that broke after seven, and the stair stands', () => {
  const g = start(); run(g, 0.5);
  const j = column(g), before = g.world.hp[j]; assert.ok(before >= 6000, 'holds ' + before);
  for (let k = 0; k < 40; k++) hit(g, j, 105);
  run(g, 3); assert.ok(floor(g) > 24, 'the landing under the marker is ' + floor(g));
});
test('it has gone all the same: the marker goes to the other stair, and somebody says so at once', () => {
  const g = start(); run(g, 0.5); assert.ok(Math.abs(g.s.objective!.target![0] + 792.6) < 1);
  hit(g, column(g), 60000);
  const events = run(g, 4); assert.ok(floor(g) < 24, 'it fell');
  assert.deepEqual(g.s.objective!.target!.map((v) => Math.round(v)), OTHER.map((v) => Math.round(v)));
  assert.equal(events.filter((e) => e.type === 'line' && e.id === lines.idleSite.line).length, 1);
  assert.ok(g.world.groundHeight(OTHER[0], OTHER[2], 25.8) > 24, 'and there is a floor');
});
