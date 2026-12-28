import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { dineIn } from '../../src/client/stage/missions/03.ts';
import { round } from '../../content/missions/03-dine-in/places.ts';

test('the kitchen entry takes over from the porch after the guard speaks', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '03-dine-in', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const view = (sent: boolean) => {
    const told = sent ? [{ id: 'door/told', at: 1 }] : [];
    const f = new Stage(dineIn).read(s.game, { ...snapshot, tick: 90, told }, []);
    return (key: string) => f.notes.find(n => n.key === key)!;
  };
  const before = view(false), after = view(true);
  assert.ok(before('frontStep').cd! > before('delivery0').cd!);
  assert.ok(after('frontStep').cd! < after('delivery0').cd!);
  let from = s.game.point('porch');
  for (let i = 0; i < 3; i++) {
    const glow = after('delivery' + i);
    assert.ok(!world.covered(from[0], from[1] + 1.55, from[2], ...glow.position), 'corner ' + i);
    from = round[i];
  }
});

test('the service lamp leads round the blind side of the restaurant from either side of the porch', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '03-dine-in';
  const s = new Session({ mission, players: [{ id: 0, name: '', character: 'raghav' }], seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const read = (sent: boolean) => {
    const told = sent ? [{ id: 'door/round', at: 20 }] : [];
    const { notes } = new Stage(dineIn).read(s.game, { ...snapshot, tick: 120, told }, []);
    return (key: string) => notes.find(n => n.key === key)!;
  };
  const before = read(false), after = read(true);
  assert.ok(before('servicefire').cd! < before('red4.6').cd!);
  assert.ok(after('servicefire').cd! > after('red4.6').cd!);
  const [x, y, z] = after('service').position;
  assert.ok(Math.abs(world.groundHeight(x, z, y + 0.5) - y) < 0.05);
  for (const [a, b] of [[2651, -333], [2651, -331], [2648, -331], [round[1][0], round[1][2]]]) {
    assert.ok(!world.covered(a, world.groundHeight(a, b, -31) + 1.55, b, ...after('servicefire').position));
    for (let i = 0; i <= 50; i++) {
      const u = x + (a - x) * i / 50, v = z + (b - z) * i / 50;
      assert.ok(!world.blocked(u, world.groundHeight(u, v, -31) + 0.04, v, 0.34, 1.65));
    }
  }
});
