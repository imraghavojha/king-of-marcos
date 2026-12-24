import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { helpless } from '../../src/sim/control.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

test('net, hook, dogs, lamp and grabs never come in a row, and nobody strikes a helpless player', () => {
  const units: UnitId[] = ['netter', 'netter', 'netter', 'hookman', 'hookman', 'dog', 'dog', 'dog', 'lantern', 'lantern', 'levy', 'levy', 'penitent', 'crossbowman'];
  let taken = 0,
    nets = 0;
  for (const players of [1, 2])
    for (let seed = 1; seed <= 5; seed++) {
      const g = new Game(config(seed, players), {
          capacity: 32,
          mission: arena({ day: 3, setup: units.map((unit, i) => ({ spawn: { unit, at: [Math.sin(i * 0.45) * 9, 0, -Math.cos(i * 0.45) * 9] as Vec3, fixed: true } })) }),
        }),
        a = g.s.army,
        last = new Map<number, number>(),
        was = new Map<number, boolean>();
      for (let t = 0; t < 60 * 30; t++) {
        for (const p of g.s.players) if (p.health > 0) p.health = 100;
        const before = a.wind.slice(0, a.view.count);
        g.tick();
        for (const p of g.s.players) {
          const now = helpless(g, p);
          // Somebody begins a blow at a man who cannot defend himself.
          if (was.get(p.id) && now)
            for (let i = 0; i < a.view.count; i++) assert.ok(before[i] || !a.wind[i] || a.target[i] !== p.id, `man ${i} at ${t}`);
          if (now && !was.get(p.id)) {
            const ago = t - (last.get(p.id) ?? -9999);
            assert.ok(ago >= 600, `again after ${ago} ticks`);
            taken++;
          }
          if (now) last.set(p.id, t);
          was.set(p.id, now);
        }
      }
      nets = Math.max(nets, g.s.counters['net/thrown'] ?? 0);
    }
  assert.ok(taken >= 5, `${taken} times`);
  assert.ok(nets <= 2, `${nets} nets`);
});
