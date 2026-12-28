import assert from 'node:assert/strict';
import test from 'node:test';
import type { SimEvent } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import { ammunition } from '../../tools/lab/ammunition.ts';

function setup() {
  const players = [2, 7].map(id => ({ id, health: 100, unarmed: false, vehicle: null as number | null, weapon: 'pistol', ammo: 1, reserve: 0 }));
  const kit = players.map(() => ({ slot: 0, guns: ['pistol', 'pumpShotgun', 'knife'], clips: [15, -1, 1], spare: [20, 6, 0] }));
  return { players, kit, ammo: ammunition({ s: { players, kit } } as unknown as Game) };
}

test('count the final shot once, ignore a dropped gun, break a dry spell on resupply', () => {
  const { players, ammo } = setup();
  players[0].ammo = 0;
  ammo.sample([{ type: 'shot', shooter: 2, weapon: 'pistol' } as SimEvent]);
  for (let i = 1; i < 30; i++) ammo.sample([]);
  players[0].reserve = 2;
  ammo.sample([{ type: 'supply', player: 2, reward: 'ammo', amount: 2, weapon: 'pistol' }]);
  players[0].reserve = 0;
  for (let i = 0; i < 15; i++) ammo.sample([]);
  assert.deepEqual(ammo.report()[0], { id: 2, fired: 1, supplied: 2, gunsTaken: 0, emptied: 1, left: 0, drySeconds: 1.5, longestDry: 1, belowMagazineSeconds: 1.53 });
  assert.equal(ammo.report()[1].left, 1);
  assert.equal(ammo.report()[1].supplied, 0);
});

test('a spare weapon counts, a drive, unarmed start and downed time do not', () => {
  const { players, kit, ammo } = setup(), p = players[1];
  p.ammo = 0;
  p.unarmed = true;
  ammo.sample([]);
  p.unarmed = false;
  p.vehicle = 0;
  ammo.sample([]);
  p.vehicle = null;
  p.health = 0;
  ammo.sample([]);
  p.health = 100;
  kit[1].clips[1] = 1;
  ammo.sample([{ type: 'pickup', player: 7, weapon: 'pumpShotgun' }]);
  assert.deepEqual(ammo.report()[1], { id: 7, fired: 0, supplied: 0, gunsTaken: 1, emptied: 0, left: 7, drySeconds: 0, longestDry: 0, belowMagazineSeconds: 0 });
});
