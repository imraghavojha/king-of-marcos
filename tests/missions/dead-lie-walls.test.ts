import { test } from 'node:test';
import { deadLie } from './dead-lie.ts';

test('mission 16 from beginning to end, ladders, bridge and breach: no dead man hangs in the air', () => deadLie('16-first-day', 1, 3, 150));
test('mission 9 from beginning to end: no dead man hangs in the air', () => deadLie('09-top-down', 1, 3, 100));
