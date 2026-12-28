import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

type Stop = [reward: string, fork: Vec3, find: Vec3];

/** Check the walk itself, not just a radius through a wall. The way back
 * stays in sight at standing eye height, including midway through the trip. */
export function detours(mission: string, act: string, stops: Stop[], use?: string) {
  const built = existsSync('assets/built/' + INDEX_PATH);
  test(mission + ' / ' + act + ' — every optional find has a clear way out', { skip: !built && 'requires the built city' }, async () => {
    const { game } = new Session({ mission, act, seed: 1, players: [{ id: 0, character: CHARACTERS[0], name: '' }] }, (await levelFor(mission))());
    if (use) {
      game.tick();
      game.runtime.activate(game.mission.props!.findIndex(p => p.id === use));
      game.tick();
    }
    const w = game.world;
    for (const [reward, [x, y, z], [X, Y, Z]] of stops) {
      const label = reward + ' at ' + [X, Y, Z], steps = Math.ceil(Math.hypot(X - x, Z - z) * 4);
      assert.ok(game.s.pickups.some(p => p.reward === reward && Math.hypot(p.position[0] - X, p.position[1] - Y, p.position[2] - Z) < 0.1), label + ' missing');
      assert.ok(steps > 12 && steps <= 100, label + ' outside a short detour');
      assert.ok(!w.covered(x, y + 1.6, z, X, Y + 0.16, Z), label + ' cannot be seen from the fork');
      let last = y;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps, a = x + (X - x) * u, b = z + (Z - z) * u, h = w.groundHeight(a, b, last + 0.65);
        assert.ok(Math.abs(h - last) <= 0.27 && !w.blocked(a, h + 0.03, b, 0.33, 1.75), label + ' blocked at ' + [a, h, b]);
        assert.ok(!w.covered(a, h + 1.6, b, x, y + 1.2, z), label + ' loses the way back at ' + [a, h, b]);
        last = h;
      }
      assert.ok(Math.abs(last - Y) < 0.1, label + ' off the ground');
    }
  });
}
