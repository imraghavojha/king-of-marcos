// Ammunition that counts (docs/GAMEPLAY.md): a mission says how much lies about, and everything that gives rounds keeps to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Supplies } from '../../src/shared/supplies.ts';
import { arena, config } from './arenas.ts';

const game = (players: number, supplies?: Supplies, weapons: ('pistol' | 'pumpShotgun')[] = ['pistol']) => {
  const g = new Game(config(3, players), { mission: arena({ start: [0, 0, 0], weapons, ...(supplies && { supplies }) }) });
  g.runtime.act({ director: false });
  g.tick();
  return g;
};
const stand = (g: Game) => g.s.players.forEach((p, i) => { p.position = [i * 0.9, 0, 0]; });

test('nothing said: as many rounds as ever', () => {
  const g = game(1), p = g.s.players[0];
  assert.deepEqual([p.ammo, p.reserve], [15, 60]);
  p.reserve = 0;
  g.runtime.act({ reward: 'ammo', at: [0.5, 0, 0] });
  g.tick();
  assert.equal(p.reserve, 45);
});
test('a pistol comes with one spare magazine, a box holds one, and no more than two are carried', () => {
  const g = game(1, 'army'), p = g.s.players[0];
  assert.deepEqual([p.ammo, p.reserve], [15, 15]);
  for (const now of [30, 30]) {
    g.runtime.act({ reward: 'ammo', at: [0.5, 0, 0] });
    g.tick();
    assert.equal(p.reserve, now);
  }
  assert.equal(g.s.pickups.length, 1, 'whoever has enough leaves the box where it is');
});
test('there is a share for each of them in a box, and one only', () => {
  const g = game(3, 'army'), { players, pickups } = g.s;
  for (const p of players) p.reserve = 0;
  g.runtime.act({ reward: 'ammo', at: [0.5, 0, 0] });
  stand(g);
  players[2].position = [40, 0, 0];
  g.tick();
  assert.deepEqual(players.map((p) => p.reserve), [15, 15, 0]);
  assert.equal(pickups.length, 1, 'the third has not had his yet');
  players[0].reserve = 0;
  g.tick();
  assert.equal(players[0].reserve, 0, 'nobody takes twice');
  players[2].position = [0.4, 0, 0.6];
  g.tick();
  assert.equal(players[2].reserve, 15);
  assert.equal(pickups.length, 0);
});
