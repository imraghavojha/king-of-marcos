import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';
import { HORN } from '../../content/missions/06-home-court/life.ts';
import { POST2 } from '../../content/missions/06-home-court/horn.ts';

test('taking the north horn first leaves the other horn at the fire, even on a fresh screen', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '06-home-court', players = (['raghav', 'aadin'] as const).map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, seed: 1, players }, (await levelFor(mission))());
  function read() {
    g.s.players[0].position = [HORN[0], -36.1, HORN[2]];
    g.s.players[1].position = [POST2[0], -36.1, POST2[2]];
    const { snapshot } = g.tick();
    const f = new Stage(homeCourt).read(g, snapshot, []);
    return f.notes.map(n => n.key);
  }
  const before = read();
  assert.ok(before.includes('hornItself') && before.includes('hornItself2'));
  assert.ok(g.runtime.interact(g.s.players[1].position, 'use'));
  const after = read();
  assert.ok(g.s.told.some(e => e.id === 'horn/have2'));
  assert.ok(after.includes('hornItself'));
  assert.ok(after.includes('hornPost2') && !after.includes('hornItself2') && !after.includes('hornLight2'));
});

test('from both yard gates the last lantern leads through to the horn fire', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '06-home-court';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = g.tick();
  const { notes } = new Stage(homeCourt).read(g, snapshot, []);
  const at = (key: string) => notes.find(n => n.key === key)!.position;
  const [x, y, z] = at('yardEnd');
  for (const [a, b] of [[628, 140], [629, 131], [627, 133]]) {
    assert.ok(!g.world.covered(a, -34.55, b, ...at('yardEndfire')));
    for (let i = 0; i <= 100; i++) {
      assert.ok(!g.world.blocked(a + (x - a) * i / 100, y + 0.04, b + (z - b) * i / 100, 0.34, 1.64));
    }
  }
  // The basket must already show around the corner as we approach the lantern.
  for (const left of [3, 2, 1, 0]) assert.ok(!g.world.covered(x, y + 1.55, z + left, ...at('dryingLight')));
});

test('after taking the horn the two lamps lead round the hall into earshot', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '06-home-court';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const p = g.s.players[0];
  p.position = [HORN[0], -36.1, HORN[2]];
  g.tick();
  g.s.time += 7 * 30;
  g.tick();
  assert.ok(g.runtime.interact(p.position, 'use'));
  g.tick(); // The horn comes off the post before the next destination is read.
  const stage = new Stage(homeCourt);
  const read = () => stage.read(g, g.tick().snapshot, []);
  const f = read(), bend = f.notes.find(n => n.key === 'laneBendfire')!, end = f.notes.find(n => n.key === 'laneEndfire')!;
  assert.ok(bend.cd! > f.notes.find(n => n.key === 'dryingLight')!.cd! && end.cd! > bend.cd!);
  // From the south side of the fire at the post: the basket it burns in is solid since 31 December, and the old line led through it.
  for (const [x, z, light] of [[631, 104, bend], [636, 112, bend], [612, 111, end]] as const) {
    const [a, b, c] = light.position;
    assert.ok(!g.world.covered(x, -36.11 + 1.55, z, a, b, c));
    for (let i = 0; i <= 120; i++) assert.ok(!g.world.blocked(x + (a - x) * i / 120, -36.06, z + (c - z) * i / 120, 0.32, 1.65));
  }
  // From the doors of the hall, where the daylight inside drew him in, the lane shines brighter.
  const half = f.notes.find(n => n.key === 'laneHalffire')!, inside = f.notes.filter(n => /^shaft\d$/.test(n.key));
  for (const [x, z] of [[609, 108], [612, 111]]) assert.ok(!g.world.covered(x, -36.11 + 1.55, z, ...half.position), `${x},${z}`);
  assert.ok(inside.length && inside.every(n => n.cd! * 2 < half.cd!));
  p.position = [end.position[0], -36.11, end.position[2]];
  for (let i = 0; i < 4; i++) g.tick();
  assert.ok(read().active('blow'));
});

test('through the south gate the light moves on with every wave', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '06-home-court';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = g.tick();
  const stage = new Stage(homeCourt);
  const read = (z: number, n: number) => {
    snapshot.players[0].position = [600, -36.1, z];
    const told = Array.from({ length: n }, (_, i) => ({ id: 'out/wave/' + i, at: 100 + 120 * i }));
    return stage.read(g, { ...snapshot, objective: { ...snapshot.objective!, id: 'out', startTick: 1 }, told, tick: 160 + n * 120 }, []).notes;
  };
  const inside = read(88, 0), gate = inside.find(n => n.key === 'southGate')!;
  for (const [x, z] of [[609, 72], [603, 86], [599, 88], [598, 94], [600, 97]]) {
    assert.ok(!g.world.covered(x, g.world.groundHeight(x, z, -35) + 1.55, z, ...gate.position));
  }
  assert.ok(inside.filter(n => n.key.startsWith('shaft')).every(n => n.cd! < gate.cd! / 4));
  const first = read(108, 0), crossing = first.find(n => n.key === 'poolCrossing')!;
  assert.ok(!first.some(n => n.key === 'southGate' || n.key === 'poolDoor'));
  assert.ok(!g.world.covered(gate.position[0], -34.55, gate.position[2], ...crossing.position));
  const second = read(119, 1);
  assert.ok(!second.some(n => n.key === 'poolCrossing'));
  assert.ok(!g.world.covered(crossing.position[0], -34.55, crossing.position[2], ...second.find(n => n.key === 'poolDoor')!.position));
});

test('each horn hangs on whoever took it, also after it has been blown, and on no one before', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '06-home-court', players = (['raghav', 'aadin'] as const).map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, seed: 1, players }, (await levelFor(mission))()), stage = new Stage(homeCourt);
  g.s.players[0].position = [HORN[0], -36.1, HORN[2]]; g.s.players[1].position = [POST2[0], -36.1, POST2[2]];
  const read = (ticks = 1) => { let f; for (let i = 0; i < ticks; i++) f = stage.read(g, g.tick().snapshot, []); return [0, 1].map(n => f!.notes.find(o => o.key === 'carried' + n)?.carrier); };
  assert.deepEqual(read(), [undefined, undefined]);
  assert.ok(g.runtime.interact(g.s.players[1].position, 'use')); assert.deepEqual(read(6), [undefined, 1]);
  g.s.players[0].position = [HORN[0], -36.1, HORN[2]]; assert.ok(g.runtime.interact(g.s.players[0].position, 'use')); assert.deepEqual(read(6), [0, 1]);
  const blow = g.runtime.prop('blow')!; g.s.players[0].position = [568.6, -36.1, 111]; read(6); assert.ok(blow.active);
  g.runtime.activate(g.mission.props!.findIndex(q => q.id === 'blow')); read(6); assert.ok(!blow.active); assert.deepEqual(read(), [0, 1], 'it is gone as soon as it has sounded');
});
