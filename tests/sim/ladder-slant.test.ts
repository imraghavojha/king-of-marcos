import assert from 'node:assert/strict';
import test from 'node:test';
import { flatWorld, newMotion, stepMovement, type MovementWorld } from '../../src/shared/movement.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const foot: [number, number, number] = [0, 0, 0], height = 4;
const world: MovementWorld = {
  ...flatWorld,
  ladderAt: (x, y, z) => (y >= -0.2 && y < height && x * x + z * z < 0.36 ? { foot, height } : undefined),
  ladder: (x, y, z) => y >= -0.2 && y < height && x * x + z * z < 0.36,
};

/** Walks 40 ticks from `at`, going the way `heading` with the stick held `slant` radians off straight ahead. How high he got. */
function walk(at: [number, number], heading: number, slant: number) {
  const g = new Game(config(), { mission: arena() });
  let p = { ...g.s.players[0], position: [at[0], 0, at[1]] as [number, number, number], motion: newMotion(), yaw: heading + slant }, high = 0;
  for (let seq = 1; seq <= 40; seq++) {
    const next = stepMovement(p, { seq, moveX: Math.sin(slant), moveY: Math.cos(slant), yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 }, world);
    p = { ...next, motion: next.motion! };
    high = Math.max(high, p.position[1]);
  }
  return high;
}

test('whoever presses slantwise at a ladder climbs it, from every side', () => {
  for (let k = 0; k < 12; k++)
    for (const slant of [-0.75, -0.6, -0.3, 0, 0.3, 0.6, 0.75]) {
      const a = (k * Math.PI) / 6;
      // Forward is (-sin yaw, -cos yaw), so this heading leads from the ring to the foot.
      assert.ok(walk([Math.sin(a) * 1.1, Math.cos(a) * 1.1], a, slant) > 1, `from ${k * 30} degrees with the stick ${slant} off`);
    }
});

test('whoever only passes the foot of a ladder with the stick to the side stays on the ground', () => {
  for (const slant of [-1.4, 1.4]) assert.equal(walk([0.45, 1.1], 0, slant), 0);
});
