import { army } from '../../src/sim/state.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../src/shared/types.ts';
import { AIR, flies, HOLDS, launch, jumpers } from '../../content/missions/11-last-mile/jumpers.ts';
import { overhead, STOREYS, uv } from '../../content/missions/11-last-mile/headroom.ts';

test('garage jumps have one push, constant horizontal speed, one apex and a descending touchdown', () => {
  assert.ok(AIR >= 15 && AIR <= 21);
  for (const aim of Object.values(HOLDS)) {
    const foot: Vec3 = [Math.sign(aim[0]) * 2.44, -0.24, aim[2] + 2.35];
    const speed = launch(foot, aim);
    const air = Array.from({ length: AIR + 1 }, (_, i) => flies(foot, speed, i));
    assert.deepEqual(air[0], foot);
    assert.ok(Math.hypot(...air[AIR].map((a, i) => a - aim[i])) < 1e-6);
    assert.ok(speed[1] > 0 && speed[1] - 9.81 * AIR / 30 < 0);
    assert.ok(Math.abs(speed[0]) < 4 && -speed[2] > 3 && -speed[2] < 4);
    for (let i = 1; i < AIR; i++) {
      for (const d of [0, 1, 2]) {
        const pull = (air[i + 1][d] - 2 * air[i][d] + air[i - 1][d]) * 900;
        assert.ok(Math.abs(pull + (d === 1 ? 9.81 : 0)) < 1e-6);
      }

      if (aim[1] < 1) assert.ok(Math.abs(air[i][0]) >= 1.36, 'outside the boards');
    }
  }
});

test('the UP board, EXIT boards, cross beams, slab and ramp above all count, the open roof does not', () => {
  const high = STOREYS[3];
  for (const [u, v, depth] of [[-2, 0, 0.986], [-8, -10, 0.97], [45, 9, 0.97], [12, 7, 0.54], [10, 6, 0.29]]) {
    const foot = uv(u, v, high - 2 - depth);
    assert.equal(overhead(foot, 1.99), 0);
    assert.ok(Math.abs(overhead(foot, 2.01) - 0.01) < 1e-6);
  }
  assert.ok(overhead(uv(10, 0, STOREYS[2] - 1), 2) > 0);
  assert.equal(overhead(uv(10, 0, STOREYS[2] + 2.6), 2), 0);
});

test('a midair hit breaks the jump without borrowing the truck velocity, dead or alive', () => {
  for (const hp of [0, 64]) {
    const a = army(2), v = a.view;
    v.count = 1;
    v.id[0] = 8;
    a.max[0] = a.hp[0] = 100;
    const counters = { 'jump/0': 8, 'jump/0/x': -2.44, 'jump/0/y': 0, 'jump/0/z': 2, 'jump/0/vx': 3.2, 'jump/0/vy': 6, 'jump/0/vz': -3.35 };
    const course = { state: { starts: [1] }, piece: () => 0, pose: () => ({ p: [0, 0, 7], r: [1, 0, 0, 0, 1, 0, 0, 0, 1] }) };
    const g = { s: { army: a, vehicles: [{ id: 9, tag: 'ride', held: 1 }], counters }, world: { course } };
    const step = (tick: number) => jumpers({ g, counters, players: [{}], tick } as unknown as MissionContext, [{ t: 2, side: -1, hold: HOLDS.roof }], 10);
    step(50);
    assert.equal(a.deck[0], 0);
    a.hp[0] = hp;
    a.vx[0] += 1;
    step(51);
    assert.equal(!!a.thrown[0], !!hp);
    assert.equal(a.passive[0], 0);
    assert.ok(Math.abs(a.vx[0] - 4.2) < 1e-5 && Math.abs(a.vz[0] + 3.35) < 1e-5);
    assert.ok(Math.abs(a.vy[0] - (6 - 9.81 * 10 / 30)) < 1e-5);
    step(61);
    assert.equal(a.deck[0], 0);
    assert.equal('jump/0/lands' in counters, false);
  }
});
