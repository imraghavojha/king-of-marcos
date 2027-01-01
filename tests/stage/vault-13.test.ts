import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';

test('the food court lights lead around the wall to the Vault stair', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '13-bus-loop';
  const s = new Session({ mission, act: 'rain', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const { notes } = new Stage(busLoop).read(s.game, snapshot, []);
  let x = -535, z = -17;
  for (const key of ['vaultTables', 'vaultCorner', 'vaultFoot']) {
    const light = notes.find(n => n.key === key)!;
    const [a, b, c] = light.position;
    assert.ok(!world.covered(x, 6.67, z, a, b, c), key);
    if (key === 'vaultTables') assert.ok(!world.covered(-533, 7.41, -16, a, b, c));
    if (key === 'vaultFoot') assert.ok(!world.covered(-544, 6.67, 8, a, b, c));
    for (let i = 0; i <= 50; i++) {
      const u = x + (a - x) * i / 50, v = z + (c - z) * i / 50;
      const h = world.groundHeight(u, v, 5.52);
      assert.ok(!world.blocked(u, h + 0.05, v, 0.29, 1.65), key);
    }
    x = a;
    z = c;
  }
});

test('from the top of the Vault stairs the lights go round both the rail and the partition', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '13-bus-loop';
  const s = new Session({ mission, act: 'rain', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const { notes } = new Stage(busLoop).read(s.game, snapshot, []);
  let from = [[-545.4, 8.7], [-545.74, 10.04], [-544, 10]];
  for (const key of ['floor4fire', 'way2', 'way6', 'way3']) {
    const [a, b, c] = notes.find(n => n.key === key)!.position;
    // The second hangs over the desk, which is solid since 31 December: he walks past its end and not into it.
    const [A, C] = key === 'way2' ? [a - 0.6, c + 1] : [a, c];
    for (const [x, z] of from) {
      assert.ok(!world.covered(x, 9.56 + 1.55, z, a, b, c), key);
      for (let i = 0; i <= 100; i++) {
        const u = x + (A - x) * i / 100, v = z + (C - z) * i / 100;
        const floor = world.groundHeight(u, v, 9.94);
        assert.ok(Math.abs(floor - 9.56) < 0.3 && !world.blocked(u, floor + 0.06, v, 0.33, 1.65), key);
      }
    }
    from = [[A, C]];
  }
});

test('behind the desk the west doors stand out, without leaving a late arrival in the dark', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '13-bus-loop', players = [{ id: 0, name: '', character: 'raghav' as const }, { id: 1, name: '', character: 'aadin' as const }];
  const s = new Session({ mission, act: 'rain', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(busLoop);
  const read = () => {
    const { notes } = stage.read(s.game, snapshot, []);
    return (key: string) => notes.find(n => n.key === key)!.cd!;
  };
  snapshot.players[0].position = [-554, 9.56, -1];
  const split = read();
  assert.ok(split('porchFire') > 1000 && split('floor1fire') > 500);
  snapshot.players[1].position = [-553, 9.56, -1];
  const together = read();
  for (const key of ['porchFire', 'upperWalkfire', 'floor1fire', 'floor3fire', 'way0', 'way7', 'way9']) {
    assert.ok(together(key) < together('way3') / 5, key);
  }
  assert.ok(together('way6') > 2000);
});

test('from the hall upstairs the open ballroom door is lit until the people in it have been found', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '13-bus-loop';
  const s = new Session({ mission, act: 'queue', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game, stage = new Stage(busLoop);
  const door = stage.read(s.game, snapshot, []).notes.find(n => n.key === 'ballroomDoor')!;
  const [a, b, c] = door.position;
  for (const [x, z] of [[-547, 7], [-546, 9], [-547, 14]])
    assert.ok(!world.covered(x, world.groundHeight(x, z, 14.5) + 1.55, z, a, b, c), `${x},${z}`);
  // And in the doorway one sees them.
  assert.ok(!world.covered(a, b, c, -537, 15.5, -12));
  const found = stage.read(s.game, { ...snapshot, told: [{ id: 'found/ballroom', at: snapshot.tick }] }, []);
  assert.ok(!found.notes.some(n => n.key === 'ballroomDoor'));
});

test('whoever is still in the ballroom when they call from the garage sees the doors to it', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '13-bus-loop';
  const s = new Session({ mission, act: 'tower', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game, stage = new Stage(busLoop);
  const read = (x: number, z: number) => { snapshot.players[0].position = [x, 14.3, z]; return stage.read(s.game, snapshot, []).notes; };
  const notes = read(-530, -22), out = notes.find(n => n.key === 'ballroomOut')!.position, walk = notes.find(n => n.key === 'ballroomWalk')!.position;
  for (const [x, z] of [[-530, -22], [-532, -20]]) assert.ok(!world.covered(x, 15.85, z, ...out), `${x},${z}`);
  assert.ok(!world.covered(-552, 15.85, -23.2, ...walk));
  assert.ok(!read(-590, -30).some(n => n.key === 'ballroomOut'));
});

test('from every table of the food court a lamp leads to the stairs, in every act, and only while somebody is there', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '13-bus-loop', level = await levelFor(mission);
  for (const act of ['rain', 'queue', 'tower']) {
    const s = new Session({ mission, act, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
    const { snapshot } = s.step([]), { world } = s.game, stage = new Stage(busLoop);
    const read = (x: number, y: number, z: number) => { snapshot.players[0].position = [x, y, z]; return stage.read(s.game, snapshot, []).notes.filter(n => n.model === 'light' && n.cd! > 800); };
    for (const [x, z] of [[-488, -2], [-488, -12], [-495, -6], [-502, -4], [-510, -11], [-524, -8]]) {
      const lamp = read(x, 5.12, z).filter(n => /^aisle/.test(n.key) && !world.covered(x, 6.67, z, ...n.position));
      assert.ok(lamp.some(n => n.position[0] < x - 3), `${act} ${x},${z}`);
    }
    const stairs = read(-532, 5.12, -7).find(n => n.key === 'floor7fire');
    assert.ok(stairs && !world.covered(-532, 6.67, -7, ...stairs.position), act);
    assert.ok(!read(-568, 9.56, -1).some(n => /^aisle/.test(n.key)));
  }
});
