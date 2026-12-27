set -u
npm run -s typecheck && echo 'types passed'
node --experimental-strip-types --test --test-name-pattern '^(10 |12 |14 |16 king)' tests/missions/fittings-stage.test.ts
node --experimental-strip-types --test --test-concurrency=1 tests/missions/{epiphany*,office*,quiet-floor,first-day}.test.ts
