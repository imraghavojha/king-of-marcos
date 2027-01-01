import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { polygon } from '../../src/sim/region.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

// The walking map knows shut doors: whoever is sent through one waits before it, nobody sinks through, and the mark leads to it or round it. land.ts, errands.ts, way.ts.

const hard = { health: 1e9 };
/** A wall across the whole yard, and past its edges, with a gap of 1.6 m at x = 0, and a leaf in it that swings. `back`: another gap without a door, 17 m to the east. */
function yard({ back = false, players = 1, target = [0, 0, -8] as Vec3 | null } = {}) {
  const right = back ? [wall([8.4, 1.5, 0], [7.6, 1.5, 0.1], hard), wall([28, 1.5, 0], [10, 1.5, 0.1], hard)] : [wall([19.4, 1.5, 0], [18.6, 1.5, 0.1], hard)];
  return new Game(config(3, players), {
    buildings: [building(wall([-19.4, 1.5, 0], [18.6, 1.5, 0.1], hard), ...right)],
    mission: arena({
      start: [0, 0, 9], areas: { yard: polygon([[-29, -29], [29, -29], [29, 29], [-29, 29]], 1.5, 3) },
      course: { pieces: [{ id: 'leaf', at: [-0.8, 0, 0], hinge: 1.5, keys: [], blocks: [{ at: [0.8, 1.1, 0], half: [0.79, 1.1, 0.05], look: 'wood', surface: 'wood' }] }] },
      acts: [{ id: 'yard', region: ['yard'], beacon: target, population: [], quiet: true, done: () => false, arrive: [{ person: 'lee', kind: 'neighbour', at: [2, 0, 6] }] }],
    }),
  });
}
const ticks = (g: Game, n: number, each?: () => void) => { for (let t = 0; t < n; t++) { g.tick(); each?.(); } };

test('whoever is sent through a shut door waits before it, and goes on when it is opened', () => {
  const g = yard({ target: null }), h = g.runtime.person('lee')!;
  ticks(g, 5);
  g.runtime.act({ person: 'lee', to: [0, 0, -8], pace: 'run' });
  ticks(g, 400, () => assert.ok(h.position[2] > 0.2, `through the door at ${h.position.map((v) => v.toFixed(2))}`));
  assert.ok(Math.hypot(h.position[0], h.position[2]) < 2, `he waits at ${h.position.map((v) => v.toFixed(2))}, not at the door`);
  assert.ok(g.s.errands.lee, 'he has not forgotten where he was sent');
  const was = [...h.position];
  ticks(g, 60);
  assert.ok(Math.hypot(h.position[0] - was[0], h.position[2] - was[2]) < 0.05, 'he runs on the spot');
  g.runtime.act({ piece: 'leaf', do: 'open' });
  ticks(g, 240);
  assert.ok(Math.hypot(h.position[0], h.position[2] + 8) < 1, `opened, he stands at ${h.position.map((v) => v.toFixed(2))}`);
  assert.equal(g.s.errands.lee, undefined);
});
test('with another way round he takes that one', () => {
  const g = yard({ back: true, target: null }), h = g.runtime.person('lee')!;
  ticks(g, 5);
  g.runtime.act({ person: 'lee', to: [0, 0, -8], pace: 'run' });
  ticks(g, 500, () => assert.ok(Math.abs(h.position[2]) > 0.2 || h.position[0] > 15.5, `through the wall at ${h.position.map((v) => v.toFixed(2))}`));
  assert.ok(Math.hypot(h.position[0], h.position[2] + 8) < 1, `he stands at ${h.position.map((v) => v.toFixed(2))}`);
});
test('a door that is shut before him while he is on his way sends him round', () => {
  const g = yard({ back: true, target: null }), h = g.runtime.person('lee')!;
  g.runtime.act({ piece: 'leaf', do: 'open' });
  ticks(g, 20);
  g.runtime.act({ person: 'lee', to: [0, 0, -8], pace: 'walk' });
  ticks(g, 60);
  assert.ok(h.position[2] > 1 && h.position[0] < 3, 'he goes to the door');
  g.runtime.act({ piece: 'leaf', do: 'shut' });
  ticks(g, 1400, () => assert.ok(Math.abs(h.position[2]) > 0.2 || h.position[0] > 15.5, `through the wall at ${h.position.map((v) => v.toFixed(2))}`));
  assert.ok(Math.hypot(h.position[0], h.position[2] + 8) < 1, `he stands at ${h.position.map((v) => v.toFixed(2))}`);
});
/** Runs at the mark and nothing else. */
function follow(g: Game, seconds: number, target: Vec3) {
  const p = g.s.players[0];
  for (let t = 0; t < seconds * 30 && Math.hypot(p.position[0] - target[0], p.position[2] - target[2]) > 1; t++) {
    const to = p.way ?? target;
    g.input(0, { seq: t + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, buttons: B.sprint, weaponSlot: 0 });
    g.tick();
  }
  return Math.hypot(p.position[0] - target[0], p.position[2] - target[2]);
}
test('the mark leads round a shut door if there is a way, else to the door, and through it once it is open', () => {
  const at: Vec3 = [0, 0, -8];
  assert.ok(follow(yard({ back: true }), 20, at) < 1, 'round it');
  const g = yard(), p = g.s.players[0];
  p.position = [12, 0, 9];
  ticks(g, 60);
  assert.ok(p.way && Math.hypot(p.way[0], p.way[2]) < 4.5, `not to the door but to ${p.way}`);
  follow(g, 6, at);
  assert.ok(Math.hypot(p.position[0], p.position[2]) < 2.5, `he stands at ${p.position.map((v) => v.toFixed(1))}`);
  g.runtime.act({ piece: 'leaf', do: 'open' });
  ticks(g, 30);
  assert.ok(follow(g, 8, at) < 1, 'through it');
});
test('after a checkpoint the map knows the same doors', () => {
  const g = yard({ target: null });
  g.runtime.act({ piece: 'leaf', do: 'open' });
  ticks(g, 30);
  const links = () => [...g.land.links.slice(0, g.land.count * 8)].join(), open = links(), doors = g.land.gates.size;
  const point = g.save();
  g.runtime.act({ piece: 'leaf', do: 'shut' });
  ticks(g, 30);
  assert.notEqual(links(), open); assert.ok(g.land.gates.size > 0);
  g.restore(point);
  ticks(g, 30);
  assert.equal(links(), open); assert.equal(g.land.gates.size, doors);
});
