import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { DEAD, LEGS } from '../../src/sim/body.ts';
import { wound } from '../../src/sim/combat.ts';
import { topple } from '../../src/sim/kick.ts';
import { spared } from '../../src/sim/control.ts';
import { guardOf } from '../../src/sim/pressure.ts';
import { arena, config } from './arenas.ts';

const UP = ANIMS.indexOf('getUp');
const men = (units: [UnitId, Vec3][], seed = 5) => new Game(config(seed), { capacity: 32, mission: arena({ setup: units.map(([unit, at]) => ({ spawn: { unit, at, fixed: true } })) }) });

test('whoever has come within reach begins a blow within 0.4 s, unless somebody else is striking or he has just struck', () => {
  const waits: number[] = [];
  for (const seed of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
    for (const unit of ['levy', 'manAtArms', 'knight', 'sergeant'] as UnitId[]) {
      const g = men([[unit, [0, 0, -8]], [unit, [7, 0, -6]], [unit, [-7, 0, -7]]], seed), a = g.s.army, b = a.view, since = [0, 0, 0];
      for (let t = 0; t < 450; t++) {
        g.s.players[0].health = 100;
        g.tick();
        const striking = [0, 1, 2].some((i) => a.wind[i]), p = g.s.players[0].position, rests = g.s.time < (g.s.counters['fall/rest/0'] ?? 0) || g.s.time < (g.s.counters['jostle/grace/0'] ?? 0)
          // 0.7 s of peace after a hard push (drive.test.ts).
          || g.s.time < (guardOf(g, g.s.players[0]).still ?? 0);
        for (let i = 0; i < 3; i++) {
          if (a.wind[i] || a.press[i]) { if (since[i]) waits.push(since[i]); since[i] = 0; }
          else if (Math.hypot(b.x[i] - p[0], b.z[i] - p[2]) > 1.7 || a.delay[i] || a.stun[i]) since[i] = 0;
          // Nor while somebody else has hold of him (control.ts).
          else if (!striking && !rests && !spared(g, g.s.players[0], i)) since[i]++;
        }
      }
    }
  assert.ok(waits.length > 15, `${waits.length} blows`);
  waits.sort((x, y) => x - y);
  assert.ok(waits[Math.floor(waits.length * 0.95)] <= 12, `ticks: ${waits.slice(-8)}`);
});

test('who plays dead bears a second shot and lies still', () => {
  const g = men([['levy', [0, 0, -14]]]), a = g.s.army;
  g.tick();
  a.maimed[0] |= DEAD;
  g.events.length = 0;
  wound(g, 0, 20, [0, 0, -4], 'bullet');
  assert.ok(a.hp[0] > 0 && !a.stun[0]);
  assert.ok(!g.events.some((e) => e.type === 'body' && e.what === 'stagger'));
});

test('nobody who was down is on his feet again in under 1.2 s', () => {
  const g = men([['levy', [0, 0, -9]], ['levy', [3, 0, -14]]]), a = g.s.army, b = a.view;
  g.tick();
  assert.ok(topple(g, 0, 0, -1, 4));
  let rose = 0, told = -1;
  for (let t = 0; t < 200 && (a.thrown[0] || !t); t++) {
    g.tick();
    if (b.anim[0] === UP) rose++;
    if (g.events.some((e) => e.type === 'body' && e.what === 'up' && e.who === b.id[0])) told = rose;
  }
  assert.ok(rose >= 35, `${rose} ticks`);
  assert.ok(told >= 0 && told <= 1, 'told when he begins, so that the body on the screen has as long');
  // A leg shot: from one knee, and he limps.
  a.maimed[1] |= 1 | 4 | 16;
  a.kneeUntil[1] = g.s.time + 3;
  let knee = 0;
  for (let t = 0; t < 40; t++) { g.tick(); if (b.anim[1] === UP) knee++; }
  assert.ok(knee >= 18, `${knee} ticks`);
  assert.ok(a.maimed[1] & LEGS);
});

test('a thief with somebody\'s gun, whom one has by the collar, uses his club and not nothing', () => {
  let longest = 0, blows = 0;
  for (const seed of [5, 6, 7, 8]) {
    const g = new Game(config(seed), { capacity: 32, mission: { ...arena({ setup: [{ spawn: { unit: 'looter', at: [0, 0, -6], fixed: true } }] }), day: 12 } }), a = g.s.army, b = a.view, p = g.s.players[0];
    g.tick();
    a.loot[0] = 1;
    let run = 0, was = 0;
    for (let t = 0; t < 300; t++) {
      p.health = 100;
      p.position[0] = b.x[0] + 1.2;
      p.position[2] = b.z[0];
      g.tick();
      assert.ok(!g.events.some((e) => e.type === 'shot'), 'no shot at arm\'s length');
      if (a.wind[0] && !was) blows++;
      was = a.wind[0];
      run = was ? 0 : run + 1;
      longest = Math.max(longest, run);
    }
  }
  assert.ok(blows >= 12, `${blows} blows`);
  assert.ok(longest <= 40, `${longest} ticks of nothing`);
});

test('a peace that a mission has asked for holds, also for whoever has just come within reach', () => {
  for (const unit of ['levy', 'manAtArms', 'sergeant'] as UnitId[])
    for (const seed of [5, 6, 7]) {
      const g = men([[unit, [0, 0, -2]], [unit, [2, 0, -2]], [unit, [-2, 0, -2]]], seed), a = g.s.army, p = g.s.players[0];
      g.tick();
      const guard = guardOf(g, p), until = g.s.time + 150;
      guard.strike = guard.shot = until;
      const was = [0, 1, 2].map((i) => a.wind[i]);
      while (g.s.time < until - 1) {
        p.health = 100;
        g.tick();
        for (let i = 0; i < 3; i++) {
          assert.ok(!a.wind[i] || was[i], `${unit} ${seed}: a blow begins ${until - g.s.time} ticks before the end`);
          was[i] = a.wind[i];
        }
      }
    }
});
