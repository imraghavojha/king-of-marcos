import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cars } from '../../../src/shared/solid.ts';
import { ALL, drives, hosts } from './record.ts';

// How every car drives with the switch off, to the last digit, so that nobody changes it without knowing. If one of these is red, players
// feel it: new numbers belong here only together with a change that is meant (tests/sim/driving/record.ts prints them). Changed since
// 24 December: on the host cars that hit each other, and the slide after the handbrake (everything without a handbrake stayed the same).
/** On a plain; over hills, kerbs, water, walls and parked cars; on the host with walls, glass and other cars; there without another car; the first two without a handbrake. */
const TODAY = {
  pickup: ['bacc9fc7', 'a8e855c4', 'e3072c40', 'cecf26c3', '377859ab', '37579ae2'],
  sedan: ['dbbce991', 'ce46968c', 'c4e90779', '8569217a', 'f887e548', '52b149d4'],
  suburban: ['06ed0959', 'ca84fccb', '80d98f2d', '1898aef8', 'e3478d2b', 'f2d02808'],
  golfCart: ['467db7b2', '540f9b40', '4c071847', 'b5fb55b4', 'fab17188', '1d707874'],
  dirtBike: ['f20545be', 'f5685826', '20abf476', 'fda45ab5', 'cdd17520', '2f7cecb6'],
  bus: ['69004f5f', '41cdc275', 'e5cbcbd5', '86192ee5', '63acfa84', '1d21e7fc'],
  glassBoat: ['0e3bb81a', '68bc87ae', 'c3b25fae', 'c578f451', '23b93807', '6e2e0639'],
  horse: ['66d62cef', 'cbe6972b', 'b87182aa', 'a1c7e635', 'f0db60cd', '744ab660'],
} as const;
const was = cars.on;
before(() => { cars.on = false; });
after(() => { cars.on = was; });
for (const kind of ALL) test(`${kind}: drives as it was recorded, to the last digit`, () => {
  assert.equal(drives(kind, 'plain'), TODAY[kind][0], 'on a plain'); assert.equal(drives(kind, 'country'), TODAY[kind][1], 'over land'); assert.equal(hosts(kind), TODAY[kind][2], 'on the host'); assert.equal(hosts(kind, true), TODAY[kind][3], 'on the host, no other car'); assert.equal(drives(kind, 'plain', true), TODAY[kind][4], 'on a plain, no handbrake'); assert.equal(drives(kind, 'country', true), TODAY[kind][5], 'over land, no handbrake');
});
