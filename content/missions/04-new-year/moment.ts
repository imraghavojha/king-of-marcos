import type { CourseDef } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bowl, local, yaw } from './places.ts';

// The tower and the mast. docs/SETPIECES.md says what it is for, PLAN.md where it sits in the evening.
//
// A watch tower has stood by the king's box since they woke. When everything burns its ladder is the only way left, and
// whoever comes up it faces the stand. Midnight; the mast behind the stand leans, falls, and slides down the rows with its
// lamps still burning; it takes the tower's legs; the tower goes over into the seats with everybody on it; and what is left
// of four thousand people comes down past them and carries them across the field.

/** Local metres. The tower's foot, and the foot of the mast on the deck behind the last row. */
export const TOWER = { x: -30, z: 40, top: 14.02 };
export const MAST = { x: -73, z: 68, y: 13.1, long: 25.4 };
/** Seconds after midnight. */
export const BEAT = { mast: 2.6, slam: 6.4, struck: 9.1, over: 12.4, flood: 15.2, ashore: 31 };

/** The tower's own clock starts when the mast slams. */
const HIT = BEAT.struck - BEAT.slam,
  DOWN = BEAT.over - BEAT.slam;
const dx = TOWER.x - MAST.x,
  dz = TOWER.z - MAST.z,
  far = Math.hypot(dx, dz);
/** Turn of the mast's piece: its own +x points at the tower. */
const aim = Math.atan2(-dz, dx);
/** Where its foot is: metres along the way to the tower, and height. It kicks up as it goes over the edge of the deck. */
const foot = (metres: number, height: number): Vec3 => {
  const a = bowl(MAST.x, MAST.z, MAST.y),
    b = bowl(MAST.x + (dx / far) * metres, MAST.z + (dz / far) * metres, height);
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
};
/** Lying with its head this much lower than its foot, in radians below level. */
const down = (angle: number): Vec3 => [0, 0, -Math.PI / 2 - angle];
const seat = (x: number, z: number, up = 0): Vec3 => bowl(x, z, 0.56 + ((-40.8 - x) / 0.8) * 0.38 + up);
/** Where the tower's top comes down, and somebody can stand afterwards. */
export const LANDING = seat(-44.6, 40, 0.1);
/** The way the crowd takes: down the rows, over the field, through the tunnel, to the cells. */
export const FLOOD: Vec3[] = [
  LANDING, seat(-41.6, 40, 0.1), bowl(-38.6, 40, 0.25), bowl(-30, 42, 0.25), bowl(-18, 45.4, 0.25), bowl(-4, 46.6, 0.25), bowl(12, 45.2, 0.25), bowl(24, 44, 0.25), bowl(33, 45, 0.25), bowl(41, 45.9, 0.2), bowl(56, 45.9, 0.2), bowl(59, 42, 0.2), bowl(59.2, 36, 0.2),
];
/** Foot of the ladder, on the ring's side. */
export const LADDER: Vec3 = bowl(TOWER.x + 3, TOWER.z, 0.2);

