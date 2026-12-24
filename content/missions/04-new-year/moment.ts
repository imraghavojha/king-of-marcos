import { toWorld, type CourseDef } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { exit } from '../../../src/sim/vehicles.ts';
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
/**
 * It does not come at them. It comes down across the picture, over the rows from the left to the right, and then it rolls
 * down the seats broadside. Seen from the tower a mast that falls straight towards it would only seem to grow.
 */
const aim = Math.atan2(28, 23);
/** Where its foot is, in the model's metres. */
const foot = (x: number, y: number, z: number): Vec3 => {
  const a = bowl(MAST.x, MAST.z, MAST.y),
    b = bowl(x, z, y);
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
};
/** Lying with its head this much lower than its foot, in radians below level. */
const down = (angle: number): Vec3 => [0, 0, -Math.PI / 2 - angle];
const seat = (x: number, z: number, up = 0): Vec3 => bowl(x, z, 0.56 + ((-40.8 - x) / 0.8) * 0.38 + up);
/** Where the tower's top comes down, and somebody can stand afterwards. */
export const LANDING = seat(-44.6, 40, 0.1);
/** The way the crowd takes: down the rows, over the field, through the tunnel, to the cells. */
export const FLOOD: Vec3[] = [
  LANDING, seat(-41.6, 40, 0.1), bowl(-38.6, 40, 0.25), bowl(-30, 42, 0.25), bowl(-18, 45.4, 0.25), bowl(-4, 46.6, 0.25), bowl(12, 45.2, 0.25), bowl(24, 44, 0.25), bowl(33, 45, 0.25), bowl(41, 45.9, 0.2), bowl(52, 45.9, 0.2), bowl(57.2, 45.9, 0.2),
];
/** Foot of the ladder, on the ring's side. */
export const LADDER: Vec3 = bowl(TOWER.x + 3, TOWER.z, 0.2);

export const course: CourseDef = {
  pieces: [
    {
      id: 'tower', at: bowl(TOWER.x, TOWER.z, 0.16), yaw,
      blocks: [
        { at: [0, 13.86, 0], half: [2.3, 0.12, 2.3], surface: 'wood', look: 'none' },
        // A chest-high parapet, and towards the stand only a rail, so that the rows can be seen through it.
        ...[14.36, 14.8, 15.14].map((y) => ({ at: [-2.24, y, 0] as Vec3, half: [0.07, 0.06, 2.3] as Vec3, surface: 'wood' as const, look: 'none' as const })),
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
        // A basket of coals. Drawn by stage/bowl/tower.ts, which knows it as the fourth.
        { model: 'barrel', at: [-1.55, 13.98, -1.7], half: [0.3, 0.45, 0.3], grip: 0.3 },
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
        // Over the back row, onto the seats, up again, and then the whole length of it rolls down the rows.
        { t: BEAT.slam - BEAT.mast, turn: down(0.24), move: foot(-72, 14.3, 66.8), ease: 'fall' },
        { t: BEAT.slam - BEAT.mast + 0.24, turn: down(0.17), move: foot(-71, 14.9, 66.4), ease: 'stop' },
        { t: BEAT.slam - BEAT.mast + 0.52, turn: down(0.25), move: foot(-69.6, 13.9, 65.8), ease: 'fall' },
        { t: BEAT.slam - BEAT.mast + 1.75, turn: down(0.27), move: foot(-60, 10.1, 61.5), ease: 'fall' },
        { t: BEAT.struck - BEAT.mast, turn: down(0.13), move: foot(-45.4, 3.3, 55.5), ease: 'linear' },
        { t: BEAT.struck - BEAT.mast + 0.6, turn: down(0.11), move: foot(-44.2, 2.8, 54.9), ease: 'stop' },
      ],
      cues: [{ t: 0, what: 'crack', energy: 1 }, { t: 1.2, what: 'creak', at: [0, 12, 0], energy: 1 }, { t: BEAT.slam - BEAT.mast, what: 'hit', at: [0, 14, 0], energy: 1 }],
    },
  ],
  lines: [
    { id: 'ladder', kind: 'climb', out: out(1, 0), speed: 2.5, points: [LADDER, bowl(TOWER.x + 2.5, TOWER.z, 0.2), bowl(TOWER.x + 2.5, TOWER.z, TOWER.top + 0.16), bowl(TOWER.x + 1.3, TOWER.z, TOWER.top + 0.16)], shut: true },
    { id: 'flood', kind: 'sweep', points: FLOOD, speed: 7.6, width: 1.3 },
  ],
};
/** The lamps of the mast while it stands. */
const BANK = bowl(MAST.x + 3, MAST.z - 5, 33);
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

