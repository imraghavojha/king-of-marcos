import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { HOLD } from '../../src/sim/nerve.ts';
import { arena, building, config, wall } from './arenas.ts';

test('who takes the place of the fallen does not come alone, and the two come from different sides', () => {
  let alone = 0, together = 0, wide = 0, shouts = 0;
  for (const seed of [3, 4, 5]) {
    const at: Vec3[] = [[0, 0, -20], [16, 0, -10], [-16, 0, -10]];
    const g = new Game(config(seed), { capacity: 48, mission: arena({ setup: at.map((at) => ({ spawn: { unit: 'levy' as UnitId, count: 8, at, fixed: true } })) }) }), a = g.s.army, b = a.view, was = new Uint8Array(48);
    let last = -999, from = 0;
    for (let t = 0; t < 1200; t++) {
      const p = g.s.players[0];
      p.health = 100;
      p.position = [0, 0, 0];
      g.tick();
      // He shoots whoever has come within four metres.
      if (t % 24 === 0) for (let i = 0; i < b.count; i++) if (a.hp[i] > 0 && Math.hypot(b.x[i], b.z[i]) < 4) { wound(g, i, 500, [0, 0, 0], 'bullet'); break; }
      const now: number[] = [];
      for (let i = 0; i < b.count; i++) { if (a.cast[i] && !was[i] && a.hp[i] > 0) now.push(Math.atan2(b.x[i], b.z[i])); was[i] = a.cast[i]; if (t > 150 && a.hold[i] === HOLD.shout) shouts++; }
      if (t < 150) continue;
      for (const w of now) {
        if (t - last < 45) { together++; if (Math.abs(Math.atan2(Math.sin(w - from), Math.cos(w - from))) > 0.6) wide++; } else alone++;
        last = t;
        from = w;
      }
    }
  }
  assert.ok(together >= alone, `${together} with somebody, ${alone} alone`);
  assert.ok(wide > together * 0.4, `${wide} of ${together} from another side`);
  assert.ok(shouts > 0, 'one calls it out');
});

test('a group that gets no further breaks up within a second: one kneels, one shouts, one looks for another way', () => {
  // A yard without a gate, and he stands in the middle of it.
  for (const unit of ['levy', 'manAtArms'] as UnitId[]) {
  const solid = { health: 1e9 }, g = new Game(config(4), { capacity: 32, buildings: [building(wall([0, 1.6, -7], [7, 1.6, 0.15], solid), wall([0, 1.6, 7], [7, 1.6, 0.15], solid), wall([7, 1.6, 0], [0.15, 1.6, 7], solid), wall([-7, 1.6, 0], [0.15, 1.6, 7], solid))],
    mission: arena({ setup: [{ spawn: { unit, count: 9, at: [0, 0, -12] as Vec3, fixed: true } }] }) }), a = g.s.army, seen = new Set<number>();
  for (let t = 0; t < 600; t++) {
    Object.assign(g.s.players[0], { health: 100, position: [0, 0, 0] });
    g.tick();
    for (let i = 0; i < a.view.count; i++) if (a.hold[i]) seen.add(a.hold[i]);
  }
  assert.ok((g.s.counters['sim/breaksUp'] ?? 0) > 0, 'they break up');
  assert.ok(seen.has(HOLD.low) && seen.has(HOLD.shout), `${unit} holds: ${[...seen]}`);
  }
});
