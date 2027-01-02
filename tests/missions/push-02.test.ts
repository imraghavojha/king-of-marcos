import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { gateFalls } from '../../content/missions/02-toll-road/road.ts';
import { stalled } from '../../content/missions/02-toll-road/stall.ts';

// The blind player of 2 January held E at Walt's car for eight seconds: the others pushed, it rolled away from him, and he stood on the fallen gate with his hands empty.
const level = await levelFor('02-toll-road');
for (const [name, back, side] of [['straight behind it', 1.9, 0], ['to one side', 1.2, 1.7]] as const) test(`who holds E at Walt’s car goes to it and stays at it while it rolls: ${name}`, () => {
  const g = new Game({ seed: 5, mission: '02-toll-road', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], c = g.runtime;
  c.act({ goto: 'stall' }); gateFalls(c);
  for (const v of g.s.vehicles) v.occupants = [];
  p.vehicle = null; p.velocity = [0, 0, 0]; p.position = [2560, g.world.groundHeight(2560, -407, -30), -407];
  const tick = (buttons = 0, yaw = -Math.PI / 2) => { p.health = 100; for (const group of ['rush', 'toll']) { const k = g.s.army.groups.indexOf(group); for (let i = 0; i < g.s.army.view.count; i++) if (g.s.army.group[i] === k) g.s.army.hp[i] = 0; } g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons }); g.tick(); };
  for (let t = 0; t < 70 * 30 && !(stalled(c) && g.s.counters['stall/all'] !== undefined); t++) tick();
  assert.ok(stalled(c));
  const at = () => c.prop('stall/push')!.position, far = () => Math.hypot(at()[0] - p.position[0], at()[2] - p.position[2]);
  p.position = [at()[0] - back, g.world.groundHeight(at()[0] - back, at()[2] + side, at()[1]), at()[2] + side]; p.velocity = [0, 0, 0];
  const from = at()[0], seen: string[] = [];
  let hands = 0, ticks = 0, jump = 0;
  for (let t = 0; t < 40 * 30 && stalled(c); t++) {
    const was = [...p.position]; tick(Button.use); ticks++;
    jump = Math.max(jump, Math.hypot(p.position[0] - was[0], p.position[2] - was[2]));
    if (t > 60) hands += far() < 1 ? 1 : 0;
    if (t % 30 === 0) seen.push(`${far().toFixed(2)} ${p.use} ${c.work('stall/push').toFixed(2)} y${p.position[1].toFixed(2)}`);
  }
  if (process.env.SEE) console.log(seen.join('\n'), 'from', from, 'jump', jump);
  assert.ok(ticks > 90 && hands > (ticks - 61) * 0.9, `his hands are on it for ${hands} of ${ticks - 61} ticks: ${seen}`);
  assert.ok(jump < 0.25, `he walks there and is not put there: ${jump} m in one tick`);
});
