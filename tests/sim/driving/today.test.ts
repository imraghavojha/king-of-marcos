import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { ALL, drives, hosts } from './record.ts';

// How every car drives with the switch off, to the last digit, so that nobody changes it without knowing. If one of these is red, players
// feel it: new numbers belong here only together with a change that is meant (tests/sim/driving/record.ts prints them). Changed since
// 24 December: on the host cars that hit each other, and the slide after the handbrake (everything without a handbrake stayed the same), and all brakes.
/** On a plain; over hills, kerbs, water, walls and parked cars; on the host with walls, glass and other cars; there without another car; the first two without a handbrake. */
const TODAY = {
  pickup: ['a17e2e3f', '6f12e072', '5ce854f4', '0e152d4a', '6f1f4481', '9ae67e1e'],
  sedan: ['90a2de5a', 'a20a5dc0', '0faaeb8b', '6697d2d8', 'ed689540', 'a7b8451b'],
  suburban: ['8d389f96', 'ffcad615', 'dcc4a9c5', '6660b9c7', 'be806bb5', 'aca2ed0c'],
  golfCart: ['12f5a255', '0a7cf2cc', '7b904dfa', 'edff3cce', '76d7cd04', '8a65ac67'],
  dirtBike: ['f20545be', 'f5685826', '20abf476', 'fda45ab5', 'cdd17520', '2f7cecb6'],
  bus: ['bc50b97e', 'f65bdbba', 'f4b6dec4', 'a3f9fee3', '9bfe8d5b', '87b16022'],
  glassBoat: ['0e3bb81a', '68bc87ae', 'c3b25fae', 'c578f451', '23b93807', '6e2e0639'],
  horse: ['66d62cef', 'cbe6972b', 'b87182aa', 'a1c7e635', 'f0db60cd', '744ab660'],
} as const;
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
for (const kind of ALL) test(`${kind}: drives as it was recorded, to the last digit`, () => {
  assert.equal(drives(kind, 'plain'), TODAY[kind][0], 'on a plain'); assert.equal(drives(kind, 'country'), TODAY[kind][1], 'over land'); assert.equal(hosts(kind), TODAY[kind][2], 'on the host'); assert.equal(hosts(kind, true), TODAY[kind][3], 'on the host, no other car'); assert.equal(drives(kind, 'plain', true), TODAY[kind][4], 'on a plain, no handbrake'); assert.equal(drives(kind, 'country', true), TODAY[kind][5], 'over land, no handbrake');
});
