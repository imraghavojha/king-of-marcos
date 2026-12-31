import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { slides } from '../../../src/shared/vehicle.ts';
import { drives } from './record.ts';

// With the switch off every car drives over open ground as it did on 24 December, to the last digit. If one of these changes, players feel it: do not
// write new numbers here because a test is red. These are what the game of 24 December gives with Node 22.18: another version may work out a sine in another last
// digit, and then the old game has to be asked again. Print them with `node --experimental-strip-types tests/sim/driving/record.ts`. What walls, parked cars and
// other cars do to it was in three more sums until 30 December. Since then the physics engine says that, and hull.test.ts and apart.test.ts ask for what it does.
const TODAY = {
  pickup: '6458a54f',
  sedan: 'e47bb55e',
  suburban: 'd933d700',
  golfCart: '72c7d27c',
  bus: '013e102d',
} as const;
const was = cars.on;
// The slide after a player's handbrake is newer and has its own test, slide.test.ts. Without it nothing else may have changed.
before(() => { cars.on = slides.on = false; });
after(() => { cars.on = was; slides.on = true; });
// The dirt bike and the horse have had limits of their own for pulling, stopping and leaning since 31 December: legs.test.ts asks for those. The boat stops as
// four tonnes on water do since then, and no longer within three metres: balks.test.ts. Pulling and turning it is the same.
for (const kind of Object.keys(TODAY) as (keyof typeof TODAY)[]) test(`${kind}: driven today as on 24 December, to the last digit`, () => assert.equal(drives(kind), TODAY[kind]));
test('glassBoat: pulls and turns as on 24 December, to the last digit', () => assert.equal(drives('glassBoat', 1800, false), 'bfe85c71'));
