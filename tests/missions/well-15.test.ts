import assert from 'node:assert/strict';
import test from 'node:test';
import '../../tools/lab/gait.ts';
import { Game } from '../../src/sim/index.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { STAIRS } from '../../content/missions/15-open-gym/blanco.ts';

// Nobody who jumps on the last two flights of Blanco Hall, or on the landing between them, ends in the cellar: nothing lies overhead there that
// would stop him, so the rail is a grille. From every place around both wells, towards the well in five directions. Over the house's own rails on the
// landings (23.7, 26.5, 29.4 and 32.3) one can still climb; the men throw their casks over them. Those are counted and printed, not refused.
const level = await levelFor('15-open-gym');
for (const side of ['west', 'east'] as const) test(`the stairwell: no jump leads over the grille of the last flights: ${side}`, () => {
  const g = new Game({ seed: 5, mission: '15-open-gym', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  g.tick(); g.runtime.act({ goto: 'officers' }); for (let t = 0; t < 45; t++) g.tick();
  const { world } = g, [X, , Z] = STAIRS[side].well, start = structuredClone(g.s.players[0]) as PlayerState, falls = new Map<string, number>(), first: string[] = [];
  let places = 0;
  for (let y = 23.7; y < 33; y += 0.35) for (let x = -3.5; x <= 3.5; x += 0.35) for (let z = -3.5; z <= 3.5; z += 0.35) {
    const at = [X + x, y, Z + z], floor = (dx: number, dz: number) => world.groundHeight(at[0] + dx, at[2] + dz, y + 0.2), h = floor(0, 0);
    // One floor of this height, wide enough to stand on, and room for him.
    if (h < y - 0.15 || h >= y + 0.2 || [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].some(([a, b]) => Math.abs(floor(a, b) - h) > 0.3) || world.blocked(at[0], h + 0.02, at[2], 0.3, 1.75)) continue;
    places++;
    for (const turn of [-1.1, -0.5, 0, 0.5, 1.1]) for (const duck of [false, true]) {
      const yaw = Math.atan2(x, z) + turn;
      let p: PlayerState = { ...structuredClone(start), position: [at[0], h, at[2]] as Vec3, velocity: [0, 0, 0], yaw, stance: 'stand', health: 100 };
      for (let t = 0; t < 75; t++) {
        const jump = t % 25 === 3 ? B.jump : 0;
        p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: jump | (duck && t % 25 > 6 ? B.crouch : 0), weaponSlot: 0 }, world as never);
        if (p.position[1] < h - 4) { const key = `${h.toFixed(1)}`; falls.set(key, (falls.get(key) ?? 0) + 1); if (first.length < 12) first.push(`${at.map((v) => v.toFixed(1)).join()} turn ${turn}${duck ? ' ducks' : ''}`); break; }
      }
    }
  }
  const all = [...falls.values()].reduce((a, b) => a + b, 0);
  console.log(`${side}: ${places} places, ${all} jumps end in the well${all ? `, by height ${[...falls].map(([k, n]) => `${k}: ${n}`).join(', ')}; ${first.join(' | ')}` : ''}`);
  assert.ok(places > 200, 'the stairs are there');
  assert.deepEqual([...falls].filter(([h]) => +h > 29.45 && +h < 32.25), []);
});
