// Every panel, place, door, light circuit and route of quad-academic stays as missions 12 and 16 and the open town found it. See keep.ts.
//   node --test --experimental-strip-types --no-warnings tools/city/heroes/quad-academic/places.test.ts
import { keep } from './keep.ts';

await keep('quad-academic');
