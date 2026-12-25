import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { ALL, drives, hosts } from './record.ts';

// How every car drives with the switch off, to the last digit, so that nobody changes it without knowing. If one of these is red, players
// feel it: new numbers belong here only together with a change that is meant (tests/sim/driving/record.ts prints them). Changed since
// 24 December: only what happens on the host when cars hit each other (third column).
/** On a plain; over hills, kerbs, water, walls and parked cars; on the host with walls, glass and other cars; the first two without a handbrake. */
const TODAY = {
  pickup: ['c4ced8bb', '9baf44f2', '5c87b01d', '377859ab', '37579ae2'],
  sedan: ['bdea638f', 'ce46968c', 'fca3a803', 'f887e548', '52b149d4'],
  suburban: ['025c9b13', '8cb8db49', 'fb948821', 'e3478d2b', 'f2d02808'],
  golfCart: ['212b6963', '9861dcd6', 'dfcfb3a6', 'fab17188', '1d707874'],
  dirtBike: ['f20545be', 'f5685826', '20abf476', 'cdd17520', '2f7cecb6'],
  bus: ['69004f5f', '016287ae', '5bd9c0ab', '63acfa84', '1d21e7fc'],
  glassBoat: ['0e3bb81a', '68bc87ae', 'c3b25fae', '23b93807', '6e2e0639'],
  horse: ['66d62cef', 'cbe6972b', 'b87182aa', 'f0db60cd', '744ab660'],
} as const;
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
for (const kind of ALL) test(`${kind}: drives as it was recorded, to the last digit`, () => {
  assert.equal(drives(kind, 'plain'), TODAY[kind][0], 'on a plain'); assert.equal(drives(kind, 'country'), TODAY[kind][1], 'over land'); assert.equal(hosts(kind), TODAY[kind][2], 'on the host');
  assert.equal(drives(kind, 'plain', true), TODAY[kind][3], 'on a plain, no handbrake'); assert.equal(drives(kind, 'country', true), TODAY[kind][4], 'over land, no handbrake');
});
