import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { CASES, life } from './life.ts';

const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh';
const SAYS: Record<keyof typeof CASES, string> = {
  late: 'who joins in the middle of an act or of its big moment stands with the others and sees the same',
  loading: 'a wall that breaks while somebody is still loading is gone for them too',
  back: 'who loses the line is back within three seconds as the same player, and his place is kept for two minutes',
  host: 'when the host leaves, the next one takes over, and all go to the next mission together',
  lost: 'when the line of the host breaks for good, the next one can choose the mission',
  down: 'when everybody is down, all start again at the same checkpoint and with the same walls',
  asleep: 'who does nothing or has the game in a background tab stays in the room, and is in the present again at once',
  stall: 'a line that is dead for three seconds costs nothing but these three seconds',
};
for (const name of Object.keys(CASES)) test(SAYS[name], { skip }, async () => assert.deepEqual(await life(name, '13-bus-loop'), []));
// Missions that change their walls by hand, and one that begins in cars.
for (const [mission, name] of [['04-new-year', 'late'], ['09-top-down', 'down'], ['02-toll-road', 'late']] as const) test(`${mission}: ${SAYS[name]}`, { skip }, async () => assert.deepEqual(await life(name, mission), []));
