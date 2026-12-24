// Every panel, place, door, light circuit and route of quad-academic stays as missions 12 and 16 and the open town found it. See keep.ts.
//   node --test --experimental-strip-types --no-warnings tools/city/heroes/quad-academic/places.test.ts
import { keep } from './keep.ts';

// "food hall under both bridges" has the point -10,-3.6 since the new walk. It lies on the old line. He runs through the corner at -14.6,-3.6 half a metre wider than
// before and then came along at y = -3.1 instead of -3.7, where a table (0.8 by 1.2 m) stands in his way at x = -9 that he now holds against. The point brings him back to his
// line before that. Anything from y = -3.4 to -3.8 does, with either walk.
await keep('quad-academic');
