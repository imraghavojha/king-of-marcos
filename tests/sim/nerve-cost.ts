// Milliseconds per whole tick: 300 men close by, and a full host of 3,000.
// Other work on the machine inflates it, so run it next to an older copy to compare.
import { Game } from '../../src/sim/index.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

for (const [count, players] of [[300, 1], [300, 4], [3000, 4]]) {
  const units = ['levy', 'manAtArms', 'spearman', 'crossbowman', 'penitent', 'knight'] as const;
  const g = new Game(config(3, players), {
    mission: arena({ weapons: ['carbine'], setup: units.map((unit, k) => ({ spawn: { unit, count: count / 6, fixed: true, at: [(k - 2.5) * 9, 0, -14 - (k % 2) * 6] as Vec3 } })) }),
    buildings: [building(wall([-8, 1.5, -8]), wall([8, 1.5, -8]))],
  });
  const times: number[] = [];
  for (let t = 0; t < 900; t++) {
    for (let j = 0; j < players; j++) {
      const p = g.s.players[j];
      p.health = 100; p.stance = 'stand'; p.ammo = 20;
      // Over their heads, so the last tick costs as much as the first.
      Object.assign(g.s.kit[j].frame, { buttons: B.fire, pitch: 0.5 });
    }
    const a = performance.now();
    g.tick();
    if (t >= 150) times.push(performance.now() - a);
  }
  times.sort((x, y) => x - y);
  const p = (q: number) => +times[Math.floor(times.length * q)].toFixed(3);
  console.log(JSON.stringify({ count, players, p10: p(0.1), p50: p(0.5), p95: p(0.95) }));
}
