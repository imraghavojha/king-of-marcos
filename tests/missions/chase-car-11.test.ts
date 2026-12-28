import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { chaseCar } from '../../src/client/core/chase-car.ts';
import { Directions } from '../../src/client/audio/directions.ts';
import { spot, toldAs } from '../../src/client/audio/signals.ts';
import { lastMile } from '../../src/client/stage/missions/11.ts';

test('the car facing the river road flashes towards the empty kerb until someone boards', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(lastMile), p = snapshot.players[0];
  const car = snapshot.vehicles.find(v => v.kind === 'suburban')!;
  p.position = [-168, -26, 691];
  const read = (id = 'chase', tick = 48) => stage.read(s.game, { ...snapshot, tick, objective: { ...snapshot.objective!, id } }, []).notes.find(n => n.key === 'chase/hazards');
  assert.ok(!read('load'));
  const lamp = read()!;
  const [x, y, z] = lamp.position;
  assert.ok(x > p.position[0] && x < car.position[0]);
  assert.ok(!s.game.world.covered(-168, -24.45, 691, x, y, z));
  assert.ok(!read('chase', 65));
  const route = new Directions();
  const at = (tick: number) => route.read({ ...snapshot, tick, objective: { ...snapshot.objective!, id: 'chase', target: [-137, -27, 674] } },
    false, chaseCar(snapshot, s.mission.areas.bonnet.center)?.position);
  assert.equal(at(0), undefined);
  assert.deepEqual(at(750), car.position);
  p.vehicle = car.id;
  assert.deepEqual(at(1350), [-137, -27, 674]);
  assert.ok(!read());
  p.vehicle = null;
  car.health = 0;
  assert.ok(!read());
});

test('until somebody comes after them they wait before the corner, in sight of the cars, and drive on when one moves', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const c = s.game.runtime;
  s.step([]);
  s.game.s.used.push('cooler', 'bonnet');
  for (let i = 0; i < 90 * 30 && c.counters.stolen === undefined; i++) s.step([]);
  assert.ok(c.counters.stolen !== undefined);
  const p = s.game.s.players[0], truck = s.game.s.vehicles[0], car = s.game.s.vehicles.find(v => v.kind === 'suburban')!;
  for (let i = 0; i < 25 * 30; i++) {
    p.position = [-163, s.game.world.groundHeight(-163, 690, -25), 690];
    p.health = 100;
    s.step([]);
  }
  assert.equal(c.counters['truck/chased'], undefined);
  assert.ok(Math.abs(truck.speed) < 0.5);
  assert.ok(!s.game.world.covered(p.position[0], p.position[1] + 1.55, p.position[2], truck.position[0], truck.position[1] + 1.2, truck.position[2]), 'the truck can be seen from the car');
  const from = [...truck.position];
  car.speed = 6;
  car.occupants = [0];
  p.vehicle = car.id;
  for (let i = 0; i < 120; i++) { car.speed = Math.max(car.speed, 6); s.step([]); }
  assert.notEqual(c.counters['truck/chased'], undefined);
  assert.ok(Math.hypot(truck.position[0] - from[0], truck.position[2] - from[2]) > 15);
});

test('as long as nobody comes they can be heard again and again from where they stand', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  s.step([]);
  s.game.s.used.push('cooler', 'bonnet');
  const heard: number[] = [], p = s.game.s.players[0];
  for (let i = 0; i < 55 * 30; i++) {
    if (s.game.runtime.counters.stolen !== undefined) p.position = [-163, s.game.world.groundHeight(-163, 690, -25), 690];
    p.health = 100;
    if (s.step([]).events.some(e => e.type === 'mission' && e.phase === 'crew/stalls')) heard.push(i / 30);
  }
  assert.ok(heard.length >= 3, heard.join());
  for (let k = 1; k < heard.length; k++) assert.ok(Math.abs(heard[k] - heard[k - 1] - 14) < 0.1, heard.join());
});

