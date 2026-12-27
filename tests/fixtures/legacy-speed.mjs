// Test-only input for old animation courses built for a 6 m/s sprint.
// Each file runs in its own Node test process. Keep the game, matrix,
// network tests, simulation tests and every other worker on current gait.
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = new URL('../../', import.meta.url);
const courses = [
  ...['begins', 'critic', 'gives', 'leaps', 'seen', 'shock', 'side', 'slow', 'stance', 'under', 'upper', 'weight']
    .map(name => 'src/client/characters/motion/' + name),
  ...['aims', 'bars', 'climb', 'critic5', 'falls', 'first-picture', 'steps', 'through']
    .map(name => 'tests/characters/' + name),
];

if (process.env.NODE_TEST_CONTEXT && process.argv[1] &&
    courses.some(path => fileURLToPath(new URL(path + '.test.ts', root)) === resolve(process.argv[1]))) {
  const current = new URL('src/shared/gait.ts', root).href;
  const fixture = new URL('legacy-pace.ts', import.meta.url).href;
  registerHooks({
    resolve(specifier, context, next) {
      const result = next(specifier, context);
      return result.url === current && context.parentURL !== fixture
        ? { url: fixture, shortCircuit: true }
        : result;
    },
  });
}
