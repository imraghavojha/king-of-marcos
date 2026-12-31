import { wound } from '../../src/sim/combat.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { noticed } from '../../src/sim/nerve.ts';
import { anim } from '../../src/sim/state.ts';
import { Button as B, type UnitId } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';
import { backTurned } from './fights.ts';
import { gait } from './clock.ts';

const contingents = [undefined, 'pilgrims', 'redBoar', 'orsola', 'guild', 'lantern', 'household'] as const;

test('a column with its back to the gun starts within 0.3 s and has turned after one second', () => {
  for (const contingent of contingents)
    for (const way of [{ pose: 'guard' as const }, { pose: 'talk' as const }, { passive: true }])
      for (const seed of [5, 6, 7]) {
        const r = backTurned({ ...way, contingent, seed }),
          name = JSON.stringify({ contingent, ...way, seed, r });
        assert.ok(r.near >= 12, name);
        assert.ok(r.slowest <= 0.3, name);
        assert.ok(r.slowest > 0, 'not all in the same instant ' + name);
        // The hunters of Saint Orsola run round him instead (MANNERS.md), and look where they run.
        assert.ok(r.facingAfterOneSecond + (contingent === 'orsola' ? r.runningAfterOneSecond : 0) >= (gait.on ? 0.6 : 0.65), name);
      }
});

function one(unit: UnitId, extra: object = {}, count = 1, at: [number, number, number] = [0, 0, -9]) {
  return new Game(config(3), {
    capacity: 700,
    mission: arena({ weapons: ['pistol'], setup: [{ spawn: { unit, at, count, fixed: true, pose: 'guard', ...extra } }] }),
  });
}
function shot(g: Game, ticks: number) {
  // Straight up: the noise alone has to do it.
  Object.assign(g.s.kit[0].frame, { buttons: B.fire, pitch: 1.4 });
  g.tick();
  g.s.kit[0].frame.buttons = 0;
  for (let i = 1; i < ticks; i++) g.tick();
}

test('the start runs down a long column instead of reaching everybody at once', () => {
  const g = one('levy', {}, 600, [0, 0, -6]),
    a = g.s.army,
    started = new Map<number, number>();
  shot(g, 1);
  for (let t = 0; t < 60; t++) {
    g.tick();
    for (let i = 0; i < a.view.count; i++) if (a.flinch[i] && !started.has(i)) started.set(i, t);
  }
  const mean = (lo: number, hi: number) => {
    const list = [...started].filter(([i]) => Math.hypot(a.view.x[i], a.view.z[i]) >= lo && Math.hypot(a.view.x[i], a.view.z[i]) < hi).map(([, t]) => t);
    assert.ok(list.length > 5, `${lo} to ${hi} m: ${list.length}`);
    return list.reduce((x, y) => x + y, 0) / list.length;
  };
  assert.ok(mean(18, 23) > mean(4, 9) + 5);
});

test('a big host turns to the gun but sends only some of its men at a time', () => {
  const g = one('manAtArms', {}, 300),
    a = g.s.army;
  shot(g, 60);
  let up = 0;
  for (let i = 0; i < a.view.count; i++) if (noticed(g, i)) up++;
  assert.ok(up >= 6 && up <= 10, String(up));
});

test('calm men look up and stay out of it until they are hurt', () => {
  const g = one('levy'),
    a = g.s.army;
  a.calm[0] = 1;
  a.view.yaw[0] = 0;
  shot(g, 30);
  assert.ok(a.view.pose[0]);
  assert.ok(Math.abs(Math.abs(a.view.yaw[0]) - Math.PI) < 0.3);
  a.hp[0] -= 5;
  for (let i = 0; i < 20; i++) g.tick();
  assert.equal(a.view.pose[0], 0);
});

test('steady fire does not freeze a crowd', () => {
  const g = one('manAtArms', { pose: undefined }, 12, [0, 0, -14]),
    a = g.s.army;
  let frozen = 0,
    all = 0;
  for (let t = 0; t < 300; t++) {
    Object.assign(g.s.kit[0].frame, { buttons: t % 8 ? 0 : B.fire, pitch: 1.4 });
    g.s.players[0].health = 100;
    g.s.players[0].ammo = 9;
    g.tick();
    if (t < 60) continue;
    for (let i = 0; i < a.view.count; i++, all++) if (a.view.anim[i] === anim.stagger) frozen++;
  }
  assert.ok(frozen / all < 0.12, String(frozen / all));
});

test('the same fight twice gives the same army, also through a checkpoint', () => {
  const play = (save: boolean) => {
    const g = one('levy', { contingent: 'pilgrims' }, 60);
    for (let t = 0; t < 150; t++) {
      Object.assign(g.s.kit[0].frame, { buttons: t % 20 === 5 ? B.fire : 0 });
      if (t === 12) { const s = g.save(); if (save) g.restore(s); }
      g.tick();
    }
    const v = g.s.army.view;
    return [...v.x.slice(0, v.count), ...v.yaw.slice(0, v.count), ...v.anim.slice(0, v.count)];
  };
  assert.deepEqual(play(false), play(false));
  assert.deepEqual(play(true), play(false));
});

test('a posed man who is hit and lives gets up, instead of standing there for good', () => {
  for (const amount of [30, 90]) {
    const g = one('manAtArms'),
      a = g.s.army,
      b = a.view;
    g.tick();
    wound(g, 0, amount, [0, 0, -1], 'bullet');
    for (let t = 0; t < 45; t++) {
      g.s.players[0].health = 100;
      g.tick();
    }
    assert.equal(b.pose[0], 0, `after ${amount}`);
    assert.ok(a.stun[0] < 6);
  }
});
