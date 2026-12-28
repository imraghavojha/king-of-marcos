import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { salvage } from '../../src/sim/salvage.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

function start(players = 1) {
  const g = new Game(config(2, players), { mission: arena({ supplies: 'army', weapons: ['pistol'] }) });
  g.runtime.act({ director: false });
  g.tick();
  return g;
}
function fall(g: Game, position: Vec3, unit: UnitId = 'levy') {
  g.events.length = 0;
  g.events.push({ type: 'soldierDeath', unit, soldier: 4, look: 0, position, yaw: 0, impulse: [0, 0, 0], cause: 'bullet' });
  salvage(g);
}

// The rule changed on 28 December: two rounds, one man in twenty seconds and four in an act left players empty for ten seconds at a time
// (mission 12: 48 % of the fight). Now a man drops about a magazine's better half, for whoever is low, and sooner for whoever has nothing.
test('what a man drops goes once to a low player, even with four on the spot', () => {
  const g = start(4), { players, pickups } = g.s;
  const at: Vec3 = [1, 0, 0];
  fall(g, at);
  assert.equal(pickups.length, 0, 'nobody needs any');
  for (const p of players) p.position = [0, 0, 0];
  for (const p of players.slice(1)) p.ammo = p.reserve = 0;
  // The first has enough for himself and none to spare: the friends' bags are another test.
  players[0].reserve = 5;
  fall(g, at);
  assert.equal(pickups[0].loose, 11);
  const grants = g.tick().events.filter(e => e.type === 'supply');
  assert.equal(grants.length, 1);
  assert.equal(grants[0].player, 1);
  assert.equal(grants[0].amount, 11);
  assert.equal(pickups.length, 0);
  assert.equal(players[2].reserve, 0);
});

test('one man at a time, no loose box floating or duplicating a route box', () => {
  const g = start(), { players, pickups } = g.s;
  players[0].ammo = players[0].reserve = 0;
  for (const at of [[26, 0, 0], [5, 2, 0]] as Vec3[]) fall(g, at);
  fall(g, [6, 0, 0], 'dog');
  assert.equal(pickups.length, 0);
  g.runtime.act({ reward: 'ammo', at: [6, 0, 0] });
  fall(g, [6, 0, 0]);
  assert.equal(pickups.length, 1);
  fall(g, [12, 0, 0]);
  fall(g, [17, 0, 0]);
  assert.equal(pickups.length, 2, 'not two at once');
  g.s.time += 180;
  fall(g, [17, 0, 0]);
  assert.equal(pickups.length, 3, 'six seconds later for somebody with nothing');
  players[0].ammo = 5;
  g.s.time += 180;
  fall(g, [22, 0, 0]);
  assert.equal(pickups.length, 3, 'not yet for somebody who still has five');
  g.s.time += 270;
  fall(g, [22, 0, 0]);
  assert.equal(pickups.length, 4);
  players[0].ammo = 15;
  g.s.time += 900;
  fall(g, [12, 0, 6]);
  assert.equal(pickups.length, 4, 'nothing for somebody with a full gun');
  assert.ok(pickups.slice(1).every(p => p.loose === 11 && p.position[1] === 0));
});

test('somebody empty searches a man he walks over, each man once, and only if he is empty', () => {
  const g = start(), p = g.s.players[0], a = g.s.army, v = a.view, kit = g.s.kit[0];
  g.runtime.act({ spawn: { unit: 'levy', at: [4, 0, 0], fixed: true, count: 1 } });
  assert.equal(v.count, 1);
  a.hp[0] = 0; a.fallen[0] = 1; v.anim[0] = ANIMS.indexOf('death'); v.phase[0] = 1;
  const walk = (x: number, ammo: number) => { p.position = [x, 0, 0]; p.ammo = ammo; p.reserve = 0; kit.reload = 0; p.reloading = false; g.events.length = 0; g.s.time += 300 - (g.s.time % 5); salvage(g); return p.reserve; };
  assert.equal(walk(0, 0), 0, 'too far away');
  assert.equal(walk(3.5, 4), 0, 'he still has some');
  assert.equal(walk(3.5, 0), 11);
  assert.equal(walk(3.5, 0), 0, 'nobody is searched twice');
  a.fallen[0] = 900;
  assert.equal(walk(3.5, 0), 11, 'another man in the same slot');
});

test('a friend beside him gives what he can spare, and keeps a magazine', () => {
  const g = start(2), [p, q] = g.s.players;
  const beside = (x: number, reserve: number) => { p.position = [0, 0, 0]; q.position = [x, 0, 0]; p.ammo = p.reserve = 0; q.ammo = 15; q.reserve = reserve; g.events.length = 0; g.s.time += 600 - (g.s.time % 5); salvage(g); return [p.reserve, q.reserve]; };
  assert.deepEqual(beside(9, 30), [0, 30], 'not across the street');
  assert.deepEqual(beside(2, 5), [0, 5], 'he needs that himself');
  assert.deepEqual(beside(2, 30), [11, 22]);
});

test('a crossbowman leaves somebody with nothing his bow, once, and a spearman his pole', () => {
  const g = start(), p = g.s.players[0], { pickups } = g.s;
  p.ammo = 3; p.reserve = 0;
  fall(g, [3, 0, 0]);
  assert.equal(pickups[0].reward, 'ammo', 'who still has three gets rounds');
  p.ammo = 0;
  for (const [at, unit, reward] of [[8, 'crossbowman', 'crossbow'], [13, 'crossbowman', 'ammo'], [18, 'spearman', 'poleaxe'], [23, 'spearman', 'ammo']] as const) {
    g.s.time += 180;
    fall(g, [at, 0, 0], unit);
    assert.equal(pickups.at(-1)!.reward, reward);
  }
});