const deck: Spot[] = [0, 1, 2, 3].map((i) => ({ on: 'tower', at: [0.6 - (i % 2) * 1.2, TOWER.top + 0.2, i > 1 ? 1.1 : -1.1] }));
/** A few steps inside the mouth. From further back the stand hides three quarters of the ring. */
const COVE: Vec3[] = [0, 1, 2, 3].map((i) => bowl(45.8 + (i > 1 ? 1.3 : 0), 46 + (i % 2) * 1.2, 0.2));
/** Half the deck, less the width of a man. */
const EDGE = 1.9;
const swept = (p: PlayerState) => p.health > 0 && !p.stunt && local(p.position)[0] > 50;

/**
 * The steps. The engine waits for the crew and for somebody who looks, brings in whoever is missing, and starts a step
 * again for whoever dies in it (src/sim/big.ts). The seconds are BEAT's: everything that moves has been timed by it.
 */
export const big: Big = {
  place: 'towerTop',
  late: deck,
  steps: [
    { id: 'midnight', matters: { at: BANK, half: [5, 4.4, 5], pull: 0.95, wider: -14 }, stand: deck, truce: true, men: 'busy' },
    // To the left of where it comes down: whoever looks straight at a thing covers it with their own back.
    { id: 'mast', after: BEAT.mast, matters: { at: bowl(-67, 64, 21), half: [5, 7.4, 9], pull: 0.95, wider: 2, back: 0.8 }, truce: true, men: 'busy', actions: [{ piece: 'mast', do: 'start' }] },
    {
      id: 'rows', after: BEAT.slam + 0.4 - BEAT.mast, matters: { at: bowl(-55, 58, 11.5), half: [4, 4.4, 9], pull: 0.95, wider: -2, back: 0.8 }, truce: true, men: 'busy',
      actions: [{ piece: 'tower', do: 'start' }, { blast: bowl(-58, 51, 9.6), radius: 5, kind: 'boulder', damage: 120 }],
    },
    { id: 'tips', after: BEAT.struck + 0.4 - BEAT.slam, matters: { at: bowl(-47, 40, 6), half: [3.5, 2.4, 6], pull: 0.6, wider: 8, back: 0.6 }, truce: true, men: 'busy' },
    { id: 'thousands', after: BEAT.flood - BEAT.struck - 0.8, matters: { at: bowl(-2, 46, 2.5), half: [9, 3, 9], pull: 0.6, wider: 8 }, stand: [0, 1, 2, 3].map((i) => seat(-44.6, 38.6 + i * 0.7, 0.2)), lost: 999, truce: true, men: 'busy' },
    // What is ahead: the hole they are all running for, a few metres deep, so that it stays ahead until they are in it.
    { id: 'tunnel', after: 5, matters: { at: bowl(45, 45.7, 2.3), half: [5, 2.5, 2.8], pull: 0.8, wider: 4 }, truce: true, men: 'busy' },
    { id: 'look back', after: 8, when: (ctx) => ctx.players.every(swept), atMost: 14, matters: { at: bowl(12, 46, 3), half: [6, 3, 2.6], pull: 1, wider: -20, back: -0.3 }, stand: COVE, lost: 999, truce: true, lasts: 9 },
  ],
};

