import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { ALL, drives, hosts } from './record.ts';

// How every car drives with the switch off, to the last digit, so that nobody changes it without knowing. If one of these is red, players
// feel it: new numbers belong here only together with a change that is meant (tests/sim/driving/record.ts prints them). Changed since
// 24 December: on the host cars that hit each other, and the slide after the handbrake (everything without a handbrake stayed the same), and all brakes.
/** On a plain; over hills, kerbs, water, walls and parked cars; on the host with walls, glass and other cars; there without another car; the first two without a handbrake. */
const TODAY = {
  pickup: ['db85a2d6', '2d0e4af8', '7be8d0b6', '9ddf2e89', 'ac4447a5', 'fd781472'],
  sedan: ['68b5af75', '3796a220', '374d62a2', 'c50b1d61', 'f0355851', '49525cea'],
  suburban: ['015dd7db', '9569b902', 'f87d0f03', '5c232912', '605444a9', 'c6f011e6'],
  golfCart: ['06d22f52', 'e271f9ce', 'e08789b1', 'c5685909', '5f7b0859', '7140f934'],
  dirtBike: ['6e40fb57', 'ec50779a', '20abf476', 'fda45ab5', '2751ee3f', 'a6474ae6'],
  bus: ['3b4a8339', '03e29248', 'e2aa3743', '001e9cea', '63acfa84', '1d21e7fc'],
  glassBoat: ['0e3bb81a', '68bc87ae', 'c3b25fae', 'c578f451', '23b93807', '6e2e0639'],
  horse: ['66d62cef', 'cbe6972b', 'b87182aa', 'a1c7e635', 'f0db60cd', '744ab660'],
} as const;
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
for (const kind of ALL) test(`${kind}: drives as it was recorded, to the last digit`, () => {
  assert.equal(drives(kind, 'plain'), TODAY[kind][0], 'on a plain'); assert.equal(drives(kind, 'country'), TODAY[kind][1], 'over land'); assert.equal(hosts(kind), TODAY[kind][2], 'on the host'); assert.equal(hosts(kind, true), TODAY[kind][3], 'on the host, no other car'); assert.equal(drives(kind, 'plain', true), TODAY[kind][4], 'on a plain, no handbrake'); assert.equal(drives(kind, 'country', true), TODAY[kind][5], 'over land, no handbrake');
});
