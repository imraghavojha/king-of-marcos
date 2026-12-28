import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { loadScore } from '../../src/client/stage/missions.ts';

test('the bridge leads inside, with rescue lanterns for anyone who falls in', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '08-command-performance', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]), score = (await loadScore(mission))!;
  const read = (swimming: boolean) => {
    const players = snapshot.players.map(p => ({ ...p, swimming }));
    const f = new Stage(score).read(s.game, { ...snapshot, players }, []);
    return (key: string) => f.notes.find(n => n.key === key)!;
  };
  const bridge = read(false), water = read(true);
  assert.ok(bridge('westAisle').cd! > bridge('landing2fire').cd!);
  assert.ok(!s.game.world.covered(117, -33.76, 265, ...bridge('westAisle').position));
  assert.ok(water('landing2fire').cd! > bridge('landing2fire').cd!);
  assert.equal(bridge('westAisle').cd, water('westAisle').cd);
});
