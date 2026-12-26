import { toWorld, type CourseDef, type Gaze } from '../../../src/shared/course.ts';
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
export const BEAT = { mast: 3.2, slam: 8.3, /** From here on it is below the deck they stand on. */ under: 10.7, struck: 12, over: 16.55, flood: 24.45 };
/** Seconds for which the mast lies on the last rows, all its lamps on the stand, before it rolls: the best picture of the evening, and nothing else happens in it. */
export const HOLD = 1;

/** The tower's own clock starts when the mast slams. */
const HIT = BEAT.struck - BEAT.slam,
  DOWN = BEAT.over - BEAT.slam;
/**
 * Seconds of the tower's clock. `leans`: it goes over for good and the lens leaves their shoulders. `grips`: the deck is too steep to stand on, they
 * go over the rail and hang from it. `slips`: their hands go, a moment before it strikes: they are thrown ahead of it and not buried under it.
 */
export const FALL = { leans: HIT + 1.7, grips: HIT + 2.35, holds: HIT + 2.65, goes: HIT + 3.35, slips: DOWN - 0.3 };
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
/** Where they lie when it is over: beside the wreck, and far enough from it that the lens behind them has two metres of air to its boards. */
const GRASS = (i: number): Vec3 => bowl(-40.1 + (i % 2) * 0.9, 45.8 + i * 0.45, 0.25);
/** The way the crowd takes: over the mast that lies there, over the field, through the tunnel, to the cells. */
export const FLOOD: Vec3[] = [
  GRASS(0), bowl(-38.9, 46.1, 0.6), bowl(-37.2, 46.4, 1.75), bowl(-35.3, 46.6, 0.6), bowl(-33.6, 46.7, 0.25), bowl(-18, 46.4, 0.25), bowl(-4, 46.4, 0.25), bowl(12, 45.2, 0.25), bowl(24, 44, 0.25), bowl(33, 45, 0.25), bowl(41, 45.9, 0.2), bowl(52, 45.9, 0.2), bowl(57.2, 45.9, 0.2),
];
export const FLOOD_PACE = 7.6;
/** The players' own way: on the hands of the crowd, over their heads, and down again where they look back from. */
const HANDS = 1.12;
const ALOFT: Vec3[] = [GRASS(0), bowl(-39.3, 46.05, 0.9), ...FLOOD.slice(1, 11).map(([x, y, z]): Vec3 => [x, y + HANDS, z]), bowl(44.3, 45.95, 0.2 + HANDS), bowl(46.3, 45.95, 0.2)];
/**
 * Beside the way it falls, over the grass: from here the tower, who hangs from it and the rows it hits are in one picture. On this side of the deck there
 * are only two thin rails, and whoever is thrown off it rolls down the seats between the lens and the wreck. On the other side boards and skins hide him.
 */
export const BESIDE: Vec3 = bowl(-34.6, 51.2, 3.2);
/** Where it looks: over the rows, where the top of it comes down. */
const LOOKS: Vec3 = bowl(-42.6, 40, 6.4);
/** Seconds after the blow for which the lens stays there. By then they lie on the grass and the dust has reached it. */
const WATCHES = 1.9;
/** Foot of the ladder, on the ring's side. */
export const LADDER: Vec3 = bowl(TOWER.x + 3, TOWER.z, 0.2);

