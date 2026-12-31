import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';
import { EIGHT, squad, squads } from './squads.ts';

test('eight men are dangerous to a good shot who stands still, and hit no harder for it', () => {
  const still = squads('still', EIGHT, 16),
    name = JSON.stringify(still);
  assert.ok(still.damage >= 60, name);
  assert.ok(still.worstSecond <= 45, name);
  // Not a sure death either, and moving pays.
  assert.ok(still.diesPercent <= 70, name);
  const moves = squads('moves', EIGHT, 16);
  assert.ok(moves.damage < still.damage * 0.8, JSON.stringify(moves));
});
test('they get there by smoke, by both sides and together', () => {
  const sum: Record<string, number> = {};
  let sides = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const r = squad('still', seed);
    sides += r.sides;
    for (const k in r.counters) sum[k] = (sum[k] ?? 0) + r.counters[k];
  }
  assert.ok(sum['squad/smoke'] >= 8 && sum['squad/rush'] + (sum['squad/reload'] ?? 0) >= 10, JSON.stringify(sum));
  assert.ok(sides / 10 > 1, String(sides / 10));
});
test('against somebody who does not shoot they go round without smoke, and he sees none of them in a queue', () => {
  const g = new Game(config(3), { capacity: 16, mission: arena({ setup: EIGHT.slice(1, 7).map((unit, i) => ({ spawn: { unit, at: [(i - 2.5) * 1.2, 0, -20] as [number, number, number], fixed: true } })) }) }),
    v = g.s.army.view;
  let widest = 0;
  for (let t = 0; t < 270; t++) {
    g.s.players[0].health = 100;
    g.tick();
    const p = g.s.players[0].position,
      angles = [...Array(v.count).keys()].map((i) => Math.atan2(v.x[i] - p[0], -(v.z[i] - p[2])));
    widest = Math.max(widest, Math.max(...angles) - Math.min(...angles));
  }
  assert.equal(g.s.smoke.length, 0);
  assert.ok(widest > 1.9, `${widest} rad between the outermost`);
});
test('the same squad twice, also through a checkpoint', () => {
  const play = (save: boolean) => {
    const g = new Game(config(6), { capacity: 16, mission: arena({ weapons: ['carbine'], setup: EIGHT.map((unit, i) => ({ spawn: { unit, at: [(i - 3.5) * 1.3, 0, -20] as [number, number, number], fixed: true } })) }) });
    for (let t = 0; t < 200; t++) {
      g.s.players[0].health = 100;
      g.s.kit[0].frame.buttons = t % 25 < 3 ? 1 : 0;
      if (t === 90) { const s = g.save(); if (save) g.restore(s); }
      g.tick();
    }
    return [...g.s.army.view.x.slice(0, 8), ...g.s.army.view.z.slice(0, 8)];
  };
  assert.deepEqual(play(true), play(false));
});