export const course: CourseDef = {
  pieces: [
    {
      id: 'tower', at: bowl(TOWER.x, TOWER.z, 0.16), yaw,
      blocks: [
        { at: [0, 13.86, 0], half: [2.3, 0.12, 2.3], surface: 'wood', look: 'none' },
        // A chest-high parapet on three sides. The one towards the stand is the floor by the time it lands.
        { at: [-2.24, 14.55, 0], half: [0.09, 0.62, 2.3], surface: 'wood', look: 'none' },
        ...[-1, 1].map((s) => ({ at: [0, 14.55, s * 2.24] as Vec3, half: [2.3, 0.62, 0.09] as Vec3, surface: 'wood' as const, look: 'none' as const })),
        ...[-1, 1].flatMap((s) => [-1, 1].map((t) => ({ at: [s * 1.95, 6.9, t * 1.95] as Vec3, half: [0.14, 6.9, 0.14] as Vec3, surface: 'wood' as const, look: 'none' as const }))),
      ],
      keys: [
        // The mast hits the stand, and the ground passes it on. After that it never quite stops.
        { t: 0.14, turn: [0, 0.02, -0.05], ease: 'stop' },
        { t: 0.55, turn: [0, -0.02, 0.045] },
        { t: 1.05, turn: [0, 0.015, -0.03] },
        { t: 1.6, turn: [0, -0.01, 0.03] },
        { t: HIT, turn: [0, 0.01, -0.01] },
        // Its legs go.
        { t: HIT + 0.16, turn: [0, 0.05, -0.14], ease: 'stop' },
        { t: HIT + 0.85, turn: [0, -0.05, 0.1] },
        { t: HIT + 1.35, turn: [0, 0.02, 0.2] },
        { t: HIT + 1.7, turn: [0, 0.02, 0.19] },
        { t: DOWN, turn: [0, 0, 1.25], ease: 'fall' },
        { t: DOWN + 0.22, turn: [0, 0, 1.19], ease: 'stop' },
        { t: DOWN + 0.5, turn: [0, 0, 1.25], ease: 'fall' },
      ],
      loose: [
        { model: 'barrel', at: [1.3, 13.98, 1.4], half: [0.32, 0.45, 0.32], grip: 0.2 },
        { model: 'crate', at: [1.5, 13.98, -1.3], half: [0.4, 0.35, 0.4], grip: 0.26 },
        { model: 'crate', at: [0.4, 13.98, 1.75], half: [0.35, 0.3, 0.3], grip: 0.23 },
      ],
      cues: [{ t: 0, what: 'crack', energy: 0.7 }, { t: 1, what: 'creak', at: [0, 8, 0], energy: 0.7 }, { t: HIT, what: 'hit', energy: 1 }, { t: HIT + 0.9, what: 'crack', at: [0, 5, 0], energy: 0.7 }, { t: HIT + 1.5, what: 'creak', at: [0, 10, 0], energy: 1 }, { t: HIT + 1.9, what: 'crack', at: [0, 2, 0], energy: 1 }, { t: DOWN, what: 'hit', at: [-2, 14, 0], energy: 1 }],
    },
    {
      id: 'mast', at: bowl(MAST.x, MAST.z, MAST.y), yaw: yaw + aim,
      blocks: [
        { at: [0, MAST.long / 2, 0], half: [0.26, MAST.long / 2, 0.26], surface: 'metal', look: 'none' },
        { at: [0.2, MAST.long - 1.6, 0], half: [0.3, 1.7, 4], surface: 'metal', look: 'none' },
      ],
      keys: [
        { t: 1.3, turn: [0, 0, -0.05] },
        { t: 1.8, turn: [0, 0, -0.06], ease: 'linear' },
        // Over the back row, onto the seats, up again, and then the whole length of it goes down the rows like a sledge.
        { t: BEAT.slam - BEAT.mast, turn: down(0.36), move: foot(0.4, 15.3), ease: 'fall' },
        { t: BEAT.slam - BEAT.mast + 0.22, turn: down(0.27), move: foot(1.2, 15.6), ease: 'stop' },
        { t: BEAT.slam - BEAT.mast + 0.5, turn: down(0.38), move: foot(2.6, 15), ease: 'fall' },
        { t: BEAT.slam - BEAT.mast + 1.7, turn: down(0.385), move: foot(12, 11.5), ease: 'fall' },
        { t: BEAT.struck - BEAT.mast, turn: down(0.22), move: foot(24.8, 6.5), ease: 'linear' },
        { t: BEAT.struck - BEAT.mast + 0.7, turn: down(0.21), move: foot(26.4, 5.9), ease: 'stop' },
      ],
      cues: [{ t: 0, what: 'crack', energy: 1 }, { t: 1.2, what: 'creak', at: [0, 12, 0], energy: 1 }, { t: BEAT.slam - BEAT.mast, what: 'hit', at: [0, 14, 0], energy: 1 }],
    },
  ],
  lines: [
    { id: 'ladder', kind: 'climb', out: out(1, 0), speed: 2.5, points: [LADDER, bowl(TOWER.x + 2.5, TOWER.z, 0.2), bowl(TOWER.x + 2.5, TOWER.z, TOWER.top + 0.16), bowl(TOWER.x + 1.3, TOWER.z, TOWER.top + 0.16)], shut: true },
    { id: 'flood', kind: 'sweep', points: FLOOD, speed: 7.6, width: 2.2 },
  ],
};
/** A horizontal direction of the model as [x, z] of the world. */
function out(x: number, z: number): [number, number] {
  const a = bowl(0, 0),
    b = bowl(x, z);
  return [b[0] - a[0], b[2] - a[2]];
}

const onDeck = (p: PlayerState) => {
  const [x, y, z] = local(p.position);
  return p.health > 0 && !p.stunt && y > 13.2 && Math.abs(x - TOWER.x) < 2.6 && Math.abs(z - TOWER.z) < 2.6;
};
/** Sets somebody on the deck, as if a friend had him by the collar. */
function haul(p: PlayerState, i: number) {
  p.position = bowl(TOWER.x + 0.6 - (i % 2) * 1.2, TOWER.z + (i > 1 ? 1.1 : -1.1), TOWER.top + 0.2);
  p.velocity = [0, 0, 0];
  p.health = Math.max(70, p.health);
  p.stance = 'crouch';
  p.vehicle = null;
  p.netTicks = 0;
  delete p.stunt;
  p.motion = newMotion();
}