export const course: CourseDef = {
  pieces: [
    {
      id: 'tower', at: bowl(TOWER.x, TOWER.z, 0.16), yaw,
      blocks: [
        { at: [0, 13.86, 0], half: [2.3, 0.12, 2.3], surface: 'wood', look: 'none' },
        // Knee-high boards to the north with a rope above: the lens stands behind that corner when somebody looks at the mast.
        // Towards the stand and the mast only two thin rails, so that they can see through them what is coming.
        ...[14.36, 15.14].map((y) => ({ at: [-2.24, y, 0] as Vec3, half: [0.05, 0.04, 2.3] as Vec3, surface: 'wood' as const, look: 'none' as const })),
        { at: [0, 14.26, -2.24], half: [2.3, 0.32, 0.09], surface: 'wood', look: 'none' },
        ...[[15.14, -2.24], [14.36, 2.24], [15.14, 2.24]].map(([y, z]) => ({ at: [0, y, z] as Vec3, half: [2.3, 0.04, 0.05] as Vec3, surface: 'wood' as const, look: 'none' as const })),
        ...[-1, 1].flatMap((s) => [-1, 1].map((t) => ({ at: [s * 1.95, 6.9, t * 1.95] as Vec3, half: [0.14, 6.9, 0.14] as Vec3, surface: 'wood' as const, look: 'none' as const }))),
      ],
      keys: [
        // The mast hits the stand, and the ground passes it on. After that it never quite stops.
        { t: 0.14, turn: [0, 0.02, -0.05], ease: 'stop' },
        { t: 0.55, turn: [0, -0.02, 0.045] },
        { t: 1.05, turn: [0, 0.015, -0.03] },
        { t: 1.6, turn: [0, -0.01, 0.03] },
        { t: 2.6, turn: [0, 0.012, -0.02] },
        { t: HIT, turn: [0, 0.01, -0.01] },
        // Its legs go.
        { t: HIT + 0.3, turn: [0, 0.05, -0.14], ease: 'stop' },
        { t: HIT + 0.85, turn: [0, -0.05, 0.1] },
        { t: HIT + 1.35, turn: [0, 0.02, 0.2] },
        { t: FALL.leans, turn: [0, 0.02, 0.19] },
        // Three legs snap one after another. On the last one it hangs for a moment, and one looks down on the rows it is going to hit.
        { t: FALL.holds, turn: [0, 0.03, 0.56], ease: 'fall' },
        { t: FALL.holds + 0.16, turn: [0, 0.02, 0.51], ease: 'stop' },
        { t: FALL.goes, turn: [0, 0.05, 0.6], ease: 'linear' },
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
      cues: [{ t: 0, what: 'crack', energy: 0.7 }, { t: 1, what: 'creak', at: [0, 8, 0], energy: 0.7 }, { t: HIT, what: 'hit', energy: 1 }, { t: HIT + 0.9, what: 'crack', at: [0, 5, 0], energy: 0.7 }, { t: HIT + 1.5, what: 'creak', at: [0, 10, 0], energy: 1 }, { t: FALL.leans + 0.2, what: 'crack', at: [0, 2, 0], energy: 1 }, { t: FALL.holds, what: 'crack', at: [-1.9, 4.7, 1.9], energy: 1 }, { t: FALL.holds + 0.35, what: 'creak', at: [0, 5, 0], energy: 1 }, { t: FALL.goes, what: 'crack', at: [-1.9, 4.7, -1.9], energy: 1 },
        // One has to see it strike. The dust of the breaking wood is drawn by stage/bowl/wreck.ts, low, and after the blow.
        { t: DOWN, what: 'hit', at: [-2, 14, 0], energy: 1, dust: 0.25 }],
    },
    {
      id: 'mast', at: bowl(MAST.x, MAST.z, MAST.y), yaw: yaw + aim,
      blocks: [
        { at: [0, MAST.long / 2, 0], half: [0.26, MAST.long / 2, 0.26], surface: 'metal', look: 'none' },
        { at: [0.2, MAST.long - 1.6, 0], half: [0.3, 1.7, 4], surface: 'metal', look: 'none' },
      ],
      keys: [
        // Long enough for somebody who is looking the other way to hear it, and turn round.
        { t: 1.1, turn: [0, 0, -0.035] },
        { t: 2.4, turn: [0, 0, -0.05], ease: 'linear' },
        { t: 3.1, turn: [0, 0, -0.07], ease: 'linear' },
        // Over the back row, onto the seats, up again, and then the whole length of it rolls down the rows.
        { t: BEAT.slam - BEAT.mast, turn: down(0.24), move: foot(-72, 14.3, 66.8), ease: 'fall' },
        { t: BEAT.slam - BEAT.mast + 0.24, turn: down(0.17), move: foot(-71, 14.9, 66.4), ease: 'stop' },
        { t: BEAT.slam - BEAT.mast + 0.52, turn: down(0.25), move: foot(-69.6, 13.9, 65.8), ease: 'fall' },
        { t: BEAT.slam - BEAT.mast + 0.52 + HOLD, turn: down(0.253), move: foot(-69.4, 13.8, 65.7), ease: 'linear' },
        { t: BEAT.slam - BEAT.mast + 1.75 + HOLD, turn: down(0.27), move: foot(-60, 10.1, 61.5), ease: 'fall' },
        { t: BEAT.struck - BEAT.mast, turn: down(0.13), move: foot(-45.4, 3.3, 55.5), ease: 'linear' },
        { t: BEAT.struck - BEAT.mast + 0.6, turn: down(0.11), move: foot(-44.2, 2.8, 54.9), ease: 'stop' },
      ],
      cues: [{ t: 0, what: 'crack', energy: 1 }, { t: 1.2, what: 'creak', at: [0, 12, 0], energy: 1 }, { t: 2.9, what: 'crack', at: [0, 2, 0], energy: 1 }, { t: BEAT.slam - BEAT.mast, what: 'hit', at: [0, 14, 0], energy: 1 }],
    },
    {
      // The middle of the crowd, as it runs. Nothing one could touch: one who carries the colours, eight metres ahead of the players.
      id: 'stream', at: FLOOD[0], yaw, late: true,
      blocks: [{ at: [8, 3.4, 0], half: [0.02, 0.02, 0.02], look: 'none' }],
      keys: FLOOD.slice(1).map((p, i) => {
        let far = 0;
        for (let k = 0; k <= i; k++) far += Math.hypot(...FLOOD[k + 1].map((v, n) => v - FLOOD[k][n]));
        return { t: 0.3 + far / FLOOD_PACE, move: [p[0] - FLOOD[0][0], 0, p[2] - FLOOD[0][2]] as Vec3, ease: 'linear' as const };
      }),
    },
  ],
  // The rail towards the stand. They go over it as the deck tips, and hang from it over the rows until it is about to strike.
  edges: [{ id: 'rail', on: 'tower', a: [-2.24, 15.14, -2.2], b: [-2.24, 15.14, 2.2], out: [-1, 0], eases: 16, shut: true }],
  lines: [
    // Whoever stands at the foot of the ladder and does not climb it is pulled up it.
    { id: 'hoist', kind: 'sweep', as: 'rungs', out: out(1, 0), speed: 5.2, width: 0.05, points: [bowl(TOWER.x + 2.86, TOWER.z, 0.3), bowl(TOWER.x + 2.86, TOWER.z, TOWER.top + 0.3), bowl(TOWER.x + 1.3, TOWER.z, TOWER.top + 0.2)] },
    { id: 'ladder', kind: 'climb', out: out(1, 0), speed: 2.5, points: [LADDER, bowl(TOWER.x + 2.5, TOWER.z, 0.2), bowl(TOWER.x + 2.5, TOWER.z, TOWER.top + 0.16), bowl(TOWER.x + 1.3, TOWER.z, TOWER.top + 0.16)], shut: true },
    // Off the rail, ahead of the tower, onto the rows above the ones it hits; then over the seats, past the wreck and onto the grass beside
    // it, where the lens has room and nothing but air behind it.
    { id: 'tumble', kind: 'sweep', points: [bowl(-43.4, 40.6, 6.2), bowl(-45.8, 42.2, 5.5), seat(-48, 44, 0.15), seat(-45.4, 45, 0.1), seat(-42, 45.6, 0.1), /* over the parapet, not through it */ bowl(-40.9, 45.8, 1.5), bowl(-40.3, 45.95, 1.2), GRASS(1)], speed: 7.4, width: 1.1 },
    { id: 'flood', kind: 'sweep', as: 'aloft', points: ALOFT, speed: FLOOD_PACE, width: 0.25 },
  ],
};
/** Where it goes off at midnight: a ring over the roofs, and two right above the field. */
const SHELLS: [number, number, number][] = [[-66, 30, 38], [-50, 92, 34], [-52, -40, 34], [12, 40, 42], [52, 74, 32], [50, -28, 32], [6, 112, 36], [-70, 60, 44], [4, -66, 36], [66, 24, 34], [-20, 24, 46], [-60, 8, 40]];
/** The lamps of the mast while it stands. */
const BANK = bowl(MAST.x + 3, MAST.z - 5, 33);
/** A horizontal direction of the model as [x, z] of the world. */
function out(x: number, z: number): [number, number] {
  const a = bowl(0, 0),
    b = bowl(x, z);
  return [b[0] - a[0], b[2] - a[2]];
}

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
/** Metres along the rail at which each of them hangs, the first one nearest to the lens. */
const AT = (i: number) => 3.7 - (i % 4) * 0.85;
const swept = (p: PlayerState) => p.health > 0 && p.stunt?.kind !== 'swept' && local(p.position)[0] > 43;
/** The lens beside the way it falls, in the middle of a step: `half` and the step's name stay what the lab asks for. */
const beside = (step: string, half: Vec3): Gaze => ({ step, at: LOOKS, half, pull: 1, wider: 2, back: 0, stands: BESIDE });

/** Half of what they look at up there: the rail and the air ahead of it. It begins past the middle of the deck, or its side would be a wall before the lens. */
const TOP: Vec3 = [4, 2.6, 2.6];
/** The rows above and beside the wreck, down which everybody comes. */
const ROWS = { at: bowl(-52, 49, 7.4), half: [6, 2.8, 5.5] as Vec3, pull: 0.85, wider: 4, back: -0.8 };
/**
 * The steps. The engine waits for the crew and for somebody who looks, brings in whoever is missing, and starts a step
 * again for whoever dies in it (src/sim/big.ts). The seconds are BEAT's: everything that moves has been timed by it.
 */
export const big: Big = {
  place: 'towerTop',
  late: deck,
  steps: [
    // It goes off all round the stadium, over the heads of whoever looks wherever he likes. The view is led to the mast meanwhile.
    { id: 'midnight', matters: { at: BANK, half: [60, 34, 60], pull: 0.95, wider: 0 }, stand: deck, truce: true, men: 'busy' },
    // From here on what matters is the thing itself, not a place in the stand. It leans when somebody looks, and it comes to them.
    { id: 'mast', after: BEAT.mast, faces: true, atMost: BEAT.mast + 5, matters: { on: 'mast', at: [-1, 16, 0], half: [1.4, 9, 2.6], pull: 0.95, wider: 2, back: 0.3 }, truce: true, men: 'busy', actions: [{ piece: 'mast', do: 'start' }] },
    // It goes under the deck, where nobody up here can see it. They are standing on what it hits: the lens stays right behind them
    // and looks where they are going to fall.
    { id: 'tips', after: BEAT.under - BEAT.mast, matters: { on: 'tower', at: [-4.5, 13.2, 0], half: TOP, pull: 0.7, wider: 3, back: -0.75 }, truce: true, men: 'busy' },
    // On the grass, still facing the stand they fell towards. Everybody who sat in it is coming down it: the rows above and beside the
    // wreck, because the wreck and the mast lie in front of the lowest ones.
    { id: 'thousands', after: BEAT.over + 0.35 - BEAT.under, matters: ROWS, stand: [0, 1, 2, 3].map(GRASS), lost: 999, truce: true, men: 'busy' },
    // In the middle of them, all the way: under the feet of the ones behind, behind the one who carries the colours.
    { id: 'tunnel', after: BEAT.flood - BEAT.over - 0.35, matters: { on: 'stream', at: [7, 1.9, 0], half: [11, 3.2, 4], pull: 0.85, wider: 6, back: 0.2, low: -0.35 }, truce: true, men: 'busy', actions: [{ piece: 'stream', do: 'start' }] },
    { id: 'look back', after: 8, when: (ctx) => ctx.players.every(swept), atMost: 14, matters: { at: bowl(12, 46, 3), half: [6, 3, 2.6], pull: 1, wider: -20, back: -0.3 }, stand: COVE, lost: 999, truce: true, lasts: 8.4 },
  ],
};

/**
 * The goal while it happens: two steps ahead of them, towards the thing itself. Without one they wander about the deck and turn
 * their backs on it, and with one far away they take the view back to go there, although nobody can go anywhere.
 */
export function heed(step: string, ctx: MissionContext): Vec3 {
  // The deck has gone from under it: from here on it lies past the tower, as the lens beside it looks. Behind them it would turn everybody's view away.
  if (step === 'tips' && falls(ctx) >= FALL.leans) return bowl(-56, 18, 9);
  if (step === 'midnight' || step === 'mast' || step === 'tips') {
    // On the deck, wherever that is by now: a goal that stays in the air while the boards slide away under them makes them run and hop after it.
    const run = host(ctx).world.course!;
    return toWorld(run.poseAt(run.piece('tower'), host(ctx).s.time), [-1.2, TOWER.top, 0.7]);
  }
  // Up the rows they come down: whoever turns to it has them before him.
  if (step === 'thousands') return bowl(-42.8, 46.4, 1.55);
  return step === 'tunnel' ? FLOOD[FLOOD.length - 1] : bowl(43.8, 46.4, 0.2);
}

/** A blast of this kind sets what it hits on fire. Up there it hits nothing, and seven seconds of burning petrol would hang in the sky. */
function shell(ctx: MissionContext, at: Vec3) {
  const { fires } = host(ctx).s;
  ctx.act({ blast: at, radius: 7, kind: 'firework', damage: 0 });
  for (let i = fires.length - 1; i >= 0; i--) if (fires[i].position.every((v, n) => Math.abs(v - at[n]) < 1)) fires.splice(i, 1);
}
/** Outside, and a kilometre and a half under the ground: nobody sees it, and all it does is make every machine do once what a shell needs. */
const UNSEEN = bowl(0, -160, -1500);

/** Seconds of the tower's own clock, -1 before the mast hits the stand. */
function falls(ctx: MissionContext) {
  const run = host(ctx).world.course!, i = run.piece('tower');
  return run.state.starts[i] > 0 && ctx.tick >= run.state.starts[i] ? (ctx.tick - run.state.starts[i]) / 30 : -1;
}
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
    // While they climb. The first shell of the evening used to hold up the picture for a fifth of a second.
    if (since(ctx, 'tm') > 1.5 && mark(ctx, 'tm/warm')) shell(ctx, UNSEEN);
    // Everything else is burning. Who has not found the ladder by now is pulled up it.
    // Once, and only whoever is still down there: up here they may walk about as they like until it begins.
    if (since(ctx, 'tm') < 16 || since(ctx, 'tm/pull') >= 0 && since(ctx, 'tm/pull') < 8) return;
    // Somebody who hangs on the ladder and goes neither up nor down is not climbing it.
    const below = s.players.filter((p) => local(p.position)[1] < 12.4 && (!p.stunt || since(ctx, 'tm') > 24));
    if (!below.length) return;
    c['tm/pull'] = ctx.tick;
    // Whoever stands at its foot goes up the ladder before everybody's eyes. Who is somewhere else is fetched, but only as far as its foot: nobody
    // appears on the deck beside a friend.
    const foot = below.filter((p) => p.vehicle === null && p.health > 0 && Math.hypot(p.position[0] - LADDER[0], p.position[2] - LADDER[2]) < 5 && local(p.position)[1] < 3);
    below.forEach((p) => {
      if (foot.includes(p)) return;
      const i = s.players.indexOf(p);
      if (p.vehicle !== null) exit(g, p);
      haul(p, i);
      // placed: who has not come within sixteen seconds is fetched to the foot of the ladder; brought() takes his own lens along.
      p.position = bowl(TOWER.x + 3.3 + (i % 2) * 0.8, TOWER.z - 0.9 + i * 0.6, 0.2);
      brought(ctx, p, bowl(TOWER.x, TOWER.z, 9));
    });
    ctx.act({ sweep: 'hoist', near: LADDER, radius: 6 });
    cue('moment/hauled');
    return;
  }
  /** True once, as a step begins. */
  const begins = (id: string) => step === id && mark(ctx, 'tm/' + id);
  if (begins('midnight')) {
    ctx.act({ course: 'ladder', open: false });
    midnight();
  }
  // Whoever still fights down there sees it coming and runs, away from where it will lie. Nobody with a blade stands over them
  // when they look up at the rows: they would look at him.
  if (step === 'midnight' || step === 'mast' || step === 'tips' || step === 'thousands') clear(ctx, step === 'thousands' || step === 'tips');
  // Over the whole stadium at once, from every corner of it: nobody has to be told where to look.
  if (step === 'midnight')
    SHELLS.forEach(([x, z, y], k) => {
      if (since(ctx, 'tm/midnight') <= 0.15 + k * 0.24 || !mark(ctx, 'tm/shell' + k)) return;
      shell(ctx, bowl(x, z, y));
    });
  // The stand feels it, and so does the tower.
  if (step === 'mast' && since(ctx, 'tm/mast') >= BEAT.slam - BEAT.mast && mark(ctx, 'tm/rows')) {
    ctx.act({ piece: 'tower', do: 'start' });
    ctx.act({ blast: bowl(-58, 51, 9.6), radius: 5, kind: 'boulder', damage: 120 });
    cue('mast/lands');
  }
  // Whoever steps off the edge is caught by the collar and is back on it, wherever the deck is by now.
  if ((step === 'midnight' || step === 'mast' || step === 'tips') && falls(ctx) < FALL.grips)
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
      // The boards along the edge are nothing to climb on now: he comes up against them and stays on his feet.
      if (p.stance === 'mantle' && up > TOWER.top - 0.4) {
        // placed: on the tower that carries him, back from its rail onto the boards.
        p.position = toWorld(pose, [Math.max(-1.6, Math.min(1.6, u)), TOWER.top, Math.max(-1.6, Math.min(1.6, w))]);
        p.stance = 'stand';
        p.motion = newMotion();
        return;
      }
      // Also who has got up on the rail, or half over it: a step back, never far enough to be a jump.
      if (up > TOWER.top - 1.2 && (U !== u || W !== w) && Math.hypot(U - u, W - w) < 1.6) {
        p.position = toWorld(pose, [U, Math.max(up, TOWER.top), W]);
        return;
      }
      if (pose.r[3] * x + pose.r[4] * y + pose.r[5] * z > TOWER.top - 1.6) return;
      haul(p, i);
      p.position = toWorld(pose, [0.6 - (i % 2) * 1.2, TOWER.top + 0.2, i > 1 ? 1.1 : -1.1]);
      cue('moment/hauled');
    });
  if (step === 'tips') {
    const age = falls(ctx);
    if (age >= FALL.leans && mark(ctx, 'tm/beside')) ctx.act({ gaze: beside('tips', TOP) });
    // It gets steep: everybody slides down the boards to his own place at the rail, so that nobody jumps there when he takes it.
    if (age >= FALL.leans + 0.15 && age < FALL.grips) {
      const run = g.world.course!, pose = run.poseAt(run.piece('tower'), s.time), r = pose.r;
      s.players.forEach((p, i) => {
        if (p.stunt) return;
        const x = p.position[0] - pose.p[0], y = p.position[1] - pose.p[1], z = p.position[2] - pose.p[2],
          u = r[0] * x + r[1] * y + r[2] * z, up = r[3] * x + r[4] * y + r[5] * z, w = r[6] * x + r[7] * y + r[8] * z, W = AT(i) - 2.2, far = Math.hypot(-EDGE - u, W - w), step = Math.min(1, 0.22 / (far || 1));
        if (up < TOWER.top - 1.2 || up > TOWER.top + 1.6) return;
        // placed: on the tower that carries him, 22 centimetres a step along its deck.
        p.position = toWorld(pose, [u + (-EDGE - u) * step, up, w + (W - w) * step]);
        p.stance = 'crouch';
      });
    }
    // Too steep to stand on. They slide to the rail, go over it, and have it in both hands.
    if (age >= FALL.grips && age < FALL.slips) {
      if (mark(ctx, 'tm/rail')) ctx.act({ course: 'rail', open: true });
      const run = g.world.course!, on = run.def.edges!.findIndex((e) => e.id === 'rail');
      s.players.forEach((p, i) => {
        if (p.stunt?.kind === 'hang' && p.stunt.on === on) return;
        const { ox, oz } = run.edge(on);
        p.stunt = { kind: 'hang', on, u: AT(i), t: 0, n: 0, face: Math.atan2(ox, oz) };
        p.stance = 'mantle';
      });
    }
    // Told 0.4 s ahead, like everything that moves: so every machine lets go in the same tick.
    if (age >= FALL.slips - 0.4 && mark(ctx, 'tm/slips')) ctx.act({ sweep: 'tumble' });
  }
  // The landing knocks the breath out of them and takes nothing else: whoever is hurt turns round to see who did it. And until the
  // crowd is there nobody gets further than his knees. All of them lie where they fell, and look up at the rows.
  if (step === 'tips' || step === 'thousands')
    s.players.forEach((p, i) => {
      const had = (c['tm/hp' + i] = Math.max(c['tm/hp' + i] ?? 0, p.health));
      if (p.health > 0) p.health = had;
      if (step === 'tips' || p.stunt || since(ctx, 'tm/thousands') < 0.6) return;
      const to = GRASS(i), x = to[0] - p.position[0], z = to[2] - p.position[2], d = Math.hypot(x, z), pull = Math.max(0, Math.min(0.14, d - 0.7)) / (d || 1);
      p.position = [p.position[0] + x * pull, p.position[1], p.position[2] + z * pull];
      p.velocity = [0, p.velocity[1], 0];
      p.stance = 'crouch';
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
        const what = big.steps.find((q) => q.id === step)?.matters, look = what && (what.at as Vec3), run = g.world.course!;
        if (look) brought(ctx, p, what.on ? toWorld(run.poseAt(run.piece(what.on), s.time), look) : look);
      }
      p.health = Math.max(35, p.health);
    });
  if (begins('mast')) cue('mast/falls');
  if ((step === 'midnight' || step === 'mast' || step === 'tips') && ctx.tick % 5 === 0) emptied(ctx);
  if (step === 'tips' && since(ctx, 'tm/mast') >= BEAT.struck + 0.1 - BEAT.mast && mark(ctx, 'tm/struck')) cue('tower/struck');
  if (begins('thousands')) {
    // Nobody is left behind on the grass or under it.
    s.players.forEach((p, i) => {
      if (p.stunt?.kind === 'swept' || Math.hypot(p.position[0] - GRASS(0)[0], p.position[2] - GRASS(0)[2]) <= 9) return;
      haul(p, i);
      p.position = GRASS(i);
    });
    cue('tower/over');
    // The lens stays where it is until they lie on the grass and the dust is over everything. Then it is behind them again.
    ctx.act({ gaze: beside('thousands', ROWS.half) });
  }
  if (step === 'thousands' && since(ctx, 'tm/thousands') >= WATCHES - 0.35 && mark(ctx, 'tm/back')) ctx.act({ gaze: { step: 'thousands', ...ROWS } });
  if (begins('tunnel')) {
    cue('crowd/flood');
    ctx.act({ sweep: 'flood' });
  }
  if (begins('look back')) {
    // The hands have let them down just inside the mouth, and the last ones jump over them. Only who is not here is fetched.
    s.players.forEach((p, i) => {
      if (p.stunt?.kind !== 'swept' && Math.hypot(p.position[0] - COVE[i % 4][0], p.position[2] - COVE[i % 4][2]) < 3.5) return;
      haul(p, i);
      p.position = [...COVE[i % 4]];
      brought(ctx, p, bowl(12, 46, 3));
    });
    cue('moment/lookback');
  }
  // It takes them six seconds to get up. Nobody has the breath for more, and in the mouth of the tunnel every step puts a wall before the lens.
  if (step === 'look back' && since(ctx, 'tm/look back') < 6.6)
    s.players.forEach((p, i) => {
      // A hand's breadth at a time to where one sees most.
      const x = COVE[i % 4][0] - p.position[0], z = COVE[i % 4][2] - p.position[2], d = Math.hypot(x, z), k = Math.min(1, 0.05 / (d || 1));
      p.position = [p.position[0] + x * k, p.position[1], p.position[2] + z * k];
      p.velocity = [0, p.velocity[1], 0];
      p.stance = 'crouch';
    });
}
/** Can one of them see this place now? As wide as the widest lens and a little more. Nobody goes or is put elsewhere before their eyes (docs/CONTACT.md, 3). */
function seen(ctx: MissionContext, x: number, y: number, z: number): boolean {
  const apart = falls(ctx) >= FALL.leans && !(since(ctx, 'tm/thousands') > WATCHES + 0.8);
  return host(ctx).s.players.some((p) => {
    const eye = apart ? BESIDE : p.position, dx = x - eye[0], dy = y + 0.5 - eye[1] - (apart ? 0 : 1.7), dz = z - eye[2], flat = Math.hypot(dx, dz), turn = Math.atan2(-dx, -dz) - p.yaw;
    return flat < 60 && (flat < 3 || (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 1 && Math.abs(Math.atan2(dy, flat) - p.pitch) < 0.7));
  });
}
/** Metres round the wreck that are empty when it lies there. */
const ROOM = 24;
function clear(ctx: MissionContext, now: boolean) {
  const g = host(ctx), a = g.s.army, v = a.view, gone: number[] = [];
  for (let i = 0; i < v.count; i++) {
    // A marshal on his post keeps it until the tower falls on it.
    if (!(a.hp[i] > 0) || (v.pose[i] && !now) || v.engine[i] || a.boss[i]) continue;
    if (Math.hypot(v.x[i] - GRASS(1)[0], v.z[i] - GRASS(1)[2]) > ROOM) continue;
    a.panic[i] = Math.max(a.panic[i], 60);
    // They have had twelve seconds. Whoever is hemmed in by then is gone as soon as nobody looks at him.
    if (now && !seen(ctx, v.x[i], v.y[i], v.z[i])) gone.push(v.id[i]);
  }
  gone.forEach((id) => g.runtime.retire(id));
}
/**
 * The dead of the evening lie where the players are about to lie, and in the tunnel they are carried through: a hand's breadth from the
 * lens. While everybody is up there and looks at the sky or the mast, those few are taken over to the others in the ring, one by one, as soon as nobody sees them.
 */
