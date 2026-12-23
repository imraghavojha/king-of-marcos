import type { Vec3 } from '../../../src/shared/types.ts';

// Road centre samples, westbound lane on the divided part of Loop 82.
// Only the broad approach cylinders call ambushes. No prescribed driving line.
const stop = (center: Vec3, radius = 8) => ({ center, radius });
export const start: Vec3 = [3477, -32.6, -415];
export const west = 2.02;
export const areas = {
  keys: stop([3474, -32.8, -418], 3),
  exit: stop([3364, -32.5, -341], 52), bend: stop([3290, -33, -267]),
  creek: stop([3120, -32, -157], 65), pursuit: stop([3199, -32, -178]),
  ovens: stop([2650, -32, -399], 15), loading: stop([2652, -32, -371], 4),
  kennel: stop([2698, -32, -395]), ditch: stop([2588, -32, -403]),
  crossing: stop([2439, -30, -420], 80), ramp: stop([2357, -29, -414]),
  fork: stop([2001, -27, -385], 55), stands: stop([1600, -36, -358], 110),
  turn: stop([1736, -33, -73], 120), lane: stop([1555, -36, 106]),
  lot: stop([1260, -36, 400], 31), forecourt: stop([1184, -36, 398]),
  deck: stop([1299, -24, -338], 48), workshop: stop([1409, -37, -327], 5),
  crest: stop([1154, -25, -292]), arena: stop([697, -36, -35], 58),
  ponies: stop([776, -36, -82]), river: stop([442, -40, 32], 44),
  spare: stop([219, -38, 331]),
  theatre: stop([224, -38, 326], 58), bridge: stop([360, -36, 591], 75),
  east: stop([473, -40, 29]), alleys: stop([174, -37, 376]),
  dogs: stop([293, -38, 606]), eastGate: stop([-120, -27, 674], 25),
  square: stop([-181, -25.1, 684], 17), cooler: stop([-182, -26, 699], 4),
  pawn: stop([-204, -25, 688]), steps: stop([-142, -27, 691]),
  loose: stop([-168, -26, 699], 3), escape: stop([-246, -24, 693]),
  springboard: stop([293,-38,606], 18), ditchWest: stop([360,-36,591], 18),
  engine: stop([462,-37,541]), bank: stop([609,-39,563], 35),
  austin: stop([1050,-37,367], 28), stadiumRoad: stop([863,-38,128], 28),
  infirmary: stop([750,-37,18], 16), ambulance: stop([741,-37,22], 4),
  hose: stop([726,-37,11], 3), cortege: stop([697,-36,-35], 38),
  viaduct: stop([216,-36,-133], 42), switch: stop([-236,-21,-238], 45),
  rise: stop([-521,-13,-335], 45), westFork: stop([-726,11,-191], 50),
  turnNorth: stop([-478, -26, 709], 36), uphill: stop([-508, -18, 485], 50),
  avenue: stop([-527, -7, 350]), bendWest: stop([-544, -2, 239], 50),
  hill: stop([-622, 4, 128]), gate: stop([-789, 12, -32], 48),
  last: stop([-736, 11, -53]), loop: stop([-636, 10, -102], 22),
  handoff: stop([-576, 14, -27], 12), latch: stop([-568, 14, -35], 3),
};
