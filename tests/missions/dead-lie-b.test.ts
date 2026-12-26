import { test } from 'node:test';
import { deadLie } from './dead-lie.ts';

// One whole game of each mission, in files that run side by side: dead-lie, dead-lie-walls, dead-lie-a, -b, -c.
test('mission 7: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('07-high-water', 1, 3, 20));
test('mission 8: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('08-command-performance', 1, 3, 20));
test('mission 10: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('10-epiphany', 1, 3, 20));
test('mission 11: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('11-last-mile', 1, 3, 20));
