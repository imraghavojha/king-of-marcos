import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

/** On the ground of a mission made of acts, which knows exactly where one can walk. Shut in by four borders this high, 0.3 m thick, with somebody he follows 7 m away. How near he comes, how he moves in one tick at most, and where he is. */
function follows(high: number, at: Vec3 = [0, 0, 0], player: Vec3 = [7, 0, 0.4]) {
  const h = high / 2, box = building(wall([2, h, 0], [0.15, h, 2.15]), wall([-2, h, 0], [0.15, h, 2.15]), wall([0, h, 2], [2.15, h, 0.15]), wall([0, h, -2], [2.15, h, 0.15]));
  const g = new Game(config(), { buildings: [box], mission: arena({ start: player, areas: { here: { center: [0, 0, 0], radius: 30 } }, acts: [{ id: 'one', region: ['here'], beacon: 'here', quiet: true, done: () => false }] }) });
  g.runtime.act({ person: 'her', kind: 'neighbour', at });
  g.runtime.act({ person: 'her', mode: 'follow' });
  const her = g.s.people.find((p) => p.id === 'her')!;
  let most = 0, top = 0;
  for (let i = 0; i < 30 * 12; i++) {
    const was = [...her.position];
    g.tick();
    most = Math.max(most, Math.hypot(...her.position.map((v, n) => v - was[n])));
    top = Math.max(top, her.position[1]);
  }
  return { left: Math.hypot(her.position[0] - player[0], her.position[2] - player[2]), y: her.position[1], most, top };
}
test('a neighbour gets out over a border up to her chest, down again on the other side, and to whoever she follows', () => {
  for (const high of [0.45, 0.57, 0.6, 0.67, 0.9, 1.05]) {
    const { left, y, most, top } = follows(high);
    assert.ok(left < 2.7 && Math.abs(y) < 0.05, `${high} m: ${left.toFixed(1)} m away, ${y.toFixed(2)} m up`);
    assert.ok(Math.abs(top - high) < 0.05, `${high} m: she was ${top.toFixed(2)} m up`);
    assert.ok(most < 0.25, `${high} m: ${most.toFixed(2)} m in one tick`);
  }
});
test('no wall is a border, and where there is a way she walks', () => {
  const shut = follows(1.6);
  assert.ok(shut.left > 4 && shut.top < 0.05, JSON.stringify(shut));
  // Round the box, not over it.
  const round = follows(1, [-6, 0, 0]);
  assert.ok(round.left < 2.7 && round.top < 0.05, JSON.stringify(round));
});
