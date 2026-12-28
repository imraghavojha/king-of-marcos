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

test('the exit lights stay below the footlights during the show and return for a swimmer or the escape', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '08-command-performance', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const level = await levelFor(mission), score = (await loadScore(mission))!;
  for (const act of ['battle', 'swords', 'herald', 'bridge']) {
    const s = new Session({ mission, act, seed: 1, players }, level());
    const { snapshot } = s.step([]);
    const read = (swimming: boolean) => {
      const players = snapshot.players.map(p => ({ ...p, swimming }));
      const { notes } = new Stage(score).read(s.game, { ...snapshot, players }, []);
      return (id: string) => notes.find(n => n.key === id)!.cd!;
    };
    const scene = read(false);
    if (act === 'bridge') {
      assert.ok(scene('southDoorLamp') > scene('northDoorLamp'));
      continue;
    }
    for (const id of ['northDoorLamp', 'southDoorLamp', 'landing6fire']) {
      assert.ok(scene(id) < scene('footlight0') / 2, act + ' ' + id);
      assert.ok(read(true)(id) > scene(id));
    }
  }
});

test('one machine draws the player before it can be used, then flares when the Herald is in place', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '08-command-performance';
  const s = new Session({ mission, act: 'herald', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), score = (await loadScore(mission))!;
  const ids = ['rig/swing', 'lever', 'rig/deck', 'rig/weight'];
  const lamp = (id: string) => id === 'lever' ? 'leverLight' : id + '-lamp';
  for (const id of ids) {
    const target = snapshot.props!.find(p => p.id === id)!.position;
    const read = (active: boolean) => {
      const props = snapshot.props!.map(p => ids.includes(p.id) ? { ...p, active: p.id === id && active } : p);
      const f = new Stage(score).read(s.game, { ...snapshot, objective: { ...snapshot.objective!, target }, props }, []);
      return (key: string) => f.notes.find(n => n.key === key)!.cd!;
    };
    const approach = read(false);
    for (const other of ids) if (other !== id) assert.ok(approach(lamp(id)) > 3 * approach(lamp(other)), id);
    assert.ok(approach(lamp(id)) > approach('footlight0'));
    assert.ok(read(true)(lamp(id)) > approach(lamp(id)));
  }
});
