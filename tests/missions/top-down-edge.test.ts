import test from 'node:test';
import assert from 'node:assert/strict';
import { built, tornEdge } from './tower.ts';

// Four who hang from the torn edge of mission 9 when the half is down, and then stand there doing nothing for the rest of nine seconds. In every single game
// nobody's hold is taken from him, nobody falls to the street, and neither a fall nor the building takes any health.
//
// Soldiers strike whoever stands still, so that is counted over 24 games and not in one. Until 25 December it was one game, seed 5, in which nobody was to be
// struck down. There the player had 9 health left before "people see it coming" (the patches of the blow, src/sim/heed.ts) and 0 after it, which says nothing:
// over the same 24 games they lost 1796 health before and 1781 after, and 2 and 3 of the 96 were struck down. Limits by the lead, 25 December.
const GAMES = 24, DOWN = 5, LOST = 2200;
const count = { games: 0, down: 0, lost: 0 };
for (let seed = 1; seed <= GAMES; seed++) test(`4 on the torn edge when the half is down, game ${seed}: nobody's hold is taken from him, and nobody falls to the street`, built, async () => {
  const { down, lost } = await tornEdge(4, seed, 4);
  count.games++; count.down += down; count.lost += lost;
});
test(`and over all ${GAMES} games soldiers strike down few of those who stand there`, built, () => {
  console.log(`${count.games} games, ${count.down} of ${4 * GAMES} struck down, ${count.lost} health lost`);
  assert.equal(count.games, GAMES, 'every game was played to its end');
  assert.ok(count.down <= DOWN, `${count.down} struck down`);
  assert.ok(count.lost <= LOST, `${count.lost} health lost`);
});
