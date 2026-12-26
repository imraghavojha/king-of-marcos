import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ROUNDS } from '../../content/missions/15-open-gym/field.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Nobody goes through a wall, and nothing stands in somebody (docs/CONTACT.md). In the real town.
const at = async (id: string, act: string, where: Vec3) => {
  const o = (await levelFor(id))(), g = new Game({ seed: 1, mission: o.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, o);
  g.s.next = act;
  const run = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) { const p = g.s.players[0]; p.position = [...where]; p.velocity = [0, 0, 0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); } };
  run(0.2);
  assert.equal(g.s.objective?.id, act);
  g.runtime.act({ director: false });
  return { g, run };
};
/** Has a horse no room there, whichever way she stands? */
const tight = (g: Game, x: number, z: number) => { const y = g.world.groundHeight(x, z, 23); return g.world.blocked(x, y + 0.35, z, 0.5, 1.4); };

test('15: the loose horses run round the houses on the field, and two horses never stand in each other', async () => {
  const { g, run } = await at('15-open-gym', 'field', [-1245, 21.8, 4]);
  for (const [n, way] of ROUNDS.entries()) for (let k = 0; k < way.length; k++) {
    const a = way[k], b = way[(k + 1) % way.length], d = Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (let s = 0; s <= d; s += 0.5) { const x = a[0] + ((b[0] - a[0]) * s) / d, z = a[2] + ((b[2] - a[2]) * s) / d; assert.ok(!tight(g, x, z), `horse ${n + 1} in a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
  }
  const spot: Vec3 = [-1240, 21.7, -8];
  for (const tag of ['one', 'two']) g.runtime.act({ vehicle: 'horse', at: spot, yaw: 0.3, tag });
  run(3);
  const [p, q] = ['one', 'two'].map((t) => g.runtime.vehicle(t)!.position);
  assert.ok(Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.8, 'they step apart');
});
