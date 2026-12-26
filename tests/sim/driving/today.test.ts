import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { slides } from '../../../src/shared/vehicle.ts';
import { ALL, drives, hosts } from './record.ts';

// With the switch off every car drives as it did on 24 December, to the last digit. If one of these changes, players feel it: do not
// write new numbers here because a test is red. Only the third is newer: since then cars hit each other. The other three were recorded before. Print them with `node --experimental-strip-types tests/sim/driving/record.ts`.
/** On a plain; over hills, kerbs, water, walls and parked cars; on the host with walls, glass and other cars; there without another car. */
const TODAY = {
  pickup: ['c4ced8bb', '9baf44f2', '5c87b01d', 'e6bb92b2'],
  sedan: ['bdea638f', 'ce46968c', 'fca3a803', '2043561c'],
  suburban: ['025c9b13', '8cb8db49', 'fb948821', '0328a01b'],
  golfCart: ['212b6963', '9861dcd6', 'dfcfb3a6', '3ce1d0dd'],
  dirtBike: ['f20545be', 'f5685826', '20abf476', 'fda45ab5'],
  bus: ['69004f5f', '016287ae', 'e5cbcbd5', '86192ee5'],
  // The last two are newer (26 December, Mission 5): whoever sits in the boat sits on his own bench. With his place left out the sums before and after are the same: the boat drives as it did.
  glassBoat: ['0e3bb81a', '68bc87ae', 'dca49cf4', '25b5de1f'],
  horse: ['66d62cef', 'cbe6972b', 'b87182aa', 'a1c7e635'],
} as const;
const was = cars.on;
// The slide after a player's handbrake is newer and has its own test, slide.test.ts. Without it nothing else may have changed.
before(() => { cars.on = slides.on = false; });
after(() => { cars.on = was; slides.on = true; });
for (const kind of ALL) test(`${kind}: driven today as on 24 December, to the last digit`, () => {
  assert.equal(drives(kind, 'plain'), TODAY[kind][0], 'on a plain'); assert.equal(drives(kind, 'country'), TODAY[kind][1], 'over land'); assert.equal(hosts(kind), TODAY[kind][2], 'on the host'); assert.equal(hosts(kind, true), TODAY[kind][3], 'on the host, no other car');
});
