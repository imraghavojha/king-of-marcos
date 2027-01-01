import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { swings } from '../../../src/shared/doors.ts';
import { polygon } from '../../../src/sim/region.ts';

// Alkek, c27444. Floors at -3, 3.18, 8.6, 13, 17.4, 21.8 and 26.2. The breezeway cuts floor 2 into a north and a south wing.
// The open stair with the bell rope ends on floor 4. Above it only the corners go up.
const spot = (center: Vec3, radius = 3, height = 2) => ({ center, radius, height });
const HOUSE = [[-446, -12], [-380, -12], [-374, 104], [-440, 104]] as const;
export const start: Vec3 = [-351, -3.7, 40];
export const starts: Vec3[] = [start, [-349.6, -3.7, 41.6], [-349.4, -3.7, 38.4], [-347.8, -3.7, 40.2]];
export const WEST = 1.55;
/** The reader stands on the library side of the bench, facing the list. */
export const BESIDE_BENCH: Vec3 = [-346.65, -3.7, 35.6];

export const areas = {
  // Ground of the acts
  quad: polygon([[-383, -14], [-296, -14], [-296, 106], [-383, 106]], 0, 9),
  terrace: polygon([[-470, 30], [-440, 30], [-440, 66], [-470, 66]], 3, 5),
  low: polygon(HOUSE, 6, 9.4),
  high: polygon(HOUSE, 24, 7.4),

  // Outside
  steps: spot([-357, -3.7, 45], 6, 3),
  seal: spot([-408.8, 3.18, 45.6], 7),
  circle: spot([-336, -4.4, 40], 6),
  bench: spot([-345.4, -2.9, 35.6], 3),

  // Ways in and out
  north: spot([-406, 3.18, 34.5], 4),
  exit: spot([-409.7, 4, 59.8], 2),
  breakIn: spot([-410.1, 4, 56.7], 2),
  lobby: spot([-404, 3.18, 62], 6),
  // Beside the foot of the south-west stair, and two floors above it
  cable: spot([-419.5, 4.2, 84], 1.5),
  switch: spot([-415, 14, 71], 2),

  // The bell
  rope1: spot([-396, -3, 18.4], 2),
  rope2: spot([-398, 3.18, 20], 2),
  rope3: spot([-397, 8.6, 19.4], 2),
  rope4: spot([-396.1, 13, 20], 2),
  bell: spot([-396, 14.6, 18.6], 2),

  // Up
  desk: spot([-411, 3.18, 23.2], 4),
  third: spot([-404, 8.6, 14], 6),
  study: spot([-411, 13, 42], 6),
  lab: spot([-414, 13, 74], 6),
  southUp: spot([-385, 15.2, 89], 3),
  fifthSouth: spot([-394, 17.4, 76], 5),
  oak: spot([-398, 17.4, 34.5], 4),
  fifthNorth: spot([-399, 17.4, 5], 4),
  gallery: spot([-413.3, 26.2, 12.4], 5),
  list: spot([-413.3, 27.1, 13.4], 2),
  horn7: spot([-425, 26.2, 9], 2),
};
export type Mark = keyof typeof areas;

/** The way up, for whoever asks. Each once somebody is near the one before. */
/** Where a stair turns round. The next floor is then right above one's head, and a mark up there says nothing about the way. Each stands at the foot of the second flight. */
export const TURNS: Vec3[] = [[-395.6, 6, 13.2], [-395.6, 10.85, 13.2], [-396.7, 19.65, -2.4], [-398.6, 21.8, 2.9], [-396.7, 24.05, -2.4]];
export const UP: Vec3[] = [areas.north.center, areas.rope2.center, TURNS[0], areas.rope3.center, TURNS[1], areas.rope4.center, areas.study.center, areas.southUp.center, areas.fifthSouth.center, areas.oak.center, areas.fifthNorth.center, TURNS[2], TURNS[3], TURNS[4], areas.list.center];
/** And down again: the south-west corner stair, then across the lobby. */
export const DOWN: Vec3[] = [[-432.7, 21.8, 8.6], [-430.5, 17.4, 8.3], [-404, 17.4, 60], [-420, 15.2, 92], [-415, 13, 88], [-420, 8.6, 89], [-420, 3.18, 86], areas.exit.center];

