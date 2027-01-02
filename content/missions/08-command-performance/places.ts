import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Area } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// c25905. Foot marks from tools/city/heroes/theatre-center/PLACES.md.
const mark = (center: Vec3, radius = 2.5, height = 2): Area => ({ center, radius, height });
export const building = 106;
/** The bus aisle and four passenger marks, shared by the sim and the boarding shot. */
// Where the seats of the bus are (`pair` in tools/models/vehicles/others.py): rows at z -2.5, -1.68, -0.86, two on each side at x 0.535 and 0.985. Between the rows
// people sat in the back of the seat before them, and it came out of their chests. The second has the row with a back in front of her, to rest her page on.
export const SEATS: Vec3[] = [[-0.985, 0.66, -2.5], [0.985, 0.66, -1.68], [-0.985, 0.66, -1.68], [-0.535, 0.66, -1.68]];
export const DRIVER_SEAT: Vec3 = [-0.78, 0.6, -4.55];
/** A late spectator can still see the first bus's cues after the spare arrives. */
export const boardingCue = (i: number, spare: boolean) => 'bus/in/' + i + (spare ? '/second' : '');
/** From the origin of the bus down to the road, and half its length and width with room for a pair of shoulders. */
const ROAD = 0.03, LONG = 6.7, WIDE = 1.75, DOORSTEP: Vec3 = [1.75, ROAD, -5.0];
export const BOARD_RUN = 5.3;
/** Share the actual distance round the bus with the driver admitting the cast. */
export function approachBus(bus: { position: Vec3; yaw: number }, from: Vec3) {
  const dx = from[0] - bus.position[0], dz = from[2] - bus.position[2], s = Math.sin(bus.yaw), k = Math.cos(bus.yaw);
  const x = dx * k - dz * s, z = dx * s + dz * k, start: Vec3 = [x, from[1] - bus.position[1], z], way: Vec3[] = [start];
  // Round whichever end is nearer. Somebody on the side of the door goes straight to it.
  if (x < WIDE) {
    const front = Math.abs(z + LONG) + Math.abs(DOORSTEP[2] + LONG) <= Math.abs(z - LONG) + Math.abs(DOORSTEP[2] - LONG), end = front ? -LONG : LONG;
    if (Math.abs(z) < LONG && x < 0) way.push([Math.min(x, -WIDE), ROAD, z], [-WIDE, ROAD, end]);
    way.push([WIDE, ROAD, end]);
  }
  way.push(DOORSTEP);
  return way;
}
/**
 * Bushes that are not there in this mission (`felled` in index.ts): they stood on the way the bus takes home, and the last film is taken inside it. A hedge
 * went through the seats and over the face of whoever reads. They are no bodies, so nothing else notices.
 */
export const ON_THE_WAY_HOME: readonly (readonly [number, number])[] = [[139.59, 321.28], [131.8, 323.83], [121.66, 323.62], [120.53, 324.42], [119.7, 323.23], [113.48, 320.94],
  // Beside the same way, where it leads round the two trees.
  [117.2, 328.91], [138.41, 326.75], [120.59, 328.88], [124.81, 328.98]];
export const traps = [487, 507];
/** Break the bar and its painted flat comes down on the impact mark. */
export const bars = [524, 526, 528];
/**
 * Rails round the landing that the army has broken out for its boats. A whole rail stands on the very edge, so nobody in the
 * water could get past it. With these gone there is a way up within a few strokes on every side.
 */
