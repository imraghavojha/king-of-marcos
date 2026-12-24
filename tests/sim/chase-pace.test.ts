import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { gait, PACE } from '../../src/shared/gait.ts';
import { WAS } from '../../src/shared/stride.ts';
import { Button as B, type UnitId } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

// THE rule for the new way of moving: a chase that was exciting at 7.65 m/s is as exciting at whatever PACE says today. So the same flight is run
// both ways, and what counts is not metres but the seconds he has before they are on him.

const was = gait.on;
after(() => { gait.on = was; });

/** Somebody sprints for 15 s with three of them six metres behind him: seconds he is ahead after 3, 8 and 15 s, and how often he was hit. */
function flight(unit: UnitId, corners: boolean, now: boolean) {
  const at: number[][] = [[], [], []], sprint = now ? PACE.sprint : WAS.sprint;
  let blows = 0;
  gait.on = now;
  for (let seed = 1; seed <= 5; seed++) {
    const g = new Game({ ...config(seed), difficulty: 'regular' }, { capacity: 64, mission: arena({ day: 10, weapons: ['pistol'], setup: [{ spawn: { unit, count: 3, at: [0, 0, 6], fixed: true } }] }) });
    let yaw = 0;
    for (let t = 0; t < 450; t++) {
      if (corners && t && t % 75 === 0) yaw += t % 150 ? 1.3 : -1.3;
      g.input(0, { seq: t + 1, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons: B.sprint });
      g.tick();
      const p = g.s.players[0], a = g.s.army, v = a.view;
      if (p.health < 100) { blows++; p.health = 100; }
      const k = [89, 239, 449].indexOf(t);
      if (k < 0) continue;
      let gap = 999;
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) gap = Math.min(gap, Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]));
      at[k].push(gap / sprint);
    }
  }
  gait.on = was;
  return { ahead: at.map((x) => x.sort((a, b) => a - b)[2]), blows };
}
for (const unit of ['levy', 'manAtArms', 'spearman', 'knight', 'penitent'] as const)
  test(`${unit}: whoever sprints away has as many seconds as he always had`, () => {
    for (const corners of [false, true]) {
      const old = flight(unit, corners, false), now = flight(unit, corners, true), name = `${corners ? 'round corners' : 'straight on'}: ${now.ahead.map((s) => s.toFixed(1))} s for ${old.ahead.map((s) => s.toFixed(1))}`;
      now.ahead.forEach((s, k) => assert.ok(Math.abs(s - old.ahead[k]) < 0.6 + old.ahead[k] * 0.12, name));
      assert.ok(old.blows === 0 && now.blows === 0, name);
    }
  });
test('a dog and a rider still catch up with him, and neither has him in the first seconds', () => {
  for (const unit of ['dog', 'cavalry'] as const) {
    const old = flight(unit, false, false), now = flight(unit, false, true), name = `${unit}: ${now.ahead.map((s) => s.toFixed(1))} s for ${old.ahead.map((s) => s.toFixed(1))}, ${now.blows} blows for ${old.blows}`;
    assert.ok(Math.min(...now.ahead) < Math.min(...old.ahead) + 0.6 && now.ahead[0] > 0.4, name);
    assert.ok(now.blows <= 10, name);
  }
});
