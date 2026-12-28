import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { PILE, TOW } from '../../content/missions/07-high-water/posts.ts';
import { wedges } from '../../content/missions/07-high-water/places.ts';

test('the dam lights distinguish the next wedge, timber or tow, and a loose chain stays dark', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '07-high-water', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'dam', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const bus = snapshot.vehicles.find(v => v.kind === 'bus')!;
  function lit(target: typeof bus.position, chain = true) {
    const props = snapshot.props?.map(p => p.id === 'wedge' + TOW ? { ...p, active: chain } : p);
    const f = new Stage(highWater).read(s.game, { ...snapshot, props, objective: { ...snapshot.objective!, target } }, []);
    return (id: string) => f.notes.find(n => n.key === id)?.cd ?? 0;
  }
  for (const [i, at] of wedges.entries()) {
    const light = lit(at);
    assert.ok(light('wedgeLight' + i) > light('wedgeLight' + ((i + 1) % 3)));
    assert.equal(light('towLamp'), 0);
  }
  assert.ok(lit(PILE)('pileLampfire') > lit(wedges[0])('pileLampfire'));
  assert.ok(lit(bus.position)('towLamp') > 0);
  assert.equal(lit(bus.position, false)('towLamp'), 0);
});

test('the work on the dam outshines the river fires, which still guide a friend coming up the bed', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '07-high-water';
  const players = (['raghav', 'aadin'] as const).map((character, id) => ({ id, name: '', character }));
  const s = new Session({ mission, act: 'dam', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const stage = new Stage(highWater);
  stage.read(s.game, snapshot, []);
  const read = (behind: boolean) => {
    snapshot.players[0].position = [469, -43, 50];
    snapshot.players[1].position = behind ? [473, -43, 73] : [470, -43, 55];
    const f = stage.read(s.game, { ...snapshot, tick: snapshot.tick + 180, objective: { ...snapshot.objective!, target: wedges[0] } }, []);
    return (id: string) => f.notes.find(n => n.key === id)!;
  };
  const light = read(false), work = light('wedgeLight0');
  for (const k of [0, 1, 2]) assert.ok(light('fireLight' + k).cd! < work.cd! / 10);
  for (const [x, y, z] of [[469, -43, 50], [470, -43, 55], [468, -44, 54]]) {
    assert.ok(!s.game.world.covered(x, y + 1.55, z, ...work.position));
  }
  assert.ok(read(true)('fireLight0').cd! > light('fireLight0').cd! * 5);
});
