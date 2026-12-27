node --experimental-strip-types --test tests/missions/fittings.test.ts
npm run -s typecheck && echo 'types passed'
node --experimental-strip-types --test tests/missions/{toll-road,command}.test.ts
