import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import gym from '../../content/missions/15-open-gym/index.ts';
import { STAIRS } from '../../content/missions/15-open-gym/blanco.ts';
import { captain } from '../../content/missions/15-open-gym/field.ts';
import { ROAD, saddleUp } from '../../content/missions/15-open-gym/home.ts';
import { areas } from '../../content/missions/15-open-gym/places.ts';
import { lastDoor } from '../../content/missions/15-open-gym/stairs.ts';
import { banner, drawUp, herd } from '../../content/missions/15-open-gym/works.ts';
import { stampede } from '../../src/client/stage/film/scenes/open-gym.ts';
import { loadCityTile } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { hurt, shoot } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';

// Isolate the decision under test. The roof checks use the actual building and its occupied set.
function start(act: string, count = 1) {
  const players = (['raghav', 'aadin', 'dhruv', 'mohit'] as const).slice(0, count).map((character, id) => ({ id, name: '', character }));
  const mission = { ...gym, heroSets: undefined, acts: gym.acts!.map(a => ({ ...a, population: undefined })) };
  const g = new Game({ mission: gym.id, seed: 1, players }, { mission, capacity: 400 });
  if (act !== 'stable') enterAct(g, mission.acts.findIndex(a => a.id === act));
  return g;
}
const use = (g: Game, id: string) => g.runtime.activate(g.s.props.findIndex(p => p.id === id));
function hall() {
  const bytes = readFileSync('assets/built/city/buildings/tiles/-11_1.bin');
  const buildings = loadCityTile(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)).buildings.filter(b => b.id === 31);
  const mission = { ...gym, heroSets: undefined, acts: gym.acts!.map(a => ({ ...a, population: undefined })) };
  const g = new Game({ mission: gym.id, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, buildings });
  enterAct(g, 6);
  return g;
}

test('cutting the halyard brings down the actual mast and cloth, once', () => {
  const g = hall(), base = g.world.panelBase(31)!;
  assert.ok(g.world.hp[base + 3499] && g.world.hp[base + 3500]);
  assert.ok(use(g, 'rope'));
  banner(g.runtime);
  banner(g.runtime);
  assert.equal(g.world.hp[base + 3499], 0);
  assert.ok(!g.world.hp[base + 3500] || g.s.falls.some(f => f.building === 31 && f.panels.includes(3500)));
  assert.equal(g.events.filter(e => e.type === 'mission' && e.phase === 'banner/down').length, 1);
});

test('shooting the mast retires the rope and starts the same officers exit', () => {
  const g = hall(), mast = g.world.panelBase(31)! + 3499;
  const [x, , z] = g.world.boxes[mast].panel.center;
  for (let n = 0; n < 30 && g.world.hp[mast]; n++) shoot(g, 'leverAction', [x, 33.8, z + 3], [0, 0, -1], 0);
  assert.equal(g.world.hp[mast], 0);
  banner(g.runtime);
  assert.equal(g.runtime.prop('rope')!.active, false);
  assert.ok(!g.runtime.used('rope'));
  g.s.time += 166;
  assert.ok(gym.acts![6].done(g.runtime));
});

test('both stair watches stand clear of the bottom kegs', () => {
  const g = hall();
  for (const stair of Object.values(STAIRS)) for (const [x, y, z] of stair.stand) {
    assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.5) - y) < 0.25, 'floor at ' + [x, y, z]);
    assert.ok(!g.world.blocked(x, y + 0.06, z, 0.24, 1.56), 'blocked at ' + [x, y, z]);
  }
});

test('the keeper feels rounds striking the door, not a volley away from it', () => {
  const g = hall(), c = g.runtime;
  c.act({ spawn: { unit: 'levy', at: [-1338.2, 32.25, 222.9], pose: 'guard', fixed: true, group: 'hall/watch' } });
  c.counters['hall/door/man'] = g.s.army.view.id[g.s.army.view.count - 1];
  c.counters['hall/door/west'] = 1;
  const origin: Vec3 = [-1340.5, 33.8, 224.4];
  g.s.players[0].position = [origin[0], 32.25, origin[2]];
  const fire = (direction: Vec3) => {
    g.s.time += 16;
    g.events.length = 0;
    g.events.push({ type: 'shot', weapon: 'leverAction', shooter: 0, origin, direction, seed: g.s.time });
    shoot(g, 'leverAction', origin, direction, 0);
    lastDoor(c);
  };
  for (let n = 0; n < 12; n++) fire([-1, 0, 0]);
  assert.equal(c.counters['hall/door/level'], 0);
  for (let n = 0; n < 12; n++) fire([0.8, 0, -0.6]);
  assert.ok(c.counters['hall/door/gives']);
});

test('a downed friend reaches the ridge with the party and can still be helped', () => {
  const g = start('ridge', 2), p = g.s.players[1];
  p.position = [...areas.banner.center];
  hurt(g, p, 120, p.position, true);
  const bleed = g.s.kit[1].bleed;
  assert.equal(p.stance, 'downed');
  saddleUp(g.runtime);
  assert.ok(Math.hypot(p.position[0] - ROAD[1][0], p.position[2] - ROAD[1][2]) < 4);
  assert.equal(p.stance, 'downed');
  assert.equal(p.vehicle, null);
  assert.equal(p.health, 0);
  assert.equal(g.s.kit[1].bleed, bleed);
  assert.equal(g.s.players[0].vehicle, g.runtime.vehicle('home/1')!.id);
});

