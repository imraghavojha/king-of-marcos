import { test } from 'node:test';
import { deadLie } from './dead-lie.ts';

// One whole game of each mission, in files that run side by side: dead-lie, dead-lie-walls, dead-lie-a, -b, -c.
test('mission 12: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('12-quiet-floor', 1, 3, 20));
test('mission 13: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('13-bus-loop', 1, 3, 20));
test('mission 14: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('14-office-hours', 1, 3, 20));
test('mission 15: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('15-open-gym', 1, 3, 20));
