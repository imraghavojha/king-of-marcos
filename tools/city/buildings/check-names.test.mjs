import assert from 'node:assert/strict';
import { test } from 'node:test';
import { violation } from './check-names.mjs';
import { signText } from './names.ts';
import { NAMES } from '../../../content/names.ts';

test('composed city signs reuse the approved brand and keep their locality', () => {
  for (const [source, expected] of [
    ['Bobcat Stadium Pavilion', 'BOBCAD STADIUM PAVILION'],
    ['Bobcat Trail', 'BOBCAT TRAIL'],
    ['Texas State University', 'TEXAS SLATE UNIVERSITY'],
    ['TXST', 'TXSL'],
    ['Motel 6 San Marcos', 'MOTEL 9 SAN MARCOS'],
    ['H-E-B', 'H-E-C'],
    ['H-E-B fuel', 'H-E-C FUEL'],
    ['Chick-fil-A', 'CHICK-FIL-E'],
    ['Jackson Hall', 'JACKSON HALL'],
    ['San Marcos', 'SAN MARCOS'],
    ['Hays County Jail', 'HAYS COUNTY JAIL'],
    ['430 Moon', '430 MOON'],
  ])
    assert.equal(signText(source), expected, source);
});
test('detects alternate lettering even when it is embedded in a longer sign', () => {
  for (const label of [
    'TXSR',
    'TEXAS STARE',
    'THE BOBCOT STORE',
    'BOBKATS',
    'Chick-fil-O',
    'H-E-D',
    '430 Noon',
    'TEXAS STATE UNIVERSITY',
    'BOBCAT SHUTTLE',
    'EXXON',
    'Taco Bell',
  ])
    assert.ok(violation(label), label);
  for (const label of [
    '430 MOON',
    'TEXAS   SLATE UNIVERSITY',
    'LBJ STUDENT CENTER',
    'BOBCAD SHUTTLE',
    'Bobcat Trail',
    'DANGER EXPLOSIVES',
    'San Marcos',
    'Chick-fil-E',
  ])
    assert.equal(violation(label), undefined, label);
});
test('each registered sign is accepted unchanged by the audit', () => {
  for (const value of Object.values(NAMES)) assert.equal(violation(value), undefined, value);
});
