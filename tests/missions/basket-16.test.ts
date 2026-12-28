import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';

test('a player on the paving can light the gate basket before the automatic signal', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '16-first-day', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { game } = s;
  const [x, y, z] = areas.basket.center;
  game.s.players[0].position = [x - 1, game.world.groundHeight(x - 1, z, y + 0.7), z];
  assert.equal(s.step([]).snapshot.players[0].use, 'work');
  for (let i = 0; i < 4; i++) s.step([{ seq: s.tick + 1, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: Button.use }]);
  assert.ok(game.s.used.includes('basket'));
  assert.ok(game.s.told.some(m => m.id === 'quad/lamps'));
  assert.equal(game.runtime.prop('basket')!.active, false);
});

test('the unlit basket stands out from the soup only after the mechanic calls', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const { Stage } = await import('../../tools/lab/witness.ts');
  const { firstDay } = await import('../../src/client/stage/missions/16-first-day.ts');
  const mission = '16-first-day', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const view = (called: boolean, lit = false) => {
    const objective = { ...snapshot.objective!, target: called ? areas.basket.center : null };
    const told = lit ? [{ id: 'quad/lamps', at: 1 }] : [];
    const f = new Stage(firstDay).read(s.game, { ...snapshot, objective, told, tick: 8 }, []);
    return (key: string) => f.notes.find(n => n.key === key)!;
  };
  const before = view(false), after = view(true);
  assert.ok(before('match').cd! < before('soupLight').cd!);
  assert.ok(after('match').cd! > after('soupLight').cd!);
  assert.equal(after('far/gateBasket'), undefined);
  const lit = view(false, true);
  assert.equal(lit('match'), undefined);
  assert.equal(lit('far/gateBasket').model, 'light');
  assert.equal(lit('far/basket').model, 'watchBasket');
  const [x, y, z] = snapshot.players[0].position;
  assert.ok(!s.game.world.covered(x, y + 1.55, z, ...after('match').position));
});
