import { contactPlayer } from '../../../src/sim/body.ts';
import { leaf } from './door.ts';
import { Course, toLocal, toWorld, type CourseDef, type Key, type Piece } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { atHisPlace, mode, who } from './captain.ts';
import { stairs, toHers } from './houses.ts';
import { lines } from './lines.ts';
import { along as upon, edges as lips, FOOT, GOES, JOLT, LATE, lines as ways, LONG, lost, name, onMast, PART, PARTS, pieces as lengths, RESTS, SIDE, SINKS, SLAM, tip } from './mast.ts';
import { inside as within } from '../../../src/sim/region.ts';
import { areas, DOME, saloonEdge, waitingLeaf } from './places.ts';
import { yard } from './yard.ts';
import { ALONG, aside, drop, fallen, FLOOR, HUNG, LANDS, pieces as ringPieces, planks, RADIUS, WIDE } from './ring.ts';
import { brought, flat, say, stopped } from './trial.ts';

// The big moment, and mast.ts is the steel of it. docs/SETPIECES.md says what it is for, PLAN.md where it sits in the evening.
//
// An old radio mast stands on the roof of the saloon and carries the Square's Christmas star. She lights it. The Guild was
// told to shoot at light: a burning stone takes the mast's feet away, it falls across the street, and the star goes into
// the dome of the courthouse. The mast is the only way off that roof. It gives way behind whoever runs over it, the hole in the
// dome leads onto a bridge of planks, and that goes down into the hall, with the crew on it, on top of the captain.
//
// Whoever is in the hall already sees the other end of it: the star comes in, and the ring comes down.
type C = MissionContext;
const sub = (a: Vec3, b: Vec3) => a.map((v, n) => v - b[n]) as Vec3;

