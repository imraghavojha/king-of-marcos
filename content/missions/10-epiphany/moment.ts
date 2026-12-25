import { leaf } from './door.ts';
import { Course, toLocal, toWorld, type CourseDef, type Key, type Piece } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { atHisPlace, mode, who } from './captain.ts';
import { stairs, toHers } from './houses.ts';
import { lines } from './lines.ts';
import { DOME } from './places.ts';
import { ALONG, aside, drop, fallen, FLOOR, HUNG, LANDS, pieces as ringPieces, planks, RADIUS, WIDE } from './ring.ts';
import { brought, flat, say, stopped } from './trial.ts';

// The big moment. docs/SETPIECES.md says what it is for, PLAN.md where it sits in the evening.
//
// An old radio mast stands on the roof of the saloon and carries the Square's Christmas star. She lights it. The Guild was
// told to shoot at light: a burning stone takes the mast's feet away, it falls across the street, and the star goes into
// the dome of the courthouse. The mast is the only way off that roof. It gives way behind whoever runs over it, the hole in the
// dome leads onto a bridge of planks, and that goes down into the hall, with the crew on it, on top of the captain.
//
// Whoever is in the hall already sees the other end of it: the star comes in, and the ring comes down.
type C = MissionContext;
const sub = (a: Vec3, b: Vec3) => a.map((v, n) => v - b[n]) as Vec3;