/** Everybody with ears. `rope` is where he runs to. */
export interface Brother {
  id: string; at: Vec3; rope: Mark; pose: 'work' | 'sit' | 'guard'; yaw: number; lamp?: boolean;
  /** He walks this round, stops at each point and looks about him. */
  way?: Vec3[];
}
export const BROTHERS: Brother[] = [
  // Outside. It is a long way from there to the rope.
  { id: 'steps', at: [-359.5, -3.7, 48.4], rope: 'rope2', pose: 'guard', yaw: -1.6, lamp: true, way: [[-359.5, -3.7, 48.4], [-374, -0.9, 46], [-390, 3.18, 48], [-374, -0.9, 40], [-358, -3.7, 34]] },
  { id: 'circle', at: [-323.6, -6, 43.6], rope: 'rope2', pose: 'guard', yaw: 1.5, lamp: true, way: [[-323.6, -6, 43.6], [-338, -3.9, 46], [-344.5, -4.9, 51.5], [-332, -5, 48]] },
  { id: 'gate', at: [-404, 3.18, 41], rope: 'rope2', pose: 'guard', yaw: -1.6, lamp: true, way: [[-404, 3.18, 46], [-388, 3.18, 46], [-404, 3.18, 48], [-430, 3.18, 46]] },
  { id: 'porter', at: [-409, 3.18, 29], rope: 'rope2', pose: 'guard', yaw: 3.1, lamp: true, way: [[-409, 3.18, 27], [-419, 3.18, 17], [-406, 3.18, 11], [-402, 3.18, 22]] },
  { id: 'desk', at: [-413.4, 3.18, 23.4], rope: 'rope2', pose: 'work', yaw: -1.5 },
  { id: 'kettle', at: [-424, 3.18, 24], rope: 'rope2', pose: 'sit', yaw: -1.2, lamp: true },
  { id: 'cellar', at: [-409.7, -3, 40.3], rope: 'rope1', pose: 'work', yaw: 0.4, lamp: true },
  { id: 'maps', at: [-412, 8.6, 9.6], rope: 'rope3', pose: 'work', yaw: -1.2 },
  { id: 'stairhead', at: [-401, 8.6, 17], rope: 'rope3', pose: 'guard', yaw: 1.4, lamp: true, way: [[-401, 8.6, 17], [-402, 8.6, 5], [-414, 8.6, 5], [-416, 8.6, 20], [-402.6, 8.6, 26.4]] },
  { id: 'tongues', at: [-423, 8.6, 25], rope: 'rope3', pose: 'sit', yaw: -0.8 },
  { id: 'atlas', at: [-402.6, 8.6, 68.79], rope: 'rope3', pose: 'work', yaw: 0.2, lamp: true },
  { id: 'ringer', at: [-398.8, 13, 21.6], rope: 'rope4', pose: 'sit', yaw: -0.6, lamp: true },
  { id: 'ink', at: [-408, 13, 12.5], rope: 'rope4', pose: 'work', yaw: -1.9 },
  { id: 'rounds', at: [-405, 13, 46], rope: 'rope4', pose: 'guard', yaw: 3.0, lamp: true, way: [[-405, 13, 46], [-398, 13, 54], [-400, 13, 70], [-393, 13, 80], [-398, 13, 62], [-410, 13, 58]] },
  { id: 'reader', at: [-409.4, 13, 74.3], rope: 'rope4', pose: 'guard', yaw: 1.4, lamp: true },
];
/** Desk candles that can be snuffed, and whose they are. He has to get up and fetch a light. */
export const WICKS: { id: string; of: string }[] = [{ id: 'wick/desk', of: 'desk' }, { id: 'wick/kettle', of: 'kettle' }, { id: 'wick/maps', of: 'maps' }, { id: 'wick/ringer', of: 'ringer' }, { id: 'wick/reader', of: 'reader' }];
/** Nobody has put a desk there: his light stands on the floor in front of him. */
export const low = (b: Brother) => b.pose === 'guard' || b.id === 'maps';
export const deskOf = (b: Brother): Vec3 => [b.at[0] - Math.sin(b.yaw) * 0.8, b.at[1] + (low(b) ? 0.4 : 0.9), b.at[2] - Math.cos(b.yaw) * 0.8];
/** Two novices on floor 5. They are the blind man's eyes, and all they can see is a light. */
export const NOVICES: { at: Vec3; yaw: number }[] = [{ at: [-405.5, 17.4, 58], yaw: 0.2 }, { at: [-397.2, 17.4, 26], yaw: 2.9 }];
/** Their books matter more to them than you do. */
export const COPYISTS: [number, number, number, number][] = [[-416, 26.2, 9, 0.3], [-410, 26.2, 9.4, -0.4], [-417.5, 26.2, 15, 2.6], [-409, 26.2, 16, -2.6], [-421, 26.2, 12, 1.2], [-405.5, 26.2, 12.6, -1.4]];
/** Made to read aloud, so that somebody can write it down. */
export const READERS: Vec3[] = [[-412.6, 13, 72.4], [-411.2, 13, 73.6], [-413.8, 13, 74], [-412.4, 13, 75.2]];

