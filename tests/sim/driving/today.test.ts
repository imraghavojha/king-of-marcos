import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { ALL, drives, hosts } from './record.ts';

// With the switch off every car drives as it did on 24 December, to the last digit. If one of these changes, players feel it: do not
// write new numbers here because a test is red. Print them with `node --experimental-strip-types tests/sim/driving/record.ts`.
/** On a plain; over hills, kerbs, water, walls and parked cars; on the host with walls, glass and other cars. */
const TODAY = {
  pickup: ['c4ced8bb', '9baf44f2', '5c87b01d'],
  sedan: ['bdea638f', 'ce46968c', 'fca3a803'],
  suburban: ['025c9b13', '8cb8db49', '9f69ab50'],
  golfCart: ['212b6963', '9861dcd6', 'dfcfb3a6'],
  dirtBike: ['f20545be', 'f5685826', '20abf476'],
  bus: ['69004f5f', '016287ae', 'ccbe86be'],
  glassBoat: ['0e3bb81a', '68bc87ae', 'c3b25fae'],
  horse: ['66d62cef', 'cbe6972b', 'b87182aa'],
} as const;
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
for (const kind of ALL) test(`${kind}: driven today as on 24 December, to the last digit`, () => {
  assert.equal(drives(kind, 'plain'), TODAY[kind][0], 'on a plain'); assert.equal(drives(kind, 'country'), TODAY[kind][1], 'over land'); assert.equal(hosts(kind), TODAY[kind][2], 'on the host');
});
