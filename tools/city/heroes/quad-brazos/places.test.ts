// Every panel, place, door, light circuit and route of quad-brazos stays as missions 12 and 16 and the open town found it. See ../quad-academic/keep.ts.
//   node --test --experimental-strip-types --no-warnings tools/city/heroes/quad-brazos/places.test.ts
import { keep } from '../quad-academic/keep.ts';

await keep('quad-brazos');
