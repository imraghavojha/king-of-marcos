import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Seats, DRAWN, inCans } from '../../src/client/combat/seat.ts';
import { SIGNAL } from '../../content/missions/16-first-day/night.ts';
import { Game } from '../../src/sim/index.ts';
import { building, config, wall } from '../sim/arenas.ts';

type V = [number, number, number];
const wood = (at: V, half: V, health = 9999) => wall(at, half, { surface: 'wood', health });
const world = (...boxes: ReturnType<typeof wood>[]) => new Game(config(), { buildings: [building(...boxes)] });

// Mission 16 had two rings of fire in the sky: the fire of a whole wall round the thin poles on its gate.
test('a flame is as large as what feeds it, and stands at its foot', () => {
  const { world: w } = world(wood([0, 2, -6], [3, 2, 0.1]), wood([0, 5.3, -8], [0.05, 1.3, 0.05])), seats = new Seats();
  const large = seats.find(w, [0, 2, -6], 2)!, thin = seats.find(w, [0, 5.3125, -8], 2)!;
  assert.ok(large.size === 2 && large.at[1] < 1 && !large.embers, JSON.stringify(large));
  assert.ok(thin.size < 0.8 && thin.at[1] < 4.8 && !thin.embers, JSON.stringify(thin));
});
test('where the wood is gone only embers lie on the ground, and far up nothing is drawn', () => {
  const g = world(wood([0, 4, -6], [1, 0.6, 0.1], 60), wood([9, 12, -6], [1, 0.6, 0.1], 60)), seats = new Seats();
  assert.ok(!seats.find(g.world, [0, 4, -6], 2)!.embers);
  g.world.damage(g, 0, 1e5, [0, 0, -1], [0, 4, -6]); g.world.damage(g, 1, 1e5, [0, 0, -1], [9, 12, -6]);
  const left = seats.find(g.world, [0, 4, -6], 2)!;
  assert.ok(left.embers && Math.abs(left.at[1]) < 0.1, JSON.stringify(left));
  assert.equal(seats.find(g.world, [9, 12, -6], 2), null);
});
test('what bursts in the air burns on the ground', () => {
  const { world: w } = world(wood([50, 2, 50], [1, 2, 0.1])), seats = new Seats();
  seats.burst([0, 5, -30], 10);
  const f = seats.find(w, [0, 5, -30], 2.1)!;
  assert.ok(Math.abs(f.at[1]) < 0.1 && f.size === 2.1 && !f.embers, JSON.stringify(f));
});
test('a fire of a mission stays on its tower, and goes with it', () => {
  const { world: w } = world(wood([50, 2, 50], [1, 2, 0.1])), seats = new Seats(), at: V = [0, 5, 0];
  assert.deepEqual(seats.find(w, at, 1.6, () => true)!.at, at);
  assert.ok(seats.find(w, at, 1.6, () => false)!.embers);
  assert.deepEqual(seats.find(w, [0, 0.3, 0], 1.6)!.at, [0, 0.3, 0]);
  assert.deepEqual(DRAWN[0], SIGNAL);
});
test('a cooking fire in a can comes out over the rim and is no wider than the can', () => {
  const { world: w } = world(), seats = new Seats(), free = seats.find(w, [200, 0, 200], 0.9)!;
  inCans([[200, 0, 200]]);
  const f = seats.find(w, [200.03, 0, 200], 0.9)!, foot = f.at[1] - 0.15 * f.size;
  assert.ok(free.mouth === undefined && f.mouth! < 0.297 && foot > 0.4 && foot < 0.595, JSON.stringify(f));
});
