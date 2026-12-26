import assert from 'node:assert/strict';
import test from 'node:test';
import { startingReserve, WEAPON_STATS } from '../../src/shared/weapons.ts';
import type { Game } from '../../src/sim/index.ts';
import { rounds } from '../../tools/lab/balance.ts';

test('the shells of a gun he has lost are not counted', () => {
  const game = (clips: number[]) => ({ s: { players: [{ ammo: 2, reserve: 3 }], kit: [{ guns: ['pistol', 'pumpShotgun'], slot: 0, clips, spare: [0, 30] }] } }) as unknown as Game;
  const full = (w: 'pistol' | 'pumpShotgun') => WEAPON_STATS[w].magazine + startingReserve(w);
  assert.deepEqual(rounds(game([0, 4]), 0), [39, full('pistol') + full('pumpShotgun')]);
  assert.deepEqual(rounds(game([0, -1]), 0), [5, full('pistol')]);
});
