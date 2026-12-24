import assert from 'node:assert/strict';
import { test } from 'node:test';
import { order } from './page.mjs';

const now = 1_800_000_000_000, ago = (minutes) => now - minutes * 60_000;
const timing = `${ago(170)}_1_timing`, old = `${ago(120)}_2_picture`, young = `${ago(5)}_3_picture`, first = '0_4_picture', second = '0_5_picture';

test('a timing that may not start holds nobody up', () => {
  assert.deepEqual(order([timing, old, young], { own: old, room: 1, now }), [old, young]);
  assert.deepEqual(order([timing, old, young], { own: old, room: 3, now }), [timing, old, young]);
});
test('a frozen job keeps nobody waiting', () => assert.deepEqual(order([old, young], { own: young, frozen: new Set(['2']), now }), [young]));
test('a job that goes first goes first', () => assert.deepEqual(order([first, old, young], { own: old, now }), [first, old, young]));
test('after one of those, a picture that has waited long has its turn', () => {
  assert.deepEqual(order([first, second, timing, old, young], { own: old, room: 1, urgentLast: true, now }), [old, first, second, young]);
  assert.deepEqual(order([first, second, young], { own: young, urgentLast: true, now }), [first, second, young]);
});
test('right after a timing the other timings follow, but not before a job that goes first', () => {
  assert.deepEqual(order([old, `${ago(9)}_6_timing`, young], { own: old, together: true, now }), [`${ago(9)}_6_timing`, old, young]);
  assert.deepEqual(order([first, old, `${ago(9)}_6_timing`], { own: old, together: true, now }), [first, old, `${ago(9)}_6_timing`]);
});
