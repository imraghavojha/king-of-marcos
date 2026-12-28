import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import { deck, truckAt } from '../../content/missions/02-toll-road/places.ts';
import { lines } from '../../content/missions/02-toll-road/lines.ts';

test('the flare taper is visible from the cab and the first call does not summon cavalry', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '02-toll-road', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { game } = s, { snapshot, events } = s.step([]);
  const frame = new Stage(tollRoad).read(game, snapshot, events);
  const [x, y, z] = truckAt;
  for (const k of [3, 4, 5]) {
    const light = frame.notes.find(n => n.key === 'flareLight' + k)!;
    const [a, b, c] = light.position;
    assert.ok(!game.world.covered(x, y + 1.55, z, a, b, c));
    assert.ok(Math.abs(game.world.groundHeight(a, c, b + 0.6) - b) < 0.65);
  }
  // From both sides of the abandoned truck's path, the continuation
  // is visible beyond the tail of the wreck, then around the next car.
  const bridge = frame.notes.find(n => n.key === 'flareLight5')!.position;
  const onward = frame.notes.find(n => n.key === 'flareLight2')!.position;
  assert.deepEqual(bridge, deck(2.8, 206, -25.6 - (206 - 40) * 0.0098 + 0.35));
  for (const [u, v] of [[2704, -605], [2709, -608], [2715, -609]]) {
    const h = game.world.groundHeight(u, v, -26);
    assert.ok(!game.world.covered(u, h + 1.55, v, ...bridge));
  }
  assert.ok(!game.world.covered(bridge[0], bridge[1] + 1.2, bridge[2], ...onward));
  const act = s.mission.acts![0], ctx = game.runtime;
  const turn = act.beats!.find(b => b.id === 'first/turn')!;
  game.s.time = 28 * 30;
  game.events.length = 0;
  turn.when(ctx);
  turn.when(ctx);
  assert.equal(game.events.length, 1);
  assert.deepEqual(game.events[0], { type: 'line', speaker: 'player', id: 'line' in lines.idleLine && lines.idleLine.line });
  const later = act.nudge!(ctx)!;
  assert.equal(later.length, 1);
  assert.ok('send' in later[0]);
  assert.deepEqual(later[0].send, ['cavalry', 'cavalry']);
});

test('the man pushing the first car waves at the cab then points past the wreck as the bank is called', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '02-toll-road';
  const s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const stage = new Stage(tollRoad);
  const at = (time: number) => stage.read(s.game, { ...snapshot, tick: time * 30 }, []).notes;
  const man = (time: number) => at(time).find(n => n.key === 'stranded/pushes')!;
  assert.equal(man(22).pose, 'push');
  const wave = man(25), point = man(28);
  assert.equal(wave.pose, 'wave');
  assert.equal(point.pose, 'point');
  const [x, y, z] = point.position;
  const [a, b, c] = truckAt;
  assert.ok(!s.game.world.covered(a, b + 1.55, c, x, y + 1.35, z));
  assert.ok(Math.abs(wave.yaw - Math.atan2(x - a, z - c)) < 0.05);
  const [u, , v] = at(29).find(n => n.key === 'flareLight5')!.position;
  assert.ok(Math.abs(point.yaw - Math.atan2(x - u, z - v)) < 0.05);
  assert.equal(man(34).pose, 'push');
  snapshot.vehicles[0].position = deck(0, 190);
  assert.equal(man(28).pose, 'push');
});

test('the flares thread the parked cars with clearance for the truck and stay lit for the last walker', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '02-toll-road', players = [{ id: 0, name: '', character: 'raghav' as const }, { id: 1, name: '', character: 'aadin' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(tollRoad), w = s.game.world;
  const read = () => stage.read(s.game, snapshot, []).notes;
  const notes = read(), route = [3, 4, 5, 2, 1, 0, 6, 7, 8, 9, 10].map(i => notes.find(n => n.key === 'flareLight' + i)!.position);
  route.push(deck(0, 34));
  for (let i = 1; i < route.length; i++) {
    const [x, y, z] = route[i - 1], [a, b, c] = route[i];
    assert.ok(!w.covered(x, y + 1.2, z, a, b, c), 'hidden at ' + i);
    for (let k = 0; k <= 120; k++) {
      const t = k / 120, u = x + (a - x) * t, v = z + (c - z) * t;
      const h = w.groundHeight(u, v, y + (b - y) * t + 0.5);
      assert.ok(Math.abs(h - (y + (b - y) * t)) < 0.6);
      assert.ok(!w.blocked(u, h + 0.05, v, 1.18, 1.65), 'blocked at ' + i);
    }
  }
  const lamp = (k: number) => read().find(n => n.key === 'flareLight' + k)!.cd!;
  snapshot.players[0].position = [2690, -26.75, -554];
  snapshot.players[1].position = [2710, -27.2, -601];
  assert.ok(lamp(5) > 500);
  snapshot.players[1].position = [...snapshot.players[0].position];
  assert.ok(lamp(6) > 4 * lamp(5));
});

test('two flares carry the chain on through the gap in the wall and under the beam, and go down behind the last walker', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '02-toll-road', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(tollRoad), w = s.game.world;
  const at = (along: number) => { snapshot.players[0].position = deck(0, along); return stage.read(s.game, snapshot, []).notes; };
  const lit = (notes: ReturnType<typeof at>, k: number) => notes.find(n => n.key === 'gapFlareLight' + k)!;
  const far = at(60), near = [0, 1].map(k => lit(far, k).position);
  // From where he walked in circles for a quarter of an hour, and from one to the next.
  for (const from of [deck(0, 56), deck(5, 46), deck(-6, 46)]) assert.ok(!w.covered(from[0], from[1] + 1.55, from[2], ...near[0]), from.join());
  assert.ok(!w.covered(near[0][0], near[0][1] + 1.2, near[0][2], ...near[1]));
  for (let along = 40; along > 0; along -= 0.5) { const [x, , z] = deck(0, along), y = w.groundHeight(x, z, -24.5); assert.ok(!w.blocked(x, y + 0.05, z, 1.18, 1.65), 'blocked at ' + along); }
  assert.ok(lit(far, 0).cd! > 600 && lit(far, 1).cd! > 600);
  const through = at(16);
  assert.ok(lit(through, 0).cd! < 160 && lit(through, 1).cd! > 600);
});