/** Metres past the end of the mast. There sits the star. */
const STAR = 2;
/** What is left of the saloon's sign: a platform behind the mast, and a frame without letters. They stand on it. Then it stands up. */
export const DECK: Vec3 = [-182.5, -16.8, 661];
const BACK = 8.4;
const deck: Piece = {
  id: 'deck', at: DECK, gentle: true,
  blocks: [
    { at: [0, 0, -BACK / 2], half: [2.5, 0.07, BACK / 2], surface: 'wood', look: 'wood' },
    ...[-1, 1].flatMap((x) => [-0.3, -BACK + 0.15].map((z) => ({ at: [x * 2.42, 1.7, z] as Vec3, half: [0.06, 1.7, 0.06] as Vec3, surface: 'metal' as const, look: 'steel' as const }))),
    ...[-1, 1].map((x) => ({ at: [x * 2.42, 3.4, -BACK / 2] as Vec3, half: [0.05, 0.05, BACK / 2] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    // The side to the edge of the roof is closed as well: its back comes up, and whoever ran off there ran over the parapet.
    ...[0.55, 1.1].map((y) => ({ at: [-2.42, y, -BACK / 2] as Vec3, half: [0.05, 0.05, BACK / 2] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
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
    { t: SLAM + 2.9, turn: [0, 0.56, 0.03], ease: 'linear' },
    { t: SLAM + 3.6, move: [0, -3.8, -1.2], turn: [0, 0.2, 0.05], ease: 'fall' },
    { t: SLAM + 3.8, move: [0, -3.7, -1.2], turn: [0, 0.22, 0.04], ease: 'stop' },
  ],
  cues: [{ t: 0, what: 'crack', at: [0, 0, -1], energy: 0.8, dust: 0.1 }, { t: GOES, what: 'creak', at: [0, 0, -3], energy: 1 }, { t: SLAM + 0.1, what: 'crack', energy: 1 }, { t: SLAM + 3.6, what: 'hit', at: [0, 0, -4], energy: 1 }],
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
const STANDS: Vec3 = [2, 1.86, 0], STOPS: Vec3 = toWorld(BEFORE, STANDS), QUARTER = ALONG + Math.PI / 2;
const BARS: Piece['blocks'] = POINTS.map((p, i) => {
  const q = POINTS[(i + 2) % 5], long = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
  // In the plane of the mast's own side: a quarter turn, and then the lean of the bar.
  return { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], half: [0.05, 0.07, long], yaw: Math.PI / 2, pitch: -Math.atan2(q[1] - p[1], q[0] - p[0]), surface: 'metal', look: 'steel' };
});
const star: Piece = (() => {
  const on = (t: number) => tip(t, STAR).at, at = on(0), from = (p: Vec3) => p.map((v, n) => v - at[n]) as Vec3;
  const times = [0.12, 0.5, 1.4, ...Array.from({ length: 18 }, (_, i) => GOES + ((SLAM - GOES) * i) / 17), SLAM + 0.06, SLAM + 0.12, SLAM + 0.19];
  return {
    id: 'star', at,
    blocks: BARS,
    keys: [
      ...times.map((t): Key => ({ t, move: from(on(t)), turn: [0, tip(t, STAR).pitch, 0], ease: 'linear' })),
      // Its foot swings down under it.
      { t: SLAM + 0.52, move: from([STOPS[0], STOPS[1] + 0.5, STOPS[2] - 0.5]), turn: [QUARTER, 0.35, 0.3], ease: 'linear' },
      { t: SLAM + 0.75, move: from([STOPS[0], STOPS[1] + 0.12, STOPS[2] + 0.15]), turn: [QUARTER, -0.12, -0.1], ease: 'stop' },
      { t: SLAM + 1.1, move: from(STOPS), turn: [QUARTER, 0, 0], ease: 'fall' },
    ],
    cues: [{ t: SLAM, what: 'hit', energy: 1 }, { t: SLAM + 0.75, what: 'hit', energy: 0.9 }],
  } satisfies Piece;
})();
/** The same star once more, for the way down with everybody else, whenever that is. Until then it lies where nobody ever looks. */
const CELLAR: Vec3 = [-178, -48, 731];
const last: Piece = (() => {
  const alone = new Course({ pieces: [{ id: 'b', at: HUNG, yaw: ALONG, keys: planks, blocks: [] }] });
  alone.state.starts[0] = 1;
  const end = planks[planks.length - 1].t, n = Math.round(end / 0.1);
  return {
    id: 'last', at: CELLAR, blocks: BARS,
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
  pieces: [...ringPieces, ...lengths, deck, star, last, stone, gangway, leaf, waitingLeaf],
  // A vertical mast has no horizontal lip. Until it lands, someone in the
  // alley in line with it could catch it from the far end of the roof.
  edges: [...[-1, 1].map((z) => ({ id: z < 0 ? 'plankEast' : 'plankWest', on: 'bridge', a: [-3.2, 0.05, z * (WIDE + 0.02)] as Vec3, b: [3.2, 0.05, z * (WIDE + 0.02)] as Vec3, out: [0, z] as [number, number], climbs: 0.7 })), ...lips.map((e) => ({ ...e, shut: true as const }))],
  lines: ways,
};

// ---- Where people are
type P = PlayerState;
const steel = (c: C) => host(c).world.course!;
/** Metres along the mast, or -1 if they are not on it. */
const along = (c: C, p: P) => (p.health > 0 ? upon(steel(c), host(c).s.time, p.position) : -1);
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
function haul(c: C, p: P, at: Vec3, to: Vec3 = HUNG) {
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
  brought(c, p, to);
  c.act({ signal: 'moment/hauled' });
}
/** Behind it, with the mast, the street and the dome in front of them. */
export const WAIT: Vec3 = [-182.4, -16.7, 656.6];
const footing = (c: C, i: number): Vec3 => { const w = host(c).world.course!; return toWorld(w.poseAt(w.piece('deck'), host(c).s.time), [[0.3, 0.12, -4.4], [1.6, 0.12, -4.9], [-1.1, 0.12, -4], [0.6, 0.12, -6]][i % 4] as Vec3); };
/** Up along the mast, and a little beyond it: straight overhead there is no side to turn to, and they looked at an empty sky beside it. */
const OVER: Vec3 = [2.1, 19.8, 5.5];
/** On the roof everything that matters is in front of them and over their heads. */
const overhead = (c: C): Vec3 => { const w = host(c).world.course!; return toWorld(w.poseAt(w.piece('deck'), host(c).s.time), OVER); };
const step = (c: C, u: number): Vec3 => onMast(steel(c), host(c).s.time, Math.max(3, Math.min(LONG - 2, u)), 0, SIDE + 0.12);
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

/** The two sides of the roof over the portico. */
const gable = (kind: string, x: number, y: number, z: number, from: number, to: number) => kind === 'roof' && Math.abs(y + 11.5) < 0.4 && x > -185 && x < -178 && z > from && z < to;
/** The little house over the stairs behind the drum, which the tip lies on, and the railing inside. */
const breakThrough = (c: C) => open(c, (kind, x, y, z) => x > -182.2 && x < -177.4 && ((z > 718.5 && z < 721.2 && ((kind === 'roof' && Math.abs(y + 9.5) < 0.3) || (kind === 'wall' && Math.abs(y + 11.3) < 0.3))) || (kind === 'rail' && Math.abs(y + 11.5) < 0.3 && z < 725.6)));

/** Where one gets out from under it all and turns round. */
const CLEAR: Vec3 = [-179.4, -25.34, 721.6];

const ROOF = 1, HALL = 2;
/** Seconds after it begins. The mast starts when the stone is there. */
const HITS = FLIGHT + 0.4, at = (t: number) => HITS + t;
export const TIMES = { hits: HITS, slam: at(SLAM), sinks: at(SINKS[0]), slips: at(LATE), over: at(LATE + RESTS) };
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
  return c.players.some((p) => p.health > 0 && across(p)) ? HUNG : [FOOT[0], -8.3, 716];
}

export function moment(c: C) {
  const { counters } = c, g = host(c);
  if (mark(c, 'mo')) {
    for (const id of ['chain', 'knot']) c.act({ setProp: id, active: false });
    // Her way out of the balcony.
    open(c, (kind, x, y, z) => kind === 'rail' && Math.abs(x + 159) < 0.3 && Math.abs(y + 21) < 0.4 && Math.abs(z - 665.7) < 0.5);
  }
  if (counters['mo/go'] === undefined) { if (c.big === 'light') return stay(c); if (c.big) begin(c, ROOF); else { together(c); return gather(c); } }
  const t = since(c, 'mo/go');
  yard(c);
  // The second one has taken its place.
  if (since(c, 'mo/last') >= 0.4 && mark(c, 'mo/swap')) c.act({ piece: 'star', do: 'remove' });
  if (counters['mo/way'] === HALL) return below(c, t);
  if (!passed(c)) roofs(c, t);
  if (t >= HITS - 0.4 && mark(c, 'mo/mast')) { for (const id of [...lengths.map((q) => q.id), 'star', 'deck']) c.act({ piece: id, do: 'start' }); }
  if (t >= HITS && mark(c, 'mo/hits')) {
    c.act({ signal: 'mast/struck' });
  }
  if (t >= at(GOES) && mark(c, 'mo/goes')) c.act({ signal: 'mast/falls' });
  // The gable first, and a moment later the tip and her star in the shell of the dome.
  // And before that the front of the saloon, a storey under their feet: the steel comes down across its little wall, and that is no wall any more.
  if (t >= at(SLAM - 0.07) && mark(c, 'mo/front')) open(c, (kind, x, y, z) => (kind === 'wall' || kind === 'window' || kind === 'parapet') && y > -20 && y < -15.4 && x > -182 && x < -177.6 && z > 666.5 && z < 668.5);
  if (t >= at(SLAM) && mark(c, 'mo/gable')) {
    for (const e of lips) c.act({ course: e.id, open: true });
    c.act({ signal: 'mast/gable' });
    open(c, (kind, x, y, z) => (kind === 'parapet' && Math.abs(x + 180.5) < 5.2 && y > -13 && Math.abs(z - 709.2) < 0.6) || gable(kind, x, y, z, 707, 710));
  }
  if (t >= at(SLAM + 0.12) && mark(c, 'dome/hit')) {
    c.act({ signal: 'dome/hit' });
    breakIn(c);
  }
  // The roof behind it goes first, and the platform with it. Nobody goes back. Not sooner than whoever runs at once is over it.
  if (t >= at(SLAM + 3) && (t >= at(SLAM + ROOFED) || !g.s.players.some((p) => onRoof(c, p))) && mark(c, 'mo/hatch')) {
    c.act({ signal: 'roof/falls' });
    open(c, (kind, x, y, z) => ((kind === 'roof' && Math.abs(y + 17) < 0.3) || kind === 'partition') && y > -18 && x > -185 && x < -178 && z > 656 && z < 664);
  }
  // The edge of the saloon's roof, when nobody needs it any more to step across.
  if (t >= at(SINKS[0]) && counters['mo/hatch'] !== undefined && mark(c, 'mo/edge')) open(c, (kind, x, y, z) => kind === 'roof' && Math.abs(y + 17) < 0.3 && x > -183.4 && x < -179 && z > 664 && z < 668);
  SINKS.forEach((when, n) => {
    if (t < at(when) || !mark(c, 'mo/sinks' + n)) return;
    c.act({ signal: n ? 'mast/sinks/' + n : 'mast/sinks' });
    // The ridge of the gable.
    if (n === 2) open(c, (kind, x, y, z) => gable(kind, x, y, z, 710, 712.4));
  });
}

/** Seconds after it has struck for which the roof holds for whoever is still on it. Then what is left of the platform takes them along. */
const ROOFED = 4.7;
const onRoof = (c: C, p: P) => p.health > 0 && !p.stunt && p.position[2] < 668 && p.position[1] > -18 && !(along(c, p) >= 6);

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
  if (way === ROOF) stay(c);
  else all.forEach((p, i) => { if (!inHall(c, p) || p.health <= 0) haul(c, p, hall(i)); });
  if (counters['mo/pulled'] === undefined) c.act({ signal: 'dome/whistle' });
  if (way === ROOF) c.act({ piece: 'stone', do: 'start' });
  else c.act({ checkpoint: true });
}
/** What he runs to: a length of the mast further on, from its deck to above a man's head. The lengths before it hide what is lower. */
const AHEAD: Vec3 = [0, 1.7, 4], STEEL: Vec3 = [1.1, 1.3, 4];
/**
 * Over the roofs, as the engine wants it told: what matters in each part, and where one stands who starts it again. When a
 * part begins is up to the clock of the mast, further down. It waits for the whole crew on the platform behind the mast.
 */
const onto = (us: number[]): Spot[] => us.map((u) => ({ on: name(Math.floor(u / PART)), at: [0, SIDE + 0.12, u % PART] }));
const PLACES: Vec3[] = [[0.3, 0.12, -4.4], [1.6, 0.12, -4.9], [-1.1, 0.12, -4], [0.6, 0.12, -6]];
const after = (t: number) => (c: C) => since(c, 'mo/go') >= t;
export const big: Big = {
  place: 'platform',
  steps: [
    // Her star, right over them, and it comes on one point after another. For a moment nothing is wrong at all.
    { id: 'light', matters: { on: 'deck', at: OVER, pull: 0.95, wider: 8 }, stand: PLACES.map((at): Spot => ({ on: 'deck', at })), lost: Infinity, men: 'look' },
    // What comes for it comes in from the left.
    { id: 'whistle', after: 11, matters: { on: 'deck', at: OVER, pull: 0.9, wider: 8 }, stand: PLACES.map((at): Spot => ({ on: 'deck', at })), lost: Infinity, men: 'look' },
    // On from where they are looking already, and the part of it that goes over close to them. Its foot is behind the platform, and nobody
    // turns fast enough to go with its tip. It begins a second before the mast goes: whoever is looking elsewhere needs that second to be there.
    { id: 'falls', after: 0, when: after(at(GOES - 1)), matters: { on: 'mast', at: [0, 0, 6], half: [1, 1, 4], pull: 1, wider: 12 }, men: 'busy' },
    { id: 'bridge', after: 0, when: after(TIMES.slam + 0.4), matters: { on: name(0), at: [0, 1.7, 7], half: [1.1, 1.6, 3.5], pull: 0.8, wider: 4 }, stand: onto([6, 7.3, 8.6, 9.9]), lost: Infinity, men: 'busy' },
    { id: 'sinks', after: 0, when: (c) => after(TIMES.sinks - 0.1)(c) || c.counters['mo/in'] !== undefined, matters: { on: name(PARTS - 1), at: AHEAD, half: STEEL, pull: 0.7, wider: 6 }, stand: onto([38, 36.5, 35, 33.5]), lost: Infinity, men: 'busy' },
    { id: 'planks', after: 0, when: (c) => c.counters['mo/in'] !== undefined, matters: { on: 'bridge', at: STANDS, pull: 0.75, wider: 6 }, stand: [0, 1, 2, 3].map((i): Spot => ({ on: 'bridge', at: spot(i) })), lost: Infinity, men: 'busy' },
    // The iron, three candles in four gone out, and somebody under it who gets up. The star lies beside it and is still lit.
    { id: 'down', after: 0, when: (c) => since(c, 'ring') >= LANDS + 0.4, matters: { at: [HUNG[0], FLOOR + 0.8, HUNG[2]], half: [2, 0.8, 2], pull: 0.85, back: 0.8 }, lasts: 8 },
  ],
};

/** All of them are up there: it begins after two seconds, also with somebody who looks at his boots. She lights it anyway, and the view is led there. */
function together(c: C) {
  const { s } = host(c), b = s.acts.big, crew = s.players.filter((p) => p.health > 0);
  if (c.id === 'star' && b && b.step < 0 && b.since && s.time - b.since > 60 && crew.every((p) => within(areas.platform, ...p.position))) b.since = Math.min(b.since, s.time - 12 * 30);
}
/** The bare roof is as good a place to watch as the deck. The snow ramp
 * interrupts the east parapet. Stop at its lip until the mast has landed. */
function stay(c: C) {
  host(c).s.players.forEach((p, i) => {
    const [x, y, z] = p.position;
    if (p.health <= 0 || y < -17.6) { haul(c, p, footing(c, i), overhead(c)); return; }
    // In the path of the falling steel, a step to the nearer side as
    // the stone hits. Keep normal wall collision and footing on that step.
    const dx = x - FOOT[0];
    if (!p.stunt && z > FOOT[2] && z < 668 && Math.abs(dx) < 2 && since(c, 'mo/go') >= HITS) {
      const side = dx < 0 ? -1 : 1;
      p.velocity[0] = side * Math.max(2, side * p.velocity[0]);
    }
    const lip = saloonEdge(1, z) - 0.25;
    if (x > lip && x < lip + 0.35 && p.velocity[0] > 0.1465 * p.velocity[2]) {
      // placed: 35 centimetres at most, back from the edge he walks over.
      p.position[0] = lip;
      p.velocity[0] = Math.min(0, p.velocity[0]);
    }
  });
}
// A runner has his feet on the steel. Speed from a slide or a fall
// cannot carry him on through a second collapse.
const running = (p: P) => !p.stunt && !p.floored && p.stance === 'stand' && p.velocity[2] > 1.7;
function roofs(c: C, t: number) {
  const { counters } = c, g = host(c), all = g.s.players, now = (key: string, when: number) => t >= when && mark(c, 'mo/' + key);
  if (counters['mo/in'] !== undefined) return inside(c);
  if (t < TIMES.slam) stay(c);
  if (now('run', TIMES.slam + 0.4)) c.act({ signal: 'mast/lies' });
  if (t > TIMES.slam + 1.2) say(c, 'bridge', lines.bridge);
  if (t > TIMES.slam + 2.6) say(c, 'move', lines.move);
  if (t < TIMES.slam) return;
  const clock = t - HITS;
  SINKS.forEach((when, n) => { if (clock >= when + 0.2 && mark(c, 'mo/jolt' + n)) jolted(c, n); });
  if (counters['mo/dive'] === undefined) {
    // There is about a second between losing the last support and the
    // kick of the far end. Account for the ground they cover in that time.
    const lead = Math.max(...all.map(p => {
      const u = along(c, p);
      return u < 0 ? (across(p) ? LONG : u) : u + Math.max(0, p.velocity[2]);
    }));
    // The last bend is uphill. Keep the tip in place for a runner crossing
    // under his own power rather than sliding him up a length of steel.
    const crossing = clock < LATE + 6 && all.some(p => running(p) && along(c, p) > 0);
    if (all.every(inDrum) || (clock >= SINKS[2] + 1 && lead >= LONG - 9) || (clock >= LATE && !crossing)) dive(c);
  }
  letGo(c, clock);
  const dived = since(c, 'mo/dive');
  // The tip has struck, and what was on it goes on: down the steel, in at the hole and onto the planks.
  if (dived >= 0.28 && mark(c, 'mo/through')) breakThrough(c);
  if (dived >= 0.35 && mark(c, 'mo/taken')) c.act({ sweep: 'in' });
  all.forEach((p, i) => {
    if (dived >= 0 || (across(p) && p.health > 0)) return;
    const u = along(c, p), [x, y, z] = p.position;
    // At the foot a late runner can still be on the saloon roof beneath
    // the truss. Let the moving deck carry him up before that roof breaks.
    const beneath = u >= 0 && u < 6 && y < onMast(steel(c), g.s.time, u)[1] - 0.25;
    if ((u >= 0 && !beneath) || (p.stunt && p.health > 0)) return;
    const near = Math.max(4, Math.min(LONG - 4, (z - FOOT[2]) / 0.985)), under = y < onMast(steel(c), g.s.time, near)[1] - 3.4;
    // Still on that roof: his feet go where the roof goes.
    if (!under && p.health > 0 && z < 668) { if (clock > SLAM + (beneath ? 3 : 3.9) && (counters['mo/off/roof' + p.id] === undefined || since(c, 'mo/off/roof' + p.id) >= 0.6)) { counters['mo/off/roof' + p.id] = c.tick; c.act({ sweep: 'on0', near: [x + p.velocity[0] * 0.4, y, z + p.velocity[2] * 0.4], radius: 2.2 }); } return; }
    // Slipped off it and caught nothing: somebody had a hand on them.
    if (under || p.health <= 0) haul(c, p, step(c, Math.max(near, first(c) * PART + 3 + i)));
  });
  if (dived < 0) return;
  keeps(c);
  // Whoever has gone over the side of the planks hangs from them, and that is on them too.
  // And whoever has gone down with the steel and lies in the snow is with them again as soon as the others are there: nobody walks home from here.
  const fell = (p: P) => dived > 1.2 && !p.stunt && p.position[1] < -19;
  const holds = (p: P) => p.health > 0 && p.stunt?.kind !== 'swept' && (onBridge(p) || (!!p.stunt && flat(p.position, HUNG) < 4.4)), arrived = all.every((p) => holds(p) || (p.health > 0 && !p.stunt && inDrum(p)));
  for (const p of all) {
    // It throws him in, and he comes down on his hands and knees.
    if (!p.stunt && onBridge(p) && dived > 0.6 && mark(c, 'mo/lands' + p.id)) throws(c, p, 20, [0, 0, 0.6]);
    // Somebody looks round on the gallery: the blow throws him back onto the planks. It asks again until he is there.
    if (!holds(p) && !p.stunt && p.health > 0 && inDrum(p) && dived > 0.9 && (c.counters['mo/back' + p.id] === undefined || since(c, 'mo/back' + p.id) >= 0.6)) {
      c.counters['mo/back' + p.id] = c.tick;
      c.act({ sweep: p.position[2] > HUNG[2] ? 'back' : 'in', near: p.position.map((v, n) => v + p.velocity[n] * 0.4) as Vec3, radius: 1.8 });
    }
  }
  if (arrived && dived > 0.9) mark(c, 'mo/arrived');
  if (!all.every((p) => holds(p) || fell(p)) && since(c, 'mo/arrived') < 2.6 && dived < 13) return;
  mark(c, 'mo/in');
  all.forEach((p, i) => { if (!onBridge(p) && !(p.stunt && p.health > 0)) haul(c, p, toWorld(BEFORE, spot(i)), toWorld(BEFORE, STANDS)); });
}
/** The hindmost length that still hangs there. */
const first = (c: C) => { let k = 0; while (k < PARTS - 1 && lost(steel(c), k)) k++; return k; };
/** Off their feet, onto hands and knees, and longer every time. Whoever hangs from it has other worries. */
const FLOORED = [20, 24, 28];
function jolted(c: C, n: number) {
  const g = host(c);
  for (const p of g.s.players) {
    if (p.stunt || along(c, p) < 0) continue;
    throws(c, p, FLOORED[n], [n === 1 ? 0.8 : -0.8, 0, -0.4]);
  }
}
function throws(c: C, p: P, ticks: number, push: Vec3) {
  const g = host(c), kit = g.s.kit[g.s.players.indexOf(p)];
  p.floored = ticks;
  p.reloading = false;
  kit.reload = kit.stage = 0;
  contactPlayer(g, p, { what: 'fall', cause: 'floor', push, ticks, metres: 0 });
}
/** From when on each length may go, and how long it waits for somebody who stands on it. */
const GO = [SINKS[1] + 0.1, SINKS[2] + 0.1, SINKS[2] + 2.4, SINKS[2] + 4], WAITS = 4.2, STUMBLES = 3.4;
function letGo(c: C, clock: number) {
  const dived = since(c, 'mo/dive'), on = host(c).s.players.filter((p) => p.health > 0);
  for (let k = 0; k < PARTS - 1; k++) {
    if (c.counters['mo/lost' + k] !== undefined) continue;
    const from = dived >= 0 ? 0 : GO[k] ?? Infinity;
    // In order: nothing hangs in the air behind them.
    // Nor two at once under somebody who goes down with the first of them.
    if (clock < from || (k && !(since(c, 'mo/lost' + (k - 1)) > (dived >= 0 ? 0 : 0.8)))) return;
    mark(c, 'mo/warns' + k);
    const late = since(c, 'mo/warns' + k), here = on.filter((p) => { const u = along(c, p); return u >= 0 && u < (k + 1) * PART + 1.2; });
    // He stands there and looks at the view. Its hind end goes down and it jerks forwards, and he stumbles on with it, on his own feet: where to is still up to him.
    if (dived < 0 && late > WAITS - 2.6) for (const p of here) if (!p.stunt && !p.floored) p.velocity[2] = Math.max(p.velocity[2], STUMBLES);
    if (here.length && late < (dived >= 0 ? 6 : WAITS)) return;
    // A hanging player's feet are outside the beam. The edge in his
    // hands, rather than the empty space below him, tells us where he is.
    const gripping = on.some(p => p.stunt && (p.stunt.kind === 'hang' || p.stunt.kind === 'pull') &&
      steel(c).def.edges?.[p.stunt.on]?.on === name(k));
    if (late < WAITS + 4 && (gripping || (dived < 0 && here.some(running)))) return;
    tear(c, k);
  }
}
function tear(c: C, k: number) {
  if (!mark(c, 'mo/lost' + k)) return;
  c.act({ piece: name(k), do: 'then' });
  for (const e of lips) if (e.on === name(k)) c.act({ course: e.id, open: false });
  c.act({ signal: 'mast/tears/' + k });
  // The floor of the saloon goes with the foot.
  if (k === 0) open(c, (kind, x, y, z) => y < -18 && y > -24 && x > -182.8 && x < -177.8 && ((kind === 'floor' && z > 657 && z < 668) || (kind !== 'floor' && kind !== 'stair' && z > 666.5 && z < 668.5)));
  // And the low wall in front of it, on the pavement.
  if (k === 0) open(c, (kind, x, y, z) => kind === 'partition' && y < -24 && y > -25.6 && x > -183 && x < -178 && z > 672 && z < 673.6);
}
/** The last of it goes through the shell of the dome. */
function dive(c: C) {
  if (!mark(c, 'mo/dive')) return;
  c.act({ piece: name(PARTS - 1), do: 'then' });
  c.act({ signal: 'mast/slips' });
}
/** On the planks, her star in front of them, forty candles under them, and thirteen metres of nothing under those. */
function inside(c: C) {
  const g = host(c), t = since(c, 'mo/in'), all = g.s.players, w = g.world.course!, now = w.poseAt(w.piece('bridge'), g.s.time);
  if (mark(c, 'mo/planks')) c.act({ signal: 'bridge/creaks' });
  // Whoever comes in last lands on his hands and knees as well.
  if (t < 0.7) for (const p of all) if (!p.stunt && onBridge(p) && mark(c, 'mo/lands' + p.id)) throws(c, p, 20, [0, 0, 0.6]);
  // What still hangs out there comes down now, however fast they were.
  letGo(c, Infinity);
  if (since(c, 'mo/dive') > 0.8 && mark(c, 'mo/through')) breakThrough(c);
  if (t > 0.6) fall(c);
  // Nobody rides down thirteen metres on his feet.
  if (since(c, 'ring') >= 0.42 && mark(c, 'mo/clings')) for (const p of all) if (onBridge(p)) throws(c, p, 27, [0, 0, -0.5]);
  if (since(c, 'ring') >= 1.4 && mark(c, 'mo/rides')) for (const p of all) if (p.health > 0) throws(c, p, 52, [0, 0, 0.5]);
  // Somebody may have jumped off by themselves. Twelve metres of that, and it is still not how anybody dies tonight.
  if (since(c, 'ring') >= 0 && since(c, 'ring') < LANDS + 1.5) for (const p of all) if (p.health > 0) p.health = Math.max(p.health, 70);
  const down = since(c, 'ring');
  // Nor does anybody stay under the floor whom the planks have pushed there.
  if (down >= LANDS) all.forEach((p, k) => { if (p.position[1] < FLOOR - 0.5 && flat(p.position, HUNG) < 6) haul(c, p, [HUNG[0] + Math.sin(k * 1.6) * (RADIUS + 1.1), FLOOR + 0.05, HUNG[2] + Math.cos(k * 1.6) * (RADIUS + 1.1)]); });
  // Nobody gets off between two floors.
  if (down < LANDS) keeps(c);
  if (down < LANDS) all.forEach((p, i) => {
    const [x, y, z] = toLocal(now, p.position);
    // Nor does anybody stay behind on a gallery while the planks go on down without them.
    if (p.health <= 0 || (!p.stunt && (Math.abs(x) > 3.5 || Math.abs(z) > WIDE + 0.9 || y < -1.6 || y > 2.6))) haul(c, p, toWorld(now, spot(i)), toWorld(now, STANDS));
  });
  if (down > LANDS + 2) over(c);
}
const END = 3.1;
/** At the open end it is just the last board: they stand there, and are not thrown back into the middle twice a second. While they wait for a friend nobody steps over the side either. */
function keeps(c: C) {
  const g = host(c), w = steel(c), now = w.poseAt(w.piece('bridge'), g.s.time);
  for (const p of g.s.players) {
    const [x, y, z] = toLocal(now, p.position);
    const waits = c.counters['mo/in'] === undefined, side = waits ? WIDE - 0.25 : Infinity;
    if (!(p.health > 0) || p.stunt || (Math.abs(x) <= END && Math.abs(z) <= side) || Math.abs(x) >= END + 0.8 || Math.abs(z) >= WIDE + 0.3 || y <= -0.6 || y >= 1.5) continue;
    p.position = toWorld(now, [Math.max(-END, Math.min(END, x)), Math.max(0.05, y), Math.max(-side, Math.min(side, z))]);
    p.velocity = [0, Math.max(0, p.velocity[1]), 0];
  }
}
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