export const gaps = [12, 28, 63, 74, 84, 89, 100, 114, 176, 192];
export const start: Vec3 = [84.88, -34.695, 269.23];
export const areas = {
  /** The island, its water and all four banks. Every act has all of it. */
  pond: { center: [147, -33, 260], radius: 84, height: 13 },
  theatre: { center: [147, -32, 259.5], radius: 24.5, height: 9 },
  westBank: mark([82, -34.7, 269], 6, 4), northBank: mark([138, -35.9, 194], 6, 4), eastBank: mark([212, -36, 250], 6, 4), southBank: mark([156.5, -35.8, 324], 6, 4),
  westBridge: mark([103, -34.6, 266.5], 3, 3), northBridge: mark([140.5, -35.4, 213], 3, 3), eastBridge: mark([191, -35.4, 253.5], 3, 3), southBridge: mark([154.4, -35.4, 305], 3, 3),
  wings: mark([146.4, -33.67, 257.9], 9, 2.5),
  // Where the two big moments can begin: the stage, the pit, and the hall in front of it. Whoever would rather shoot at him from the seats is
  // fetched up. He parries that for as long as anybody likes, and the last scene would wait for ever.
  moment: mark([147.14, -33.67, 262.85], 13, 2.5),
  // The back of the stage, from about v -1.8 on: it burns, and the grid comes down there. A large circle, because an edge should be straight.
  upstage: mark([143.53, -33.67, 238.11], 18.2, 2.5),
  /** Where one holds the rope of the flap, three steps in front of it. */
  bolt: mark([141.04, -33.67, 255.65], 2),
  /** At the south end of the causeway, behind their shields. One comes at them from the water, on either side. */
  // On the open bank: they look along the causeway, and stand east of the four who run from its end to the bus. Behind the wall at z 325 nobody there saw anything.
  post: mark([161, -35.95, 321.5], 2.5),
  busStop: mark([142, -36, 324], 7, 4),
  spare: mark([118, -35.6, 322], 5, 4),
  westDoor: mark([121.036, -35.315, 263.861]),
  northDoor: mark([143.684, -35.315, 230.994]),
  eastDoor: mark([172.419, -35.315, 256.348]),
  southDoor: mark([152.322, -35.315, 288.762]),
  /** Where the guests wait to be let in, clear of the two men at the door. */
  forecourt: mark([117.2, -35.3, 264.6], 2.5),
  boxOffice: mark([131.448, -35.29, 259.178]),
  lobby: mark([130.878, -35.29, 262.192]),
  gantryWest: mark([133.557, -35.29, 259.779]),
  catwalkWest: mark([138.505, -29.39, 259.057]),
  /** South end of the west gallery, clear of the curtain. The whole stage and the seats are in view. */
  balcony: mark([139.6, -29.39, 262.2], 1.8),
  gantryEast: mark([159.285, -35.29, 256.023]),
  catwalkEast: mark([154.337, -29.39, 256.745]),
  booth: mark([148.444, -29.39, 271.754]),
  shop: mark([144.543, -35.29, 245.037]),
  dressingA: mark([135.642, -35.29, 270.592]),
  dressingB: mark([141.806, -35.29, 274.745]),
  /** Everything round the stage that is lower than the boards: ramps, docks, pit. Closed while something big goes on up there. */
  below: mark([146.4, -35.9, 257.9], 17, 1.6),
  /** Where the other costumes hang. */
  // On the approach side of the brick partition, clear of the rolling rail.
  rackKing: mark([140.9, -35.29, 272.65], 2), rackSergeant: mark([134.4, -35.29, 268.9], 2), rackTree: mark([143.2, -35.29, 246.2], 2),
  studio: mark([156.154, -35.29, 272.649]),
  /** Where the four actors are kept, at the east end of the studio. */
  actors: mark([159.6, -35.29, 272.4], 2),
  trapWest: mark([142.463, -33.67, 258.479], 1.4),
  trapEast: mark([150.379, -33.67, 257.323], 1.4),
  dockWest: mark([140.303, -35.29, 250.608]),
  dockEast: mark([150.198, -35.29, 249.164]),
  pit: mark([147.341, -35.29, 264.204]),
  lectern: mark([146.421, -33.67, 257.901]),
  fly0: mark([142.607, -33.67, 259.468], 2),
  fly1: mark([150.191, -33.67, 256.037], 2),
  fly2: mark([145.901, -33.67, 254.339], 2),
  /** Down front, where the four begged. */
  apron: mark([146.95, -33.67, 261.5], 1.6),
  wingL: mark([140.751, -33.67, 253.676], 2),
  wingR: mark([150.6, -33.67, 258.2], 2),
  /** Wide enough that he can be led under a flat without standing on its exact mark. */
  under0: mark([142.607, -33.67, 259.468], 3.2, 1.6),
  under1: mark([150.191, -33.67, 256.037], 3.2, 1.6),
  overTrap: mark([150.379, -33.67, 257.323], 3, 1.6),
  bar0: mark([146.6, -26.1, 258.9], 1),
  bar1: mark([146.2, -26.1, 256.6], 1),
  bar2: mark([145.9, -26.1, 254.3], 1),
  /** Dimmer board by the booth's west door, out of reach of his staff. */
  dimmer: mark([143.222, -28.4, 270.596], 2),
  /** Ropes and a crank that work the stage. The first two stand on its front edge, in reach of whoever has stepped off it into the pit. */
  swingRope: mark([151.454, -32.87, 261.916], 2), crank: mark([142.746, -32.87, 263.187], 2), weightRope: mark([152.2, -33.67, 256.4], 2),
  lever: mark([150.646, -32.7, 252.231], 2),
  /** Raked seats with no way in on foot. They hold the audience. */
  house: mark([148.071, -32.77, 269.201], 4),
  ringWest: mark([127.479, -29.39, 248.494]),
  ringEast: mark([159.109, -29.39, 239.301]),
} satisfies Record<string, Area>;

