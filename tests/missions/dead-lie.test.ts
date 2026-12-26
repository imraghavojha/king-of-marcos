import { test } from 'node:test';
import { deadLie } from './dead-lie.ts';

// Missions 9 and 16 are in dead-lie-walls.test.ts, so that both files run side by side.
test('mission 4 from beginning to end: no dead man hangs in the air', () => deadLie('04-new-year', 1, 3, 60));
test('mission 6 from beginning to end: no dead man hangs in the air', () => deadLie('06-home-court', 1, 3, 200));