/** Every step begins with a checkpoint, so that dying here costs seconds. */
export function moment(ctx: MissionContext, midnight: () => void, done: () => void) {
  const c = ctx.counters,
    s = host(ctx).s,
    cue = (signal: string) => ctx.act({ signal });
  if (mark(ctx, 'tm')) {
    ctx.act({ course: 'ladder', open: true });
    cue('moment/tower');
    ctx.act({ gaze: { at: bowl(TOWER.x, TOWER.z, 9), pull: 0.35 } });
    ctx.act({ checkpoint: true });
  }
  const up = s.players.filter(onDeck);
  if (c['tm/up'] === undefined) {
    // It waits for them to come. Whoever is on it first turns round, and there is the whole stand.
    if (up.length && c['tm/first'] === undefined) mark(ctx, 'tm/first');
    const all = up.length === s.players.length,
      late = since(ctx, 'tm/first') > 7 || since(ctx, 'tm') > 21;
    if (!(all && since(ctx, 'tm/first') > 1.2) && !late) return;
    s.players.forEach((p, i) => {
      if (onDeck(p)) return;
      const seat = s.vehicles.find((v) => v.occupants.includes(p.id));
      if (seat) seat.occupants.splice(seat.occupants.indexOf(p.id), 1);
      haul(p, i);
      cue('moment/hauled');
    });
    mark(ctx, 'tm/up');
    ctx.act({ course: 'ladder', open: false });
    ctx.act({ gaze: { at: bowl(-66, 52, 24), pull: 0.8, wider: 6 } });
    midnight();
    ctx.act({ checkpoint: true });
    return;
  }
  const t = since(ctx, 'tm/up');
  const at = (key: string, seconds: number) => t >= seconds && mark(ctx, 'tm/' + key);
  // Nobody falls out of it before it falls.
  if (t < BEAT.struck)
    s.players.forEach((p, i) => {
      if (local(p.position)[1] < 11 || p.health <= 0) haul(p, i);
    });
  if (at('mast', BEAT.mast)) {
    ctx.act({ piece: 'mast', do: 'start' });
    cue('mast/falls');
    ctx.act({ gaze: { at: [0, MAST.long * 0.8, 0], on: 'mast', pull: 0.85, wider: 4 } });
  }
  if (at('slam', BEAT.slam + 0.4)) {
    ctx.act({ piece: 'tower', do: 'start' });
    cue('mast/lands');
    ctx.act({ blast: bowl(-55, 56.3, 8.4), radius: 5, kind: 'boulder', damage: 120 });
  }
  if (at('struck', BEAT.struck + 0.4 + 0.4)) {
    cue('tower/struck');
    ctx.act({ gaze: { at: bowl(-47, 40, 3.5), pull: 0.6, wider: 8, back: 0.6 } });
  }
  if (at('over', BEAT.over + 0.8)) {
    cue('tower/over');
    s.players.forEach((p) => {
      if (p.health > 0) p.health = Math.max(35, p.health);
    });
  }
  if (at('flood', BEAT.flood)) {
    // Nobody is left behind on the grass or under it.
    s.players.forEach((p, i) => {
      if (Math.hypot(p.position[0] - LANDING[0], p.position[2] - LANDING[2]) > 7 || p.health <= 0) {
        haul(p, i);
        p.position = seat(-44.6, 39 + i * 0.7, 0.2);
      }
    });
    cue('crowd/flood');
    ctx.act({ sweep: 'flood' });
    ctx.act({ gaze: { at: bowl(34, 45, 3), pull: 0.5, wider: 8 } });
  }
  const ashore = s.players.every((p) => (local(p.position)[0] > 50 && !p.stunt) || p.health <= 0);
  if (t > BEAT.flood + 4 && (ashore || t > BEAT.ashore + 5) && mark(ctx, 'tm/ashore')) {
    s.players.forEach((p, i) => {
      if (local(p.position)[0] > 50 && p.health > 0) return;
      haul(p, i);
      p.position = bowl(58.6, 37 + i, 0.3);
    });
    // The look back: the whole of it, small, at the end of the tunnel.
    ctx.act({ gaze: { at: bowl(20, 45.6, 4), pull: 0.7, back: 0.4 } });
    cue('moment/lookback');
    ctx.act({ checkpoint: true });
  }
  if (since(ctx, 'tm/ashore') > 6 && mark(ctx, 'tm/done')) {
    ctx.act({ gaze: null });
    done();
  }
}
