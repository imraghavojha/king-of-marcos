import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { answered, inView } from '../../content/missions/06-home-court/horn.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('"they’re coming out here" needs one of them in front of somebody, or close behind him', async () => {
  const mission = '06-home-court';
  const g = new Game({ mission, players: [{ id: 0, name: '', character: 'raghav' }], seed: 1 }, (await levelFor(mission))());
  startAt(g, 'doors');
  g.tick();
  const p = g.s.players[0], a = g.s.army, v = a.view;
  p.position = [599.8, -36.1, 34];
  Object.assign(g.s.counters, { 'horn/blown': g.s.time - 92, 'in/door': 2 });
  answered(g.runtime);
  const i = [...Array(v.count).keys()].find((k) => a.hp[k] > 0 && a.groups[a.group[k]]?.startsWith('shift'))!;
  assert.ok(i >= 0);
  // An open place eight metres from him.
  const at = [0, 1, 2, 3, 4, 5, 6, 7].map((k): Vec3 => [v.x[i] + 8 * Math.sin(k * 0.785), v.y[i], v.z[i] + 8 * Math.cos(k * 0.785)])
    .find(([x, y, z]) => !g.world.covered(x, y + 1.6, z, v.x[i], v.y[i] + 1.4, v.z[i]))!;
  p.position = at;
  const toward = Math.atan2(at[0] - v.x[i], at[2] - v.z[i]), see = (far: number, close: number) => inView(g.runtime, ['shift0', 'shift1'], far, close);
  p.yaw = toward;
  assert.ok(see(45, 0));
  p.yaw = toward + Math.PI;
  assert.ok(see(45, 30));
  p.position = [at[0] + 900, at[1], at[2]];
  assert.ok(!see(45, 30));
});