/** What the engine does not know about: the way up, the edge, the crowd, and that nobody lies on the ground through this. */
export function moment(ctx: MissionContext, midnight: () => void) {
  const g = host(ctx),
    c = ctx.counters,
    s = g.s,
    cue = (signal: string) => ctx.act({ signal }),
    step = ctx.big;
  if (mark(ctx, 'tm')) {
    ctx.act({ course: 'ladder', open: true });
    cue('moment/tower');
    ctx.act({ gaze: { at: bowl(TOWER.x, TOWER.z, 8), pull: 0.35 } });
    ctx.act({ checkpoint: true });
  }
  if (!step) {
    // Everything else is burning. Who has not found the ladder by now is pulled up it.
    // Once, and only whoever is still down there: up here they may walk about as they like until it begins.
    if (since(ctx, 'tm') < 21 || since(ctx, 'tm/pull') >= 0 && since(ctx, 'tm/pull') < 8) return;
    const below = s.players.filter((p) => local(p.position)[1] < 12.4 && !p.stunt);
    if (!below.length || s.players.some(onDeck)) return;
    c['tm/pull'] = ctx.tick;
    below.forEach((p) => {
      const i = s.players.indexOf(p);
      if (p.vehicle !== null) exit(g, p);
      haul(p, i);
      brought(ctx, p, BANK);
      cue('moment/hauled');
    });
    return;
  }
  /** True once, as a step begins. */
  const begins = (id: string) => step === id && mark(ctx, 'tm/' + id);
  if (begins('midnight')) {
    ctx.act({ course: 'ladder', open: false });
    midnight();
  }
  if (step === 'tips') {
    if (since(ctx, 'tm/tips') > BEAT.over - BEAT.struck && mark(ctx, 'tm/lies')) cue('tower/over');
  }
  // Whoever steps off the edge is caught by the collar and is back on it, wherever the deck is by now.
  if ((step === 'midnight' || step === 'mast' || step === 'rows' || step === 'tips') && c['tm/lies'] === undefined && since(ctx, 'tm/tips') < BEAT.over - BEAT.struck - 1)
    s.players.forEach((p, i) => {
      const run = g.world.course!,
        pose = run.poseAt(run.piece('tower'), s.time),
        x = p.position[0] - pose.p[0],
        y = p.position[1] - pose.p[1],
        z = p.position[2] - pose.p[2];
      if (p.stunt) return;
      // Both hands on the rail: he comes up against it and does not go over. No jump, and nothing to see.
      const up = pose.r[3] * x + pose.r[4] * y + pose.r[5] * z,
        u = pose.r[0] * x + pose.r[1] * y + pose.r[2] * z,
        w = pose.r[6] * x + pose.r[7] * y + pose.r[8] * z,
        U = Math.max(-EDGE, Math.min(EDGE, u)),
        W = Math.max(-EDGE, Math.min(EDGE, w));
      if (up > TOWER.top - 0.7 && (U !== u || W !== w) && Math.hypot(U - u, W - w) < 0.8) {
        p.position = toWorld(pose, [U, up, W]);
        return;
      }
      if (pose.r[3] * x + pose.r[4] * y + pose.r[5] * z > TOWER.top - 1.6) return;
      haul(p, i);
      p.position = toWorld(pose, [0.6 - (i % 2) * 1.2, TOWER.top + 0.2, i > 1 ? 1.1 : -1.1]);
      cue('moment/hauled');
    });
  // It hurts, and it does not kill: nobody may lie on the ground during the one thing everybody has to see.
  if (step === 'over') {
    mark(ctx, 'tm/done');
    return;
  }
  s.players.forEach((p) => {
      if (p.health >= 35 && p.stance !== 'downed' && p.stance !== 'dead') return;
      if (p.stance === 'downed' || p.stance === 'dead') {
        p.stance = 'crouch';
        p.motion = newMotion();
        p.health = 70;
        // He opens his eyes on what everybody else is looking at.
        const look = big.steps.find((q) => q.id === step)?.matters.at;
        if (Array.isArray(look)) brought(ctx, p, look as Vec3);
      }
      p.health = Math.max(35, p.health);
    });
  if (begins('mast')) cue('mast/falls');
  if (begins('rows')) cue('mast/lands');
  if (begins('tips')) cue('tower/struck');
  if (begins('thousands')) {
    // Nobody is left behind on the grass or under it.
    s.players.forEach((p, i) => {
      if (Math.hypot(p.position[0] - LANDING[0], p.position[2] - LANDING[2]) <= 7) return;
      haul(p, i);
      p.position = seat(-44.6, 38.6 + i * 0.7, 0.2);
    });
    cue('crowd/flood');
    ctx.act({ sweep: 'flood' });
  }
  begins('tunnel');
  if (begins('look back')) {
    // They have been run over by everybody who was behind them. When they open their eyes it has gone quiet.
    s.players.forEach((p, i) => {
      haul(p, i);
      p.position = [...COVE[i % 4]];
      brought(ctx, p, bowl(12, 46, 3));
    });
    cue('moment/lookback');
  }
  // It takes them five seconds to get up. Nobody has the breath for more.
  if (step === 'look back' && since(ctx, 'tm/look back') < 5.5)
    s.players.forEach((p, i) => {
      p.position = [COVE[i % 4][0], p.position[1], COVE[i % 4][2]];
      p.velocity = [0, p.velocity[1], 0];
      p.stance = 'crouch';
    });
}
function brought(ctx: MissionContext, p: PlayerState, at: Vec3) {
  const g = host(ctx);
  p.yaw = Math.atan2(p.position[0] - at[0], p.position[2] - at[2]);
  g.s.kit[g.s.players.indexOf(p)].frame.yaw = p.yaw;
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