function emptied(ctx: MissionContext) {
  const c = ctx.counters, a = host(ctx).s.army, v = a.view, near = (x: number, z: number) => {
    if (Math.hypot(x - GRASS(1)[0], z - GRASS(1)[2]) < 7) return true;
    return FLOOD.some((q, k) => {
      const p = FLOOD[k - 1];
      if (!p || local(q)[0] < 36) return false;
      const dx = q[0] - p[0], dz = q[2] - p[2], u = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(p[0] + dx * u - x, p[2] + dz * u - z) < 3;
    });
  };
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] > 0 || v.engine[i] || !near(v.x[i], v.z[i]) || seen(ctx, v.x[i], v.y[i], v.z[i])) continue;
    const n = c['tm/heap'] ?? 0, turn = n * 2.4, far = 2 + 1.1 * Math.sqrt(n), [x, y, z] = bowl(14 + Math.cos(turn) * far, 24 + Math.sin(turn) * far, 0.17);
    if (seen(ctx, x, y, z)) continue;
    c['tm/heap'] = n + 1;
    v.x[i] = x; v.y[i] = y; v.z[i] = z;
  }
}
function brought(ctx: MissionContext, p: PlayerState, at: Vec3) {
  const g = host(ctx);
  p.yaw = Math.atan2(p.position[0] - at[0], p.position[2] - at[2]);
  g.s.kit[g.s.players.indexOf(p)].frame.yaw = p.yaw;
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
