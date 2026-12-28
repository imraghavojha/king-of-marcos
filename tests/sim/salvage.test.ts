import test from 'node:test';
import assert from 'node:assert/strict';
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
function fall(g: Game, position: Vec3, unit: UnitId = 'crossbowman') {
  g.events.length = 0;
  g.events.push({ type: 'soldierDeath', unit, soldier: 4, look: 0, position, yaw: 0, impulse: [0, 0, 0], cause: 'bullet' });
  salvage(g);
}

test('two loose rounds go once to a low player, even with four on the spot', () => {
  const g = start(4), { players, pickups } = g.s;
  const at: Vec3 = [1, 0, 0];
  fall(g, at);
  assert.equal(pickups.length, 0);
  for (const p of players) p.position = [0, 0, 0];
  for (const p of players.slice(1)) p.ammo = p.reserve = 0;
  fall(g, at);
  assert.equal(pickups[0].loose, 2);
  const grants = g.tick().events.filter(e => e.type === 'supply');
  assert.equal(grants.length, 1);
  assert.equal(grants[0].player, 1);
  assert.equal(grants[0].amount, 2);
  assert.equal(pickups.length, 0);
  assert.equal(players[0].reserve, 15);
  assert.equal(players[2].reserve, 0);
});

test('no bottomless wave, no loose box floating or duplicating a route box', () => {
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
  assert.equal(pickups.length, 2);
  g.s.time += 600;
  fall(g, [17, 0, 0]);
  g.s.time += 600;
  fall(g, [22, 0, 0]);
  assert.equal(pickups.length, 3);
  assert.ok(pickups.slice(1).every(p => p.loose === 2 && p.position[1] === 0));
});
