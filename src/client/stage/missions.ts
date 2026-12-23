import type { Score } from './score.ts';
import { quietHours } from './missions/01.ts';
import { tollRoad } from './missions/02.ts';
import { dineIn } from './missions/03.ts';
import { newYear } from './missions/04.ts';
import { stillWater } from './missions/05.ts';
import { homeCourt } from './missions/06.ts';
import { highWater } from './missions/07.ts';
import { performance } from './missions/08.ts';
import { topDown } from './missions/09.ts';
import { epiphany } from './missions/10.ts';
import { lastMile } from './missions/11.ts';
import { quietFloor } from './missions/12.ts';
import { busLoop } from './missions/13.ts';
import { officeHours } from './missions/16-quad.ts';
import { firstDay } from './missions/16-first-day.ts';

export const scores: Record<string, Score> = {
  '01-quiet-hours': quietHours,
  '02-toll-road': tollRoad,
  '03-dine-in': dineIn,
  '04-new-year': newYear,
  '05-still-water': stillWater,
  '06-home-court': homeCourt,
  '07-high-water': highWater,
  '08-command-performance': performance,
  '09-top-down': topDown,
  '10-epiphany': epiphany,
  '11-last-mile': lastMile,
  '12-quiet-floor': quietFloor,
  '13-bus-loop': busLoop,
  '16-quad': officeHours,
  '16-first-day': firstDay,
};