test('players get control in time to dodge the first stampede hit', () => {
  const g = start('stampede'), p = g.s.players[0];
  p.position = [-1098.161, 21.09, 68.125];
  use(g, 'alarm');
  for (let i = 0; i < 135 && p.health === 100; i++) { g.s.time++; herd(g.runtime); }
  assert.equal(p.health, 84, 'waiting in this lane is still dangerous');
  const hit = g.s.counters['herd/hit0'] - g.s.counters['herd/hush'];
  assert.ok(hit / 30 > stampede.control + 0.5, 'hit at ' + hit / 30);
});

test('the ride has no abandoned jobs, alarm or doors, even without the herd scene', () => {
  const g = start('ride');
  g.tick();
  for (const id of ['saddles', 'life/broom', 'life/tread', 'alarm', 'board', 'gateCourt', 'gateEast', 'gateFront'])
    assert.equal(g.runtime.prop(id)!.active, false, id);
});

test('the horn is available until the riders draw up, and taking it makes the line smaller', () => {
  for (const early of [false, true]) {
    const g = start('ride', 4);
    if (early) assert.ok(use(g, 'horn'));
    drawUp(g.runtime);
    assert.equal(g.runtime.alive('line'), early ? 11 : 16);
    assert.equal(use(g, 'horn'), false, 'too late to change this line');
  }
});

test('a groom has to survive to plead, and to give advice later', () => {
  const g = start('ready'), c = g.runtime;
  c.players[0].position = [...areas.middle.center];
  const word = (name: string) => gym.acts![1].beats!.find(b => b.id === 'word/' + name)!.when(c);
  g.s.time = 271;
  assert.equal(c.alive('grooms'), 0);
  assert.equal(word('groom'), false);
  c.act({ spawn: { group: 'grooms', unit: 'levy', at: [...areas.middle.center], fixed: true, pose: 'work' } });
  assert.equal(word('groom'), true);
  c.retire(g.s.army.view.id[g.s.army.view.count - 1], true);
  g.s.time = 460;
  assert.equal(word('groom2'), false);
});

test('a distant friend firing cannot startle the herd for a player in court', () => {
  for (const act of ['ready', 'stampede']) {
    const g = start(act, 2), [p, q] = g.s.players;
    p.position = [...areas.middle.center];
    q.position = [...areas.far.center];
    const bang = (who: typeof p) => {
      g.s.time += 30;
      g.s.noise = 100;
      g.events.length = 0;
      g.events.push({ type: 'shot', origin: [...who.position], direction: [1, 0, 0], weapon: 'leverAction', shooter: who.id, seed: 1 });
      herd(g.runtime);
    };
    for (let i = 0; i < 12; i++) bang(q);
    assert.equal(g.s.counters['herd/hush'], undefined);
    assert.equal(g.s.counters['herd/loud'], undefined);
    for (let i = 0; i < 12 && !g.s.counters['herd/hush']; i++) bang(p);
    assert.ok(g.s.counters['herd/hush']);
  }
});

test('standing one floor above the mare cannot take the bridle or foil a whistle', () => {
  const g = start('duel'), c = g.runtime, k = c.counters;
  captain(c);
  c.act({ vehicle: 'horse', at: [-1084.2, 21.09, 73], tag: 'orsola/horse' });
  const mare = c.vehicle('orsola/horse')!;
  c.players[0].position = [-1084.2, 24.99, 73];
  Object.assign(k, { 'captain/there': 1, 'boss/rider/phase': 2, 'boss/rider/thrownAt': 1, 'boss/rider/calling': 1, 'boss/rider/whistle': 10 });
  g.s.time = 200;
  captain(c);
  assert.ok(!k['boss/rider/ignored']);
  assert.equal(k['captain/held'], undefined);
  delete k['boss/rider/calling'];
  for (const y of [24.99, 21.09]) {
    mare.position = [-1084.2, 21.09, 73];
    c.players[0].position = [-1084.2, y, 73];
    for (let n = 0; n < 93; n++) { g.s.time++; captain(c); }
    assert.equal(!!k['boss/rider/end'], y === 21.09);
  }
});

test('the loss of the supporting roof retires the rope on the next officers check', () => {
  const g = hall(), w = g.world, base = w.panelBase(31)!;
  for (const j of [1977, 1978, 1089, 3143]) {
    const i = base + j;
    if (w.hp[i] > 0) w.damage(g, i, w.hp[i], [0, -1, 0], w.boxes[i].panel.center);
  }
  for (const f of g.s.falls.splice(0)) w.settle(g, f.building, f.panels, f.seed, f.staged);
  assert.equal(w.hp[base + 3499], 0);
  assert.equal(g.runtime.prop('rope')!.active, true);
  banner(g.runtime);
  assert.equal(g.runtime.prop('rope')!.active, false);
  assert.ok(g.events.some(e => e.type === 'mission' && e.phase === 'banner/down'));
});