/** Five stepped rows of the raked seats, each with its own height. */
export const seats: Vec3[] = [-33.67, -33.37, -33.07, -32.77, -32.47].flatMap((y, row) => Array.from({ length: 12 }, (_, i) => {
  const u = (i - 5.5) * 1.02, v = 8.35 + row, [x, , z] = areas.lectern.center;
  return [x + u * Math.cos(0.145) + v * Math.sin(0.145), y, z - u * Math.sin(0.145) + v * Math.cos(0.145)] as Vec3;
}));

/** One place each in the second dressing room, so that nobody stands in somebody else. */
export const rooms: Vec3[] = [[141.2, -35.29, 274.72], [142.5, -35.29, 274.7], [141.1, -35.29, 275.5], [142.4, -35.29, 275.6]];

/** The block wall across each of the two dressing rooms. The house draws it among its furniture (`wardrobe` in tools/city/heroes/theatre-center/workroom.mjs) and gives it no body, so people and bullets went through brick. A little thinner than the drawn one, which hides it. */
export const structures: CompiledBuilding[] = [
  {
    id: 90080, name: 'Dressing room walls and rails', hero: false, enterable: false, min: [133, -35.4, 268.6], max: [143.8, -31.6, 274.6],
    panels: [
      ...([[133.11, 269.43], [138.78, 273.66]] as const).map(([x, z]): Panel => ({
        kind: 'wall', surface: 'concrete', build: 'slab', storey: 0, center: [x + 2.455 * Math.cos(0.145), -35.29 + 1.79, z - 2.455 * Math.sin(0.145)], half: [2.45, 1.79, 0.07], yaw: 0.145, pitch: 0,
        health: 9000, mass: 4000, need: 0, supports: [], outline: null, opening: null,
      })),
      // The rack of coats and both costume rails in theatre-center/workroom.mjs.
      // The two aisles lead to the mirror and the door at either end.
      ...([[135.642, 271.492, 0, 1.59, 0.11], [135.643, 269.773, 0.145, 1.86, 0.215], [141.313, 273.998, 0.145, 1.86, 0.215]] as const)
        .map(([x, z, yaw, width, depth]): Panel => ({
          kind: 'wall', surface: 'cloth', build: 'metalSheet', storey: 0, center: [x, -34.34, z], half: [width, 0.95, depth],
          yaw, pitch: 0, health: 9000, mass: 85, need: 0, supports: [], outline: null, opening: null,
        })),
    ],
  },
];
