import { test } from 'node:test';
import { check, others, PARTS } from './meet.ts';

check(PARTS[3]);
test('no other mission places a car', others);
