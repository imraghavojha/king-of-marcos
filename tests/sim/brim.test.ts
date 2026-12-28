import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

const GOES = ['walk', 'run'].map((a) => ANIMS.indexOf(a as never));
test('nobody walks on over an edge on air: he pulls up, goes over with a scream or finds his way down', () => {
  let stood = 0, fell = 0, air = 0;
  for (const seed of [3, 4, 5, 6]) {
    // A floor 3.4 m up, and the player below in front of it.
    const at: Vec3 = [0, 3.5, -12], g = new Game(config(seed), {
      capacity: 32, buildings: [building(wall([0, 3.4, -12], [7, 0.1, 6], { health: 1e9 }))],
      mission: arena({ setup: [{ spawn: { unit: 'levy' as UnitId, count: 6, at, fixed: true } }] }),
    }), a = g.s.army, b = a.view, off = new Int32Array(8), was = new Uint8Array(8);
    for (let t = 0; t < 420; t++) {
      g.s.players[0].health = 100;
      g.tick();
      for (let i = 0; i < b.count; i++) {
        if (!(a.hp[i] > 0)) { if (!was[i] && b.y[i] < 2) { was[i] = 1; } continue; }
        const above = b.y[i] - g.world.groundHeight(b.x[i], b.z[i], b.y[i] + 0.4);
        off[i] = above > 0.6 && GOES.includes(b.anim[i]) ? off[i] + 1 : 0;
        air = Math.max(air, off[i]);
      }
    }
    stood += g.s.counters['sim/atEdge'] ?? 0;
    fell += (g.s.counters['sim/overEdge'] ?? 0) + (g.s.counters['sim/downEdge'] ?? 0);
  }
  assert.ok(air <= 2, `${air} ticks on air in his stride`);
  assert.ok(stood > 0, 'somebody pulls up');
  assert.ok(fell > 0, 'and nobody stays up there for ever');
});
