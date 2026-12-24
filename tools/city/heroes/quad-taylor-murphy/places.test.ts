// Missions 12 and 16 lead past this house: nothing they could use may move. What is compared, and how: ../old-main/keep.ts.
//   node --test --experimental-strip-types --no-warnings tools/city/heroes/quad-taylor-murphy/places.test.ts
// kept.json was recorded on 24 December 2026, before the first change to the rooms.
import { areas } from '../../../../content/missions/16-first-day/places.ts';
import { keep } from '../old-main/keep.ts';

await keep('quad-taylor-murphy', { flankNorth: areas.flankNorth.center, lampasas: areas.lampasas.center });