/** Where the blind man walks when nobody makes a sound. Between shelves that lean. */
export const BLIND_WAY: Vec3[] = [[-398, 17.4, 60], [-398, 17.4, 48], [-405, 17.4, 40], [-398, 17.4, 30], [-398, 17.4, 14], [-406, 17.4, 23], [-412, 17.4, 31], [-406, 17.4, 40]];

/** The line of the south lobby's front. */
const FRONT = 0.128;
const pane = (center: Vec3, half: Vec3, health: number): Panel => ({
  kind: 'wall', surface: 'metal', build: 'metalDoor', storey: 1, center, half, yaw: FRONT, pitch: 0, health, mass: 140, need: 0, supports: [], outline: null, opening: null,
});
export const DOOR = 120001, BOARDS = 120002, RAILS = 120003, GRILLE = 120004;
/** Along the south front, metres east of the middle of the exit, a hand before the glass. */
const front = (d: number, half: number): { at: Vec3; half: number } => ({ at: [-409.89 + d * 0.9904, 3.18, 58.3 - d * 0.1385], half });
export const GRILLES = [front(-2.66, 1.5), front(2.6, 1.5), front(5.5, 1.5), front(8.4, 1.5), front(11.3, 1.5), front(14.2, 1.5), front(23.9, 1.5)];
/** Where one pushes: on the bar, from inside and from outside. And the red box over it. */
export const BAR: Vec3 = [-409.9, 4.22, 58.32], OUTSIDE: Vec3 = [-409.92, 4.22, 58.13], RED: Vec3 = [-409.41, 5.3, 58.23];
/** The two leaves of the exit, of steel, with a bar to push. They hang on the outer face of the wall, swing out onto the steps and lie back against it: five people come out here at a run. */
export const leaves = ([-1, 1] as const).map((s) => swings('exitLeaf' + (s > 0 ? 1 : 0), { at: [-409.911 + 0.495 * s * 0.9904, 4.58, 58.231 - 0.495 * s * 0.1385], half: [0.49, 1.39, 0.04], yaw: 0.139 }, s, -1, { angle: 2.5, seconds: 1.5 }));
/** The solid part under the grand steps, forty centimetres below them: strips across, as [from, to, top] in metres east of the middle. */
const UNDER: [number, number, number][] = [[-6.6, -4.5, 2.4], [-4.5, -3, 1.7], [-3, -1.5, 1.1], [-1.5, 0, 0.5], [0, 1.5, -0.1], [1.5, 3, -0.7], [3, 4.5, -1.3], [4.5, 9, -1.8], [9, 10.5, -2.4], [10.5, 12, -2.9], [12, 13.4, -3.3]];
const TURN = 0.139;
const strip = ([from, to, top]: [number, number, number], v = 4.2, wide = 11.4): Panel => {
  const u = (from + to) / 2;
  return {
    ...pane([-379.9 + u * Math.cos(TURN) + v * Math.sin(TURN), (top - 4.6) / 2, 40 - u * Math.sin(TURN) + v * Math.cos(TURN)], [(to - from) / 2 + 0.02, (top + 4.6) / 2, wide], 9000),
    kind: 'floor', surface: 'concrete', build: 'slab', yaw: TURN,
  };
};
/** The flights of the open stair and of the one in the north-west corner, as the building has them: middle, half width and length, turn, slope. */
const FLIGHTS: [Vec3, number, number, number, number][] = [
  [[-397.8, -1.5, 16.6], 1.21, 3.12, 0.14, 0.52], [[-395.4, 1.5, 16.3], 1.21, 3.12, -3, 0.52], [[-397.8, 4.4, 16.6], 1.21, 3.03, 0.14, 0.47], [[-395.4, 7.2, 16.3], 1.21, 3.03, -3, 0.47],
  [[-397.8, 9.6, 16.6], 1.21, 2.92, 0.14, 0.39], [[-395.4, 11.8, 16.3], 1.21, 2.92, -3, 0.39],
  ...[14, 18.4, 22.8].map((y): [Vec3, number, number, number, number] => [[-398.5, y, 0.6], 1.11, 2.42, 0.14, 0.47]), ...[16.2, 20.6, 25].map((y): [Vec3, number, number, number, number] => [[-396.3, y, 0.3], 1.11, 2.42, -3, 0.47]),
];
/** The building shows a railing on both sides of each flight, but one can walk through it, into the well. These stand in the same places and hold. */
const rails = FLIGHTS.flatMap(([[x, y, z], wide, long, yaw, pitch]) => [-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, k): Panel => {
  // Short upright pieces, one above the other. Along a slanted bar nobody slides, he sticks to it.
  const off = s * (wide - 0.03), run = (((k + 0.5) / 8) * 2 - 1) * (long - 0.1), flat = run * Math.cos(pitch), up = -run * Math.sin(pitch) + 0.5;
  return { ...pane([x + off * Math.cos(yaw) + flat * Math.sin(yaw), y + up, z - off * Math.sin(yaw) + flat * Math.cos(yaw)], [0.03, 0.62, ((long - 0.1) / 8) * Math.cos(pitch) + 0.02], 2600), kind: 'rail', build: 'railing', yaw };
})));
export const structures: CompiledBuilding[] = [
  { id: RAILS, name: 'Railings', hero: false, enterable: false, min: [-401, -4, -4], max: [-393, 28, 21], panels: rails },
  {
    // Floor 1 leads out under the grand steps, and from there nowhere. The brothers have boarded it up against the cold.
    // The hollow itself is open at the south-east corner. People crawled in and did not find the way back, so it is filled, and so is the ditch beside it,
    // up to the steps themselves: where the filling once ended one fell into what was left of it and never came out.
    id: BOARDS, name: 'Boarded front', hero: false, enterable: false, min: [-392, -4, 15], max: [-383, 1, 58],
    panels: [{ ...pane([-387.3, -1.4, 36.5], [20, 1.75, 0.08], 9000), surface: 'wood', build: 'woodPost', yaw: 1.71 }, ...UNDER.map((u) => strip(u)), strip([-6.6, 11.7, -2.2], -9.1, 1.95)],
  },
  {
    // What keeps everybody in until the alarmed door is open: it goes with the prop of its name. What one sees of it are the two leaves below.
    id: DOOR, name: 'exitShut', hero: false, enterable: false, min: [-412, 3, 57], max: [-408, 7, 60],
    panels: [pane([-409.911, 4.58, 58.231], [1, 1.4, 0.05], 900)],
  },
  {
    // The grille that comes down over the other entrances and the windows beside them every evening.
    id: GRILLE, name: 'South lobby', hero: false, enterable: false, min: [-415, 3, 53], max: [-384, 7, 61],
    panels: GRILLES.map(({ at: [x, y, z], half }) => pane([x, y + 1.45, z], [half, 1.5, 0.03], 5200)),
  },
];
