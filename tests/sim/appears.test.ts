// A set piece that is suddenly there, like the body of a wagon that has come to a stand (Mission 16, the wall), eases whoever stands in it out of itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CourseDef } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const course: CourseDef = { pieces: [{ id: 'wagon', at: [0, 0, 0], late: true, keys: [], blocks: [{ at: [0, 2.95, 0] as Vec3, half: [2.2, 2.8, 2.5] as Vec3, look: 'none', holds: true }] }] };

test('the body of a wagon that has come to a stand moves nobody 1.5 m in one tick, and nobody sticks in it', () => {
  for (const at of [[1.2, 0, 0.4], [0.6, 0, -0.9], [-0.4, 0, 2], [0, 0, 0]] as Vec3[]) for (const duck of [0, 16]) for (const moveY of [0, 1]) {
    const g = new Game(config(), { mission: arena({ start: at, course }) }), p = g.s.players[0];
    let most = 0, out = 0, before: Vec3 = [...p.position];
    for (let t = 1; t < 75; t++) {
      if (t === 12) { g.runtime.act({ piece: 'wagon', do: 'start' }); before = [...p.position]; }
      g.input(0, { seq: t, moveX: 0, moveY: t > 11 ? moveY : 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: duck });
      g.tick();
      if (t >= 12) most = Math.max(most, Math.hypot(p.position[0] - before[0], p.position[2] - before[2]));
      before = [...p.position];
      if (!out && t > 12 && (Math.abs(p.position[0]) > 2.45 || Math.abs(p.position[2]) > 2.75)) out = t - 12;
    }
    assert.ok(most < 0.45, `from ${at}, ${duck ? 'ducked' : 'upright'}, ${moveY}: ${most.toFixed(2)} m in one tick`);
    assert.ok(out > 0 && out < 32, `from ${at}, ${duck ? 'ducked' : 'upright'}, ${moveY}: out after ${out} ticks, at ${p.position.map((v) => v.toFixed(2))}`);
  }
});
