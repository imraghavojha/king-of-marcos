import { test } from 'node:test';
import { deadLie } from './dead-lie.ts';

// One whole game of each mission, in files that run side by side: dead-lie, dead-lie-walls, dead-lie-a, -b, -c.
test('mission 1: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('01-quiet-hours', 1, 3, 20));
test('mission 2: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('02-toll-road', 1, 3, 20));
test('mission 3: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('03-dine-in', 1, 3, 20));
test('mission 5: no dead man hangs in the air, and nobody lives out of the world', () => deadLie('05-still-water', 1, 3, 20));