/** Foot of the mast, and where its tip comes to lie: in front of the drum, over the pediment. */
export const FOOT: Vec3 = [-180.3, -16.9, 662];
const TIP: Vec3 = [-180.3, -8.55, 721.4];
/** Metres. The star sits on top of it. */
export const LONG = 60;
const STAR = LONG + 2;
/** From its middle to the side one walks on, once it lies. */
const SIDE = 0.45;
const run = Math.hypot(TIP[0] - FOOT[0], TIP[2] - FOOT[2]), yaw = Math.atan2(TIP[0] - FOOT[0], TIP[2] - FOOT[2]);
const RIDGE = 710.5 - FOOT[2];
/** How far it leans once it lies over the ridge with its foot at `y`, `back` metres behind the first place. */
const lies = (y: number, back = 0) => Math.PI / 2 - Math.atan((-10.23 - y) / (RIDGE + back));
const LIES = Math.PI / 2 - Math.atan((TIP[1] - FOOT[1]) / run);
/** Seconds after its start. */
const JOLT = 0.12, GOES = 2.3, SLAM = 5.7, SINKS = 11.6, SUNK = 12.5, SLIPS = 23.5, DOWN = 25.3;
const mast: Piece = {
  id: 'mast', at: FOOT, yaw,
  blocks: [
    // What one walks on. Four pipes, a tray for the cables, and rungs.
    { at: [0, LONG / 2, -SIDE + 0.03], half: [1, LONG / 2, 0.03], surface: 'metal', look: 'none' },
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({ at: [x * 0.94, LONG / 2, z * (SIDE - 0.06)] as Vec3, half: [0.06, LONG / 2, 0.06] as Vec3, surface: 'metal' as const, look: 'steel' as const }))),
    { at: [0, LONG / 2, -SIDE + 0.04], half: [0.3, LONG / 2, 0.035], surface: 'metal', look: 'steel' },
    // And a narrow one on each side of it, a hand's breadth away, up to the pipes. One can walk on all of that side: with the middle one alone people walked on air.
    ...[-1, 1].map((x) => ({ at: [x * 0.62, LONG / 2, -SIDE + 0.042] as Vec3, half: [0.21, LONG / 2, 0.02] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    ...Array.from({ length: 30 }, (_, i) => ({ at: [0, 1 + i * 2, -SIDE + 0.045] as Vec3, half: [0.92, 0.04, 0.035] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    // Arms for the ropes that held it. The ropes went years ago.
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({ at: [x * 1.75, 30, z * (SIDE - 0.06)] as Vec3, half: [1.15, 0.05, 0.05] as Vec3, surface: 'metal' as const, look: 'steel' as const }))),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({ at: [x * 2.6, 30, z * 1.3] as Vec3, half: [0.05, 0.05, 1.2] as Vec3, surface: 'metal' as const, look: 'steel' as const }))),
    // Every other panel has a brace on each side.
    ...Array.from({ length: 15 }, (_, i) => ({ at: [i % 2 ? 0.94 : -0.94, 2 + i * 4, 0] as Vec3, half: [0.035, 2, 0.035] as Vec3, pitch: i % 2 ? 0.19 : -0.19, surface: 'metal' as const, look: 'steel' as const })),
  ],
  keys: [
    // The stone is through its foot. It thinks about it.
    { t: JOLT, turn: [0, 0.02, 0.012], ease: 'stop' },
    { t: 0.5, turn: [0, 0.004, -0.006] },
    { t: GOES, turn: [0, 0.085, 0], ease: 'linear' },
    { t: SLAM, move: [0, -0.15, 0], turn: [0, LIES, 0], ease: 'fall' },
    { t: SLAM + 0.2, move: [0, -0.15, 0], turn: [0, LIES - 0.011, 0.002], ease: 'stop' },
    { t: SLAM + 0.5, move: [0, -0.15, 0], turn: [0, LIES, 0], ease: 'fall' },
    { t: SINKS, move: [0, -0.15, 0], turn: [0, LIES, -0.004], ease: 'linear' },
    // The roof goes under it.
    { t: SUNK, move: [0, -3.5, 0], turn: [0, lies(FOOT[1] - 3.5), 0.006], ease: 'fall' },
    { t: SUNK + 0.2, move: [0, -3.3, 0], turn: [0, lies(FOOT[1] - 3.3), 0.002], ease: 'stop' },
    { t: SUNK + 0.4, move: [0, -3.5, 0], turn: [0, lies(FOOT[1] - 3.5), 0], ease: 'fall' },
    { t: SLIPS, move: [0, -4, 0], turn: [0, lies(FOOT[1] - 4), 0.006], ease: 'linear' },
    // And the floor under that. From now on it is a way up from the street.
    { t: DOWN, move: [0, -7.3, -2], turn: [0, lies(FOOT[1] - 7.3, 2), 0], ease: 'fall' },
    { t: DOWN + 0.2, move: [0, -7.1, -2], turn: [0, lies(FOOT[1] - 7.1, 2), 0], ease: 'stop' },
    { t: DOWN + 0.4, move: [0, -7.3, -2], turn: [0, lies(FOOT[1] - 7.3, 2), 0], ease: 'fall' },
  ],
  cues: [
    // Until it lies there, hardly any dust: it is to be seen against the sky, dark and clear, from its foot to the star.
    { t: 0, what: 'hit', energy: 1, dust: 0.15 }, { t: 1, what: 'creak', at: [0, 12, 0], energy: 0.8, dust: 0 }, { t: GOES, what: 'crack', at: [0, 2, 0], energy: 1, dust: 0.15 }, { t: 3.8, what: 'creak', at: [0, 30, 0], energy: 1, dust: 0 },
    { t: SLAM, what: 'hit', at: [0, 49, 0.4], energy: 1 }, { t: SLAM + 0.1, what: 'hit', at: [0, 59, 0], energy: 1 }, { t: SLAM + 3, what: 'creak', at: [0, 34, 0], energy: 0.7 },
    { t: SINKS, what: 'crack', at: [0, 1, 0], energy: 1 }, { t: SUNK, what: 'hit', at: [0, 3, 0], energy: 1 }, { t: SUNK + 2.6, what: 'creak', at: [0, 44, 0], energy: 0.8 }, { t: SLIPS, what: 'creak', at: [0, 30, 0], energy: 1 }, { t: DOWN, what: 'hit', at: [0, 6, 0], energy: 1 },
  ],
};
/** What is left of the saloon's sign: a platform behind the mast, and a frame without letters. They stand on it. Then it stands up. */
export const DECK: Vec3 = [-182.5, -16.8, 661];
const BACK = 8.4;
const deck: Piece = {
  id: 'deck', at: DECK,
  blocks: [
    { at: [0, 0, -BACK / 2], half: [2.5, 0.07, BACK / 2], surface: 'wood', look: 'wood' },
    ...[-1, 1].flatMap((x) => [-0.3, -BACK + 0.15].map((z) => ({ at: [x * 2.42, 1.7, z] as Vec3, half: [0.06, 1.7, 0.06] as Vec3, surface: 'metal' as const, look: 'steel' as const }))),
    ...[-1, 1].map((x) => ({ at: [x * 2.42, 3.4, -BACK / 2] as Vec3, half: [0.05, 0.05, BACK / 2] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    ...[1.1, 2.2, 3.4].map((y) => ({ at: [0, y, -BACK + 0.15] as Vec3, half: [2.42, 0.05, 0.05] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
  ],
  keys: [
    { t: JOLT, move: [0, 0.12, 0], turn: [0, 0.03, 0.02], ease: 'stop' },
    { t: 0.5, turn: [0, 0.008, -0.01], ease: 'fall' },
    { t: GOES, turn: [0, 0.05, 0.01], ease: 'linear' },
    { t: GOES + 0.7, turn: [0, 0.13, -0.02] },
    { t: SLAM, turn: [0, 0.17, 0], ease: 'linear' },
    // The street jumps, and the back of it comes up like a hatch.
    { t: SLAM + 0.9, turn: [0, 0.52, 0], ease: 'fall' },
    { t: SLAM + 1.9, turn: [0, 0.54, 0.02], ease: 'linear' },
    { t: SLAM + 2.7, move: [0, -3.8, -1.2], turn: [0, 0.2, 0.05], ease: 'fall' },
    { t: SLAM + 2.9, move: [0, -3.7, -1.2], turn: [0, 0.22, 0.04], ease: 'stop' },
  ],
  cues: [{ t: 0, what: 'crack', at: [0, 0, -1], energy: 0.8, dust: 0.1 }, { t: GOES, what: 'creak', at: [0, 0, -3], energy: 1 }, { t: SLAM + 0.1, what: 'crack', energy: 1 }, { t: SLAM + 2.7, what: 'hit', at: [0, 0, -4], energy: 1 }],
};
/** From her balcony to the roof next door, over its little wall. She put it there, some winter. It begins where the
 *  floor ends: anywhere else it is a step in one's way. */
const PLANK: [Vec3, Vec3] = [[-158.5, -21.5, 665.6], [-162.2, -19.58, 665]];
const gangway: Piece = (() => {
  const [a, b] = PLANK, d = sub(b, a), flat = Math.hypot(d[0], d[2]);
  const half = Math.hypot(flat, d[1]) / 2 + 0.15, pitch = -Math.atan2(d[1], flat), board = (x: number, y: number, w: number, h: number) => ({ at: [x, y, 0] as Vec3, half: [w, h, half] as Vec3, pitch, surface: 'wood' as const, look: 'wood' as const });
  // And a rail to the street. She goes over there with a bag of bulbs in one hand.
  return { id: 'gangway', at: a.map((v, n) => (v + b[n]) / 2) as Vec3, yaw: Math.atan2(d[0], d[2]), keys: [], blocks: [board(0, 0, 0.72, 0.04), board(0.78, 0.5, 0.05, 0.42)] };
})();
/** Five bars make a star. It goes where the mast's tip goes until that hits the drum, and then on without it, into the far side. */
export const POINTS = Array.from({ length: 5 }, (_, i): Vec3 => [Math.sin(i * 1.2566) * 2.2, Math.cos(i * 1.2566) * 2.2, 0]);
/** The planks, before anything happens to them. */
const BEFORE = new Course({ pieces: ringPieces.filter((q) => q.id === 'bridge') }).poseAt(0, 0);
/** It comes in through the wall and stops on the planks, upright, at the far end. As if somebody had carried it there. */
const STANDS: Vec3 = [2, 1.86, 0], STOPS: Vec3 = toWorld(BEFORE, STANDS), QUARTER = ALONG + Math.PI / 2 - yaw;
const BARS: Piece['blocks'] = POINTS.map((p, i) => {
  const q = POINTS[(i + 2) % 5], long = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
  // In the plane of the mast's own side: a quarter turn, and then the lean of the bar.
  return { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], half: [0.05, 0.07, long], yaw: Math.PI / 2, pitch: Math.atan2(q[1] - p[1], q[0] - p[0]), surface: 'metal', look: 'steel' };
});
const star: Piece = (() => {
  const alone = new Course({ pieces: [mast] });
  alone.state.starts[0] = 1;
  const on = (t: number) => toWorld(alone.poseAt(0, 1 + t * 30), [0, STAR, 0]), at = on(0), from = (p: Vec3) => p.map((v, n) => v - at[n]) as Vec3;
  const times = [0.12, 0.5, 1.4, ...Array.from({ length: 18 }, (_, i) => GOES + ((SLAM - GOES) * i) / 17)];
  return {
    id: 'star', at, yaw,
    blocks: BARS,
    keys: [
      ...times.map((t): Key => ({ t, move: from(on(t)), turn: [0, angle(t), 0], ease: 'linear' })),
      // Its foot swings down under it.
      { t: SLAM + 0.5, move: from([STOPS[0], STOPS[1] + 0.5, STOPS[2] - 0.5]), turn: [QUARTER, 0.35, 0.3], ease: 'linear' },
      { t: SLAM + 0.75, move: from([STOPS[0], STOPS[1] + 0.12, STOPS[2] + 0.15]), turn: [QUARTER, -0.12, -0.1], ease: 'stop' },
      { t: SLAM + 1.1, move: from(STOPS), turn: [QUARTER, 0, 0], ease: 'fall' },
    ],
    cues: [{ t: SLAM, what: 'hit', energy: 1 }, { t: SLAM + 0.75, what: 'hit', energy: 0.9 }],
  } satisfies Piece;
  function angle(t: number) {
    const { keys } = mast;
    let a = { t: 0, turn: [0, 0, 0] as readonly number[] };
    for (const k of keys) {
      const turn = k.turn ?? [0, 0, 0];
      if (t <= k.t) { const u = (t - a.t) / (k.t - a.t), e = k.ease === 'fall' ? u * u : k.ease === 'linear' ? u : k.ease === 'stop' ? 1 - (1 - u) ** 2 : u * u * (3 - 2 * u); return a.turn[1] + (turn[1] - a.turn[1]) * e; }
      a = { t: k.t, turn };
    }
    return a.turn[1];
  }
})();
/** The same star once more, for the way down with everybody else, whenever that is. Until then it lies where nobody ever looks. */
const CELLAR: Vec3 = [-178, -48, 731];
const last: Piece = (() => {
  const alone = new Course({ pieces: [{ id: 'b', at: HUNG, yaw: ALONG, keys: planks, blocks: [] }] });
  alone.state.starts[0] = 1;
  const end = planks[planks.length - 1].t, n = Math.round(end / 0.1);
  return {
    id: 'last', at: CELLAR, yaw, blocks: BARS,
    keys: Array.from({ length: n + 1 }, (_, i): Key => {
      const t = i ? (i * end) / n : 0.034, { p, r } = alone.poseAt(0, 1 + t * 30);
      return { t, move: sub(toWorld({ p, r }, STANDS), CELLAR), turn: [QUARTER, 0.05 * Math.sin(t * 5) * Math.min(1, t), Math.asin(Math.max(-1, Math.min(1, r[1]))) * 0.2], ease: 'linear' };
    }),
  };
})();
/** From the engine at the forge to the mast's foot. */
const FORGE: Vec3 = [-67, -24, 760], STRUCK: Vec3 = [-180.6, -16.1, 662.4];
const FLIGHT = 2.2;
const arc = (u: number): Vec3 => [(STRUCK[0] - FORGE[0]) * u, (STRUCK[1] - FORGE[1]) * u + 88 * u * (1 - u), (STRUCK[2] - FORGE[2]) * u];
const stone: Piece = {
  id: 'stone', at: FORGE,
  blocks: [{ at: [0, 0, 0], half: [0.42, 0.36, 0.4], look: 'concrete' }, { at: [0, 0, 0], half: [0.36, 0.42, 0.34], yaw: 0.7, look: 'concrete' }],
  keys: Array.from({ length: 12 }, (_, i): Key => ({ t: ((i + 1) / 12) * FLIGHT, move: arc((i + 1) / 12), turn: [i * 0.8, i * 0.5, 0], ease: 'linear' })),
  // Gone, with a bang. Without a word about dust something that breaks brings all the dust of a fallen house, and for two seconds nobody saw the mast.
  cues: [{ t: FLIGHT, what: 'break', energy: 1, dust: 0.2 }],
};
export const course: CourseDef = {
  pieces: [...ringPieces, mast, deck, star, last, stone, gangway, leaf],
  // Whoever slips off it has a second chance.
  edges: [...[-1, 1].map((z) => ({ id: z < 0 ? 'plankEast' : 'plankWest', on: 'bridge', a: [-3.2, 0.05, z * (WIDE + 0.02)] as Vec3, b: [3.2, 0.05, z * (WIDE + 0.02)] as Vec3, out: [0, z] as [number, number] })), ...[-1, 1].map((x) => ({ id: x < 0 ? 'west' : 'east', on: 'mast', a: [x * 1.02, 1, -SIDE] as Vec3, b: [x * 1.02, LONG - 1, -SIDE] as Vec3, out: [x, 0] as [number, number] }))],
};

// ---- Where people are
type P = PlayerState;
const pose = (c: C) => { const w = host(c).world.course!; return w.poseAt(w.piece('mast'), host(c).s.time); };
/** Metres along the mast, or -1 if they are not on it. */
function along(c: C, p: P) {
  const [x, y, z] = toLocal(pose(c), p.position);
  return p.health > 0 && Math.abs(x) < 1.8 && z < 0.6 && z > -4 && y > 0 && y < LONG + 1 ? y : -1;
}
/** Still on that roof, and not in front of it. */
const beside = ({ health, position: [x, y, z] }: P) => health > 0 && y > -17.4 && x > -186.4 && x < -177 && z > 651.5 && z < 662;
/** On the roof of the courthouse, or in its dome. */
const across = ({ position: [x, y, z] }: P) => y > -14.6 && z > 707 && z < 745 && x > -200 && x < -157;
const inDrum = (p: P) => p.position[1] > -13.2 && p.position[1] < -9.6 && flat(p.position, HUNG) < 4.9;
const onBridge = (p: P) => { const dx = p.position[0] - HUNG[0], dz = p.position[2] - HUNG[2]; return p.health > 0 && Math.abs(p.position[1] - HUNG[1]) < 1.6 && Math.abs(dx * 0.99 - dz * 0.139) < WIDE + 0.1 && Math.hypot(dx, dz) < 3.9; };
/** Under the dome, or on a gallery round the well. From anywhere else in the hall one cannot see what hangs in it. */
function inHall(c: C, p: P) {
  const [x, y, z] = p.position;
  return onBridge(p) || y > -26 && y < -10 && flat(p.position, HUNG) < (y > -23 ? 9 : 6) && !host(c).world.covered(x, y + 1.4, z, HUNG[0], Math.max(-22.8, Math.min(y + 1.6, -13)), HUNG[2]);
}

/** Sets somebody down somewhere, as if a friend had them by the collar, with their face to what matters there. */
function haul(c: C, p: P, at: Vec3, to: Vec3 | null = HUNG) {
  const g = host(c), seat = g.s.vehicles.find((v) => v.occupants.includes(p.id));
  if (seat) seat.occupants.splice(seat.occupants.indexOf(p.id), 1);
  p.position = [...at];
  p.velocity = [0, 0, 0];
  p.health = Math.max(70, p.health);
  p.stance = 'crouch';
  p.vehicle = null;
  p.netTicks = 0;
  delete p.stunt;
  p.motion = newMotion();
  // A few steps back to the middle of the roof: the engine closes their eyes for that (`moved`), and they go on looking where they look.
  if (to) brought(c, p, to);
  c.act({ signal: 'moment/hauled' });
}
/** Behind it, with the mast, the street and the dome in front of them. */
export const WAIT: Vec3 = [-182.4, -16.7, 656.6];
const footing = (c: C, i: number): Vec3 => { const w = host(c).world.course!; return toWorld(w.poseAt(w.piece('deck'), host(c).s.time), [[0.3, 0.12, -4.4], [1.6, 0.12, -4.9], [-1.1, 0.12, -4], [0.6, 0.12, -6]][i % 4] as Vec3); };
/** On the roof everything that matters is in front of them and over their heads. */
const overhead = (c: C): Vec3 => { const w = host(c).world.course!; return toWorld(w.poseAt(w.piece('deck'), host(c).s.time), [1.5, 22, 4]); };
const onDeck = (c: C, p: P) => { const w = host(c).world.course!, [x, y, z] = toLocal(w.poseAt(w.piece('deck'), host(c).s.time), p.position); return p.health > 0 && Math.abs(x) < 2.6 && y > -0.6 && y < 3 && z < 0.4 && z > -BACK - 0.1; };
const step = (c: C, u: number): Vec3 => toWorld(pose(c), [0, Math.max(3, Math.min(LONG - 2, u)), -SIDE - 0.12]);
/** In the middle of the well, at the height of a man's hat. */
const UNDER: Vec3 = [HUNG[0], -22.9, HUNG[2]];
/** At the edge of the well, on the side they came from. */
const hall = (i: number): Vec3 => { const a = Math.PI + [0.25, -0.3, 0.8, -0.85][i % 4]; return [HUNG[0] + Math.sin(a) * 4, -25.3, HUNG[2] + Math.cos(a) * 4]; };

/** Takes pieces out of real houses. */
function open(c: C, test: (kind: string, x: number, y: number, z: number) => boolean) {
  const hit = new Map<number, number[]>();
  for (const q of host(c).world.boxes) if (test(q.panel.kind, ...(q.panel.center as Vec3))) hit.set(q.b, [...(hit.get(q.b) ?? []), q.id]);
  for (const [building, panels] of hit) c.act({ collapse: building, panels });
}
/** The north side of the drum, three walls wide, and a tooth of the roof over them. */
const breakIn = (c: C) => open(c, (kind, x, y, z) => (kind === 'wall' && z > 722.4 && z < 723.8 && x > -181.6 && x < -176.9 && y > -11 && y < -9) || (kind === 'roof' && z > 722.4 && z < 724.4 && x > -181.4 && x < -176.9 && y > -7.6 && y < -4.8));

/** Where one gets out from under it all and turns round. */
const CLEAR: Vec3 = [-179.4, -25.34, 721.6];

const ROOF = 1, HALL = 2;
/** Seconds after it begins. The mast starts when the stone is there. */
const HITS = FLIGHT + 0.4, at = (t: number) => HITS + t;
export const TIMES = { hits: HITS, slam: at(SLAM), sinks: at(SINKS), slips: at(SLIPS), over: at(DOWN + 0.4) };
/** It is over, and the hall is as it will be. Nobody goes home before that. */
export const passed = (c: C) => c.counters['mo/done'] !== undefined;
/** At the front of the platform. From here one watches it fall. */
const EDGE: Vec3 = [-181.6, -16.7, 660.3];
/** How to get up there: by her plank from the balcony, or for whoever is down in the street by the ladder behind the saloon. */
function upTo(c: C): Vec3 {
  // For whoever has got furthest. Somebody on the floor below is no nearer, however close.
  const left = (q: P) => flat(q.position, WAIT) + (q.position[1] < -22.6 ? 60 : 0), p = c.players.filter((q) => q.health > 0).sort((a, b) => left(a) - left(b))[0], [x, y, z] = p?.position ?? WAIT;
  // Up there, and it has not begun: it waits for a friend, or for somebody who looks. So the arrow says where to: straight up.
  const there = p && !c.big && y > -17.4 && flat(p.position, WAIT) < (c.counters['way/there'] ? 6 : 3);
  if (there) c.counters['way/there'] = 1; else delete c.counters['way/there'];
  if (there) return [WAIT[0], WAIT[1] + 20, WAIT[2]];
  // On its rungs nobody is told to look anywhere else, and not on the last one either: whoever turns round there steps off it.
  // At its foot the marker says up once, and does not take it back for half a step.
  const rungs = flat([x, y, z], LADDER) < (c.counters['way/rungs'] ? 3 : 1.6) && x < -185.1;
  if (rungs) c.counters['way/rungs'] = 1; else delete c.counters['way/rungs'];
  if (rungs) return [-183.6, -16.9, 661.2];
  // One step down from the ledge onto the roof between the two houses, and up the snow that lies against the saloon.
  if (y > -21.2 && (x < -161 || (x < -159 && z < 664.4))) return y < -18 && (x > -168 || Math.abs(z - 657.5) > 1.3) ? [-168.8, -20.5, 657.5] : WAIT;
  // Out of her room, and along the plank.
  if (y > -22.6 && x > -161.6) return x > -157.4 && z < 664.7 ? [-156.4, -21.5, 665.5] : [-162.1, -19.6, 665.3];
  // She has said it: a plank, off her balcony. The ladder is for whoever stands in front of it, and for everybody once her stairs are gone.
  return flat([x, y, z], LADDER) < 13 || !stairs(c) ? LADDER : toHers(c);
}
const LADDER: Vec3 = [-186.1, -24.3, 661.2];
/** Where the arrow points while it lasts. Null: it has nothing to say. */
export function pointer(c: C): Vec3 {
  if (c.counters['ring/down'] !== undefined) return CLEAR;
  if (c.counters['mo/way'] === HALL) return hall(0);
  // Whoever is set down in the last act has missed the roofs, and sees the other end of it.
  if (c.counters['mo/go'] === undefined) return c.id === 'court' ? hall(0) : upTo(c);
  if (since(c, 'mo/go') < TIMES.slam + 0.8) return since(c, 'mo/go') < at(GOES) ? WAIT : EDGE;
  if (fallen(c)) return DOME;
  // First to the end of it. Then through the wall.
  return c.players.some((p) => p.health > 0 && across(p)) ? HUNG : [TIP[0], TIP[1] + 0.3, 716];
}

export function moment(c: C) {
  const { counters } = c, g = host(c);
  if (mark(c, 'mo')) {
    for (const id of ['chain', 'knot']) c.act({ setProp: id, active: false });
    // Her way out of the balcony.
    open(c, (kind, x, y, z) => kind === 'rail' && Math.abs(x + 159) < 0.3 && Math.abs(y + 21) < 0.4 && Math.abs(z - 665.7) < 0.5);
  }
  if (since(c, 'mo/go') < TIMES.slam) around(c);
  if (counters['mo/go'] === undefined) { if (c.big === 'light') return stay(c); if (c.big) begin(c, ROOF); else { together(c); return gather(c); } }
  const t = since(c, 'mo/go');
  // The second one has taken its place.
  if (since(c, 'mo/last') >= 0.4 && mark(c, 'mo/swap')) c.act({ piece: 'star', do: 'remove' });
  if (counters['mo/way'] === HALL) return below(c, t);
  if (!passed(c)) roofs(c, t);
  if (t >= HITS - 0.4 && mark(c, 'mo/mast')) { for (const id of ['mast', 'star', 'deck']) c.act({ piece: id, do: 'start' }); }
  if (t >= HITS && mark(c, 'mo/hits')) {
    c.act({ signal: 'mast/struck' });
  }
  if (t >= at(GOES) && mark(c, 'mo/goes')) c.act({ signal: 'mast/falls' });
  if (t >= at(SLAM) && mark(c, 'dome/hit')) {
    c.act({ signal: 'dome/hit' });
    breakIn(c);
    open(c, (kind, x, y, z) => kind === 'parapet' && Math.abs(x + 180.5) < 5.2 && y > -13 && Math.abs(z - 709.2) < 0.6);
  }
  // The roof behind it goes first, and the platform with it. Nobody goes back.
  if (t >= at(SLAM + 1.9) && mark(c, 'mo/hatch')) {
    c.act({ signal: 'roof/falls' });
    open(c, (kind, x, y, z) => ((kind === 'roof' && Math.abs(y + 17) < 0.3) || kind === 'partition') && y > -18 && x > -185 && x < -178 && z > 656 && z < 664);
  }
  if (t >= at(SINKS) && mark(c, 'mo/sinks')) {
    c.act({ signal: 'mast/sinks' });
    open(c, (kind, x, y, z) => (kind === 'roof' && Math.abs(y + 17) < 0.3 && x > -183.4 && x < -179 && z > 664 && z < 668) || (kind === 'wall' && y > -20 && y < -16 && x > -182 && x < -180 && z > 666.5 && z < 668.5));
  }
  if (t >= at(SLIPS) && mark(c, 'mo/slips')) {
    c.act({ signal: 'mast/slips' });
    open(c, (kind, x, y, z) => y < -18 && y > -24 && x > -182.8 && x < -177.8 && ((kind === 'floor' && z > 657 && z < 668) || (kind !== 'floor' && kind !== 'stair' && z > 666.5 && z < 668.5)));
  }
}

/** Their map of the roof does not know the foot of the mast. Whoever walks against it is shown round it. */
function around(c: C) {
  const { s: { army: a }, world } = host(c), v = a.view;
  for (let i = c.tick % 3; i < v.count; i += 3) {
    const x = v.x[i] - FOOT[0], z = v.z[i] - FOOT[2];
    if (a.hp[i] <= 0 || v.pose[i] || Math.abs(x) > 1.8 || Math.abs(z) > 1.6 || Math.abs(v.y[i] - FOOT[1]) > 1) continue;
    const X = v.x[i] + (x < 0 ? -0.12 : 0.12);
    if (!world.blocked(X, v.y[i], v.z[i], 0.25, 1.6)) v.x[i] = X;
  }
}

/** For the hall. It waits until all of them are there. Seven seconds after the first one it stops waiting, and nobody is left out. */
function gather(c: C) {
  const { counters } = c, all = host(c).s.players, up = all.filter((p) => p.health > 0);
  // Not before she has lit it. Whoever is in the hall earlier finds a hall.
  if (!up.length || !stopped(c) || (c.id !== 'star' && c.id !== 'court')) return;
  const under = all.filter((p) => p.health > 0 && inHall(c, p));
  const wait = (key: string, list: P[], long: number) => {
    // Whoever falls off and is back within three seconds has not left.
    if (list.length) counters[key + '/seen'] = c.tick;
    if (since(c, key + '/seen') > 3) delete counters[key];
    if (!list.length) return false;
    if (counters[key] === undefined) counters[key] = c.tick;
    const t = since(c, key);
    return (list.length === all.length && t > long) || t > Math.max(8, long + 5);
  };
  // In the hall there is a man to fight first, and a chain on the railing. Whoever lets go of it decides when.
  const armed = under.length === all.length;
  if ((counters['mo/armed'] ?? 0) !== +armed) { counters['mo/armed'] = +armed; for (const id of ['chain', 'knot']) c.act({ setProp: id, active: armed }); }
  const pulled = armed && (c.used('chain') || c.used('knot'));
  // Somebody may go straight past it all and open the door. Then it comes for all of them.
  if (pulled) mark(c, 'mo/pulled');
  // He walks in on his own feet, and it is meant for him.
  const his = who(c) < 0 || mode(c) >= 3 || since(c, 'mo/under') > 25;
  if (pulled || (wait('mo/under', under, 6) && his) || (since(c, 'opened') > 2 && counters.opened > (counters['mo/hall'] ?? Infinity))) begin(c, HALL);
  // A door that somebody has shot open earlier in the evening ends nothing.
  mark(c, 'mo/hall');
}
function begin(c: C, way: number) {
  const { counters } = c, all = host(c).s.players;
  counters['mo/way'] = way;
  mark(c, 'mo/go');
  atHisPlace(c);
  all.forEach((p, i) => {
    if (way === ROOF ? !onDeck(c, p) : !inHall(c, p) || p.health <= 0) way === ROOF ? haul(c, p, footing(c, i), overhead(c)) : haul(c, p, hall(i));
  });
  if (counters['mo/pulled'] === undefined) c.act({ signal: 'dome/whistle' });
  if (way === ROOF) c.act({ piece: 'stone', do: 'start' });
  else c.act({ checkpoint: true });
}
/**
 * Over the roofs, as the engine wants it told: what matters in each part, and where one stands who starts it again. When a
 * part begins is up to the clock of the mast, further down. It waits for the whole crew on the platform behind the mast.
 */
const onto = (us: number[]): Spot[] => us.map((u) => ({ on: 'mast', at: [0, u, -SIDE - 0.12] }));
const PLACES: Vec3[] = [[0.3, 0.12, -4.4], [1.6, 0.12, -4.9], [-1.1, 0.12, -4], [0.6, 0.12, -6]];
const after = (t: number) => (c: C) => since(c, 'mo/go') >= t;
export const big: Big = {
  place: 'platform',
  steps: [
    // Her star, right over them, and it comes on one point after another. For a moment nothing is wrong at all.
    { id: 'light', matters: { on: 'deck', at: [1.5, 22, 4], pull: 0.95, wider: 8 }, stand: PLACES.map((at): Spot => ({ on: 'deck', at })), lost: Infinity, men: 'look' },
    // What comes for it comes in from the left.
    { id: 'whistle', after: 11, matters: { on: 'deck', at: [1.5, 22, 4], pull: 0.9, wider: 8 }, stand: PLACES.map((at): Spot => ({ on: 'deck', at })), lost: Infinity, men: 'look' },
    // On from where they are looking already, and the part of it that goes over close to them. Its foot is behind the platform, and nobody
    // turns fast enough to go with its tip. It begins a second before the mast goes: whoever is looking elsewhere needs that second to be there.
    { id: 'falls', after: 0, when: after(at(GOES - 1)), matters: { on: 'mast', at: [0, 8, 0], half: [1, 6, 1], pull: 1, wider: 12 }, men: 'busy' },
    { id: 'bridge', after: 0, when: after(TIMES.slam + 0.4), matters: { on: 'mast', at: [0, LONG - 2, 0], pull: 0.8, wider: 4 }, stand: onto([6, 7.3, 8.6, 9.9]), lost: Infinity, men: 'busy' },
    { id: 'sinks', after: 0, when: (c) => after(TIMES.sinks - 0.1)(c) || c.counters['mo/in'] !== undefined, matters: { on: 'mast', at: [0, LONG, -2], pull: 0.7, wider: 6 }, stand: onto([26, 24, 22, 20]), lost: Infinity, men: 'busy' },
    { id: 'planks', after: 0, when: (c) => c.counters['mo/in'] !== undefined, matters: { on: 'bridge', at: STANDS, pull: 0.75, wider: 6 }, stand: [0, 1, 2, 3].map((i): Spot => ({ on: 'bridge', at: spot(i) })), lost: Infinity, men: 'busy' },
    // The iron, three candles in four gone out, and somebody under it who gets up. The star lies beside it and is still lit.
    { id: 'down', after: 0, when: (c) => since(c, 'ring') >= LANDS + 0.4, matters: { at: [HUNG[0], FLOOR + 0.8, HUNG[2]], half: [2, 0.8, 2], pull: 0.85, back: 0.8 }, lasts: 8 },
  ],
};

/** All of them are up there: it begins after two seconds, also with somebody who looks at his boots. She lights it anyway, and the view is led there. */
function together(c: C) {
  const { s } = host(c), b = s.acts.big, crew = s.players.filter((p) => p.health > 0);
  if (c.id === 'star' && b && b.step < 0 && b.since && s.time - b.since > 60 && crew.every(beside)) b.since = Math.min(b.since, s.time - 12 * 30);
}
/** Nobody leaves that roof before the way is there. */
const stay = (c: C) => {
  // From the gutter one looks into the alley and not at the mast. They have five seconds of light to come to the middle by
  // themselves, and after that a second and a half each time.
  mark(c, 'mo/light');
  host(c).s.players.forEach((p, i) => {
    const key = 'mo/off/' + p.id, off = (c.counters[key] = onDeck(c, p) ? 0 : (c.counters[key] ?? 0) + 1);
    if (off && (!beside(p) || (off > 45 && since(c, 'mo/light') > 5))) { haul(c, p, footing(c, i), beside(p) ? null : overhead(c)); c.counters[key] = 0; }
  });
};
function roofs(c: C, t: number) {
  const { counters } = c, all = host(c).s.players, now = (key: string, when: number) => t >= when && mark(c, 'mo/' + key);
  if (counters['mo/in'] !== undefined) return inside(c);
  if (t < TIMES.slam) stay(c);
  if (now('run', TIMES.slam + 0.4)) c.act({ signal: 'mast/lies' });
  if (t > TIMES.slam + 1.2) say(c, 'bridge', lines.bridge);
  if (t > TIMES.slam + 3.4) say(c, 'move', lines.move);
  if (t < TIMES.slam) return;
  const front = Math.max(8, ...all.map((p) => (across(p) ? LONG - 6 : along(c, p))));
  all.forEach((p, i) => {
    if (across(p) && p.health > 0) return;
    const u = along(c, p), low = p.position[1] < -18.4;
    // Slipped off it: somebody had a hand on them.
    if (u < 0 && (low || p.health <= 0 || (t > TIMES.slam + 1.5 && !p.stunt))) haul(c, p, step(c, low && p.position[2] > 672 ? (p.position[2] - FOOT[2]) / Math.sin(LIES) : t > TIMES.sinks ? Math.max(20, front - 6 - i) : 6 + i * 1.3));
    else if (t > TIMES.sinks && u < 14) haul(c, p, step(c, Math.max(20, front - 6 - i)));
  });
  const there = all.every((p) => p.health > 0 && inDrum(p)), late = t > TIMES.slips - 0.3 || (all.some(inDrum) && since(c, 'mo/drum') > 7);
  if (all.some((p) => p.health > 0 && inDrum(p))) mark(c, 'mo/drum');
  if (!there && !late) return;
  mark(c, 'mo/in');
  all.forEach((p, i) => { if (!onBridge(p)) haul(c, p, toWorld(BEFORE, spot(i)), toWorld(BEFORE, STANDS)); });
}
/** On the planks, her star in front of them, forty candles under them, and thirteen metres of nothing under those. */
function inside(c: C) {
  const g = host(c), t = since(c, 'mo/in'), all = g.s.players, w = g.world.course!, now = w.poseAt(w.piece('bridge'), g.s.time);
  if (mark(c, 'mo/planks')) c.act({ signal: 'bridge/creaks' });
  // It does not end before the mast lies still out there, however fast they were.
  const i = w.piece('mast'), rests = (mast.keys.at(-1)?.t ?? 0) + 1.1 - (g.s.time - w.state.starts[i]) / 30;
  if (t > 0.5 && rests < LANDS + 2) fall(c);
  // Somebody may have jumped off by themselves. Twelve metres of that, and it is still not how anybody dies tonight.
  if (since(c, 'ring') >= 0 && since(c, 'ring') < LANDS + 1.5) for (const p of all) if (p.health > 0) p.health = Math.max(p.health, 70);
  const down = since(c, 'ring');
  // Nor does anybody stay under the floor whom the planks have pushed there.
  if (down >= LANDS) all.forEach((p, k) => { if (p.position[1] < FLOOR - 0.5 && flat(p.position, HUNG) < 6) haul(c, p, [HUNG[0] + Math.sin(k * 1.6) * (RADIUS + 1.1), FLOOR + 0.05, HUNG[2] + Math.cos(k * 1.6) * (RADIUS + 1.1)]); });
  // Nobody gets off between two floors.
  if (down < LANDS) all.forEach((p, i) => {
    const [x, y, z] = toLocal(now, p.position);
    // Nor does anybody stay behind on a gallery while the planks go on down without them.
    // At the open end it is just the last board: they stand there, and are not thrown back into the middle twice a second.
    if (p.health > 0 && !p.stunt && Math.abs(x) > END && Math.abs(x) < END + 0.8 && Math.abs(z) < WIDE + 0.3 && y > -0.6 && y < 1.5) {
      p.position = toWorld(now, [Math.sign(x) * END, Math.max(0.05, y), z]);
      p.velocity = [0, Math.max(0, p.velocity[1]), 0];
    } else if (p.health <= 0 || (!p.stunt && (Math.abs(x) > 3.5 || Math.abs(z) > WIDE + 0.9 || y < -1.6 || y > 2.6))) haul(c, p, toWorld(now, spot(i)), toWorld(now, STANDS));
  });
  if (down > LANDS + 2) over(c);
}
const END = 3.1;
function spot(i: number) { return [[-1.6, 0.14, 0], [0.4, 0.14, 0.4], [-0.4, 0.14, -0.5], [-2.7, 0.14, 0.2]][i % 4] as Vec3; }
function fall(c: C) {
  drop(c);
  if (mark(c, 'mo/last')) { aside(c); c.act({ piece: 'last', do: 'start' }); }
}
function over(c: C) {
  mark(c, 'mo/done');
  if (c.counters['mo/way'] === ROOF) return;
  c.act({ gaze: null });
  // They have seen the other end of it, and nobody has to go back up for this one.
  if (c.id === 'star') host(c).s.next = 'court';
}
/** From the floor: one of them misses the saloon and finds the dome, and the ring comes down. Outside her star stays where it is. */
function below(c: C, t: number) {
  const all = host(c).s.players, { counters } = c, hit = counters['mo/pulled'] !== undefined ? 0 : HITS;
  if (passed(c)) return;
  if (t >= hit && hit && mark(c, 'dome/hit')) { c.act({ signal: 'dome/hit' }); breakIn(c); }
  if (t < hit + (hit && 0.3)) return;
  if (mark(c, 'mo/look')) {
    all.forEach((p, i) => { if (!inHall(c, p) || p.health <= 0) haul(c, p, hall(i)); });
    // Not up at it: down here one sees it only when it is through the last floor. Where it will be.
    c.act({ gaze: { at: UNDER, pull: 0.8, wider: 10 } });
    drop(c);
  }
  // The last jerk of the chain. Whoever has run off is fetched, once.
  if (since(c, 'ring') > 1.35 && mark(c, 'mo/again')) all.forEach((p, i) => { if (!inHall(c, p)) haul(c, p, hall(i)); });
  // Nobody runs back under it.
  if (since(c, 'ring') < LANDS) aside(c);
  if (since(c, 'ring') > LANDS + 2.4) over(c);
}
