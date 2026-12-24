// Every panel, place, door, light circuit and route of quad-nueces stays as missions 12 and 16 and the open town found it. See ../quad-academic/keep.ts.
//   node --test --experimental-strip-types --no-warnings tools/city/heroes/quad-nueces/places.test.ts
import { keep } from '../quad-academic/keep.ts';

// "round the terrace" has the point -18.6,-19.25 since the new walk: on the straight line at y = -19 he meets block.113 (0.6 m wide, its edge at y = -18.7)
// 1.3 degrees off square. He used to slip off it, now he holds against it. The point leads him past it. Anything from y = -19.1 to -19.4 does, with either walk.
await keep('quad-nueces');
