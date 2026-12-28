import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { openGym } from '../../src/client/stage/missions/15.ts';

test('after the saddles, the light leads away from the ledge to the stairs below it', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '15-open-gym', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'ready', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  function lights(done: string) {
    const props = snapshot.props!.map(p => p.id === done ? { ...p, active: false } : p);
    return new Stage(openGym).read(s.game, { ...snapshot, props }, []).notes.filter(n => n.key.startsWith('hornWay'));
  }
  assert.equal(lights('horn').length, 0);
  assert.equal(lights('').length, 0);
  const route = lights('saddles');
  assert.equal(route.length, 5);
  for (const [i, [x, y, z]] of [[-1140, 20.19, 36], [-1151.5, 20.2, 39.5], [-1157.5, 20.2, 33.5], [-1166.5, 20.5, 29.5], [-1160.5, 25, 23.5]].entries()) {
    const [u, h, v] = route[i].position;
    assert.ok(!s.game.world.covered(x, y + 1.55, z, u, h, v), route[i].key);
  }
});

test('taking the saddles before seeing the courts also lights the way to the stairs', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '15-open-gym';
  const s = new Session({ mission, act: 'stable', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const g = s.game;
  g.s.players[0].position = [-1139, 20.19, 36];
  const first = () => new Stage(openGym).read(g, s.step([]).snapshot, []).notes.find(n => n.key === 'hornWay0');
  const take = (id: string) => assert.ok(g.runtime.activate(g.s.props.findIndex(p => p.id === id)));
  assert.ok(!first());
  take('saddles');
  const lamp = first();
  assert.ok(lamp);
  for (const [x, z] of [[-1139, 36], [-1141, 38], [-1138, 34]]) {
    assert.ok(!g.world.covered(x, 21.74, z, ...lamp.position));
  }
  take('horn');
  assert.ok(!first());
});

test('the light from the front door leads through the lobby to the courts before the weight room', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '15-open-gym';
  const s = new Session({ mission, act: 'stable', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const { notes } = new Stage(openGym).read(s.game, snapshot, []);
  const lamp = (key: string) => notes.find(n => n.key === key)!;
  const lobby = lamp('lobbyTurn'), court = lamp('courtFloor');
  assert.ok(lamp('saddlesLamp').cd! < lobby.cd! && lobby.cd! < court.cd!);
  const path = (x: number, z: number, light: typeof lobby) => {
    const [a, b, c] = light.position;
    assert.ok(!world.covered(x, 22.64, z, a, b, c));
    for (let i = 0; i <= 50; i++) {
      const u = x + (a - x) * i / 50, v = z + (c - z) * i / 50;
      assert.ok(!world.blocked(u, world.groundHeight(u, v, 22) + 0.03, v, 0.32, 1.65));
    }
  };
  for (const [x, z] of [[-1113, 44], [-1114, 45], [-1111, 46]]) path(x, z, lobby);
  path(lobby.position[0], lobby.position[2], court);
});
