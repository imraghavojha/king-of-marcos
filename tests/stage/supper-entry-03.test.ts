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
