import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { PEOPLE, ROAD, SEEKERS } from '../../content/missions/04-new-year/road.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { road } from '../../src/client/stage/missions/04-road.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('the carrier lowers his arms after handing the sleeper into the cart, even standing right beside him', async () => {
  const level = await levelFor(mission.id);
  const { game } = new Session({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: ROAD }, level());
  const { snapshot } = game.tick(), cart = snapshot.vehicles.find((v) => v.kind === 'golfCart')!;
  const [x, y, z] = cart.position;
  snapshot.props!.find((p) => p.id === 'road/who')!.position = [-1, 0, 1];
  cart.occupants = [0];
  for (const [dx, lift, carrying] of [[0, 0.02, true], [0.5, 0.72, false], [3.4, 0.72, false]] as const) {
    const a: Vec3 = [x, y + lift, z], b: Vec3 = [x + dx, y, z];
    snapshot.people = [{ id: PEOPLE[0], position: a, kind: 'prisoner', mode: 'drag' }, { id: PEOPLE[1], position: b, kind: 'prisoner', mode: 'follow' }];
    const frame = new Frame(mission, snapshot, new Map(), ROAD, 2);
    frame.actor('person:' + PEOPLE[0], 'prisoner', a, 'wait', 0);
    frame.actor('person:' + PEOPLE[1], 'prisoner', b, 'walk', 0);
    road(frame);
    const pose = (i: number) => frame.notes.find((n) => n.key === 'person:' + PEOPLE[i])!.pose;
    assert.equal(pose(0), carrying ? 'borne' : 'lie');
    assert.equal(pose(1) === 'bears', carrying);
  }
});

test('whoever gets out of the cart sits on its edge with his legs outside, and stands only on the ground', async () => {
  const level = await levelFor(mission.id);
  const { game } = new Session({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: ROAD }, level());
  const { snapshot } = game.tick(), cart = snapshot.vehicles.find((v) => v.kind === 'golfCart')!, [x, y, z] = cart.position;
  snapshot.props!.find((p) => p.id === 'road/who')!.position = [-1, -1, -1];
  for (const [lift, sits] of [[0.72, true], [0.4, true], [0.05, false]] as const) {
    const at: Vec3 = [x + 1.2, y + lift, z];
    snapshot.people = [{ id: PEOPLE[2], position: at, kind: 'prisoner', mode: 'wait' }];
    const frame = new Frame(mission, snapshot, new Map(), ROAD, 2);
    frame.actor('person:' + PEOPLE[2], 'prisoner', at, 'wait', 0);
    road(frame);
    const note = frame.notes.find((n) => n.key === 'person:' + PEOPLE[2])!;
    assert.equal(note.pose === 'sit', sits, 'at ' + lift);
    if (!sits) continue;
    // Out of the cart, and nowhere under the ground.
    assert.ok(-Math.sin(note.yaw) > 0.95 && note.position[1] >= y - 0.001 && note.position[1] <= y + lift);
  }
});

test('those who look for each other go round the parked cars and not through a corner of them', async () => {
  const level = await levelFor(mission.id), { game } = new Session({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: ROAD }, level());
  game.tick();
  const w = game.world;
  SEEKERS.forEach((way, k) => way.forEach((from, i) => {
    const a = bowl(...from), b = bowl(...way[(i + 1) % way.length]), n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.08);
    for (let j = 0; j <= n; j++) {
      const x = a[0] + ((b[0] - a[0]) * j) / n, z = a[2] + ((b[2] - a[2]) * j) / n;
      assert.ok(!w.blocked(x, w.groundHeight(x, z, -34) + 0.05, z, 0.34, 1.6), `the one of round ${k} stands in something at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }));
});