test('their stalled engine is heard from the side where the truck stands, not from wherever one looks', () => {
  const { told, part } = toldAs('11-last-mile', 'crew/stalls')!;
  const scene = (x: number, z: number) => ({ mixer: { ear: { x: 0, y: 1, z: 0, fx: 0, fz: -1 } }, cues: { where: () => [0, 0, 0] }, ctx: { snapshot: { vehicles: [{ id: 0, position: [x, 0, z] }] } } }) as unknown as Parameters<typeof spot>[0];
  const [x, , z] = spot(scene(30, 40), told, part, 'crew/stalls');
  assert.ok(Math.abs(x - 10.8) < 0.01 && Math.abs(z - 14.4) < 0.01, `${x},${z}`);
  assert.deepEqual(spot(scene(6, 0), told, part, 'crew/stalls'), [6, 1, 0]);
});

test('before the first corner a lamp on the crossing shows where the truck has gone', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, act: 'chase', players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game, stage = new Stage(lastMile), truck = snapshot.vehicles.find((v) => v.id === 0)!;
  const read = (at: [number, number, number], z: number) => {
    snapshot.players[0].position = at;
    truck.position = [-130, -28.7, z];
    return stage.read(s.game, snapshot, []).notes.find((n) => n.key === 'crossingfire');
  };
  for (const at of [[-141, -26.4, 666], [-139, -26.5, 667], [-139, -26.5, 665], [-145, -26.2, 671]] as [number, number, number][]) {
    const lamp = read(at, 617);
    assert.ok(lamp && !world.covered(at[0], at[1] + 1.55, at[2], ...lamp.position), at.join());
  }
  assert.ok(!world.covered(-131, -25.4, 664, -130, -27.5, 617));
  // Standing still it has its brake lights on for whoever is on foot, and on the move it has not.
  const brakes = () => stage.read(s.game, snapshot, []).notes.some((n) => n.key === 'crossing/brakes' && n.position[2] > 610 && n.position[2] < 624);
  read([-131, -27, 664], 617);
  truck.velocity = [0, 0, 0];
  assert.ok(brakes());
  truck.velocity = [0, 0, -9];
  assert.ok(!brakes());
  assert.ok(!read([-141, -26.4, 666], 680) && !read([-130, -28, 640], 617));
});

test('nobody gets near them for five minutes: then the garage begins with everybody beside the truck, and not before', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '11-last-mile', players = (['raghav', 'aadin'] as const).map((character, id) => ({ id, name: '', character }));
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))()), g = s.game, c = g.runtime, act = () => g.mission.acts![g.s.step].id;
  s.step([]);
  c.act({ goto: 'chase' });
  s.step([]);
  c.counters.stolen ??= g.s.time;
  // Far down the road, and standing.
  const truck = g.s.vehicles[0], stay = () => { for (const p of g.s.players) { p.position = [-168, g.world.groundHeight(-168, 691, -25), 691]; p.health = 100; } };
  const wait = (seconds: number) => { c.counters.stolen = g.s.time - seconds * 30; for (let i = 0; i < 5; i++) { stay(); s.step([]); } };
  truck.position = [-245, -20.9, -237]; c.counters['truck/at'] = 907;
  wait(290);
  assert.equal(act(), 'chase');
  c.counters.stolen = g.s.time - 301 * 30;
  for (let i = 0; i < 5 && act() === 'chase'; i++) s.step([]);
  assert.equal(act(), 'garage');
  s.step([]);
  const car = g.s.vehicles.find((v) => v.tag === 'ride')!;
  for (const p of g.s.players) assert.ok(Math.hypot(p.position[0] - car.position[0], p.position[2] - car.position[2]) < 25, `${p.id} is ${Math.hypot(p.position[0] - car.position[0], p.position[2] - car.position[2]).toFixed(0)} m from it`);
});
