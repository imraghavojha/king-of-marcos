import { toWorld, type Block, type CourseDef } from '../../../src/shared/course.ts';
import { blows, feels } from '../../../src/shared/blow.ts';
import { drop as dropSoldier } from '../../../src/sim/kick.ts';
import { anim } from '../../../src/sim/state.ts';
import { contactPlayer } from '../../../src/sim/body.ts';
import { drop } from '../../../src/shared/stunts.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { Big, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { BEFORE, FLOOD, RUN_IN, rush, shoulders } from './runners.ts';
import { CAMP_ID, pieces, things } from './camp.ts';
import { guild } from './siege.ts';
import { bowl, local, yaw } from './places.ts';

// The tower and the mast. docs/SETPIECES.md says what it is for, PLAN.md where it sits in the evening.
//
// Whoever takes the ladder rides the deck. The same mast falls for somebody who stays on the field.
// When the people in the stand run for the tunnel, there is room to break away on either side.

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
// The last post gives way in two stages. The rail remains within reach until the last lashing tears.
export const FALL = { leans: HIT + 1.7, grips: HIT + 2.05, holds: HIT + 2.65, goes: HIT + 3, slips: DOWN - 0.3 };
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
// Once loose, the mast accelerates down the steps, rolls freely, and brakes against the tower.
// The travel in each interval is its duration times its mean speed. That keeps speed continuous
// across the changes of easing, with the foot near (-45.4, 55.5) when the last leg gives way.
const rolls = BEAT.slam - BEAT.mast + 0.52 + HOLD, hits = BEAT.struck - BEAT.mast;
const startsBraking = hits - 0.30, stops = hits + 0.30, accelerates = 1.23;
const cruise = startsBraking - rolls - accelerates;
const travel = accelerates / 2 + cruise + (stops - startsBraking) / 2;
function rolling(seconds: number) {
  const f = seconds / travel;
  return foot(-71.4 + 27.2 * f, 13.8 - 11 * f, 66.5 - 11.6 * f);
}
const seat = (x: number, z: number, up = 0): Vec3 => bowl(x, z, 0.56 + ((-40.8 - x) / 0.8) * 0.38 + up);
/** Where the tower's top comes down, and somebody can stand afterwards. */
export const LANDING = seat(-44.6, 40, 0.1);
export const FLOOD_PACE = 7.6;
/** Foot of the ladder, on the ring's side. */
export const LADDER: Vec3 = bowl(TOWER.x + 3, TOWER.z, 0.2);

// The deck shatters on the rows. Its rails go with the boards, but the frame stays solid.
const frame: Block[] = [
  // The ladder's lower rungs stop the next climber walking under the raised boots.
  { at: [2.51, 1.05, 0], half: [0.035, 1.05, 0.32], surface: 'wood', look: 'none' },
  ...[-1, 1].flatMap((s) => [-1, 1].map((t) => ({ at: [s * 1.95, 6.9, t * 1.95] as Vec3, half: [0.14, 6.9, 0.14] as Vec3, surface: 'wood' as const, look: 'none' as const }))),
];
const platform: Block[] = [
  { at: [0, 13.86, 0], half: [2.3, 0.12, 2.3], surface: 'wood', look: 'none' },
  // Knee-high boards to the north with a rope above: the lens stands behind that corner when somebody looks at the mast.
  // Towards the stand and the mast only two thin rails, so that they can see through them what is coming.
  ...[14.36, 15.14].map((y) => ({ at: [-2.24, y, 0] as Vec3, half: [0.05, 0.04, 2.3] as Vec3, surface: 'wood' as const, look: 'none' as const })),
  { at: [0, 14.26, -2.24], half: [2.3, 0.32, 0.09], surface: 'wood', look: 'none' },
  ...[[15.14, -2.24], [14.36, 2.24], [15.14, 2.24]].map(([y, z]) => ({ at: [0, y, z] as Vec3, half: [2.3, 0.04, 0.05] as Vec3, surface: 'wood' as const, look: 'none' as const })),
];
// The starting order reaches the course twelve ticks later. Round up to the first picture after impact.
const wreckAt = 0.4 + Math.ceil(DOWN * 30) / 30;
export const IMPACT_YAW = 0.155;

export const course: CourseDef = {
  streams: [rush],
  pieces: [
    {
      id: 'tower', at: bowl(TOWER.x, TOWER.z, 0.16), yaw,
      blocks: [...frame, ...platform],
      keys: [
        // The mast hits the stand, and the ground passes it on. After that it never quite stops.
        { t: 0.25, turn: [0, 0.006, -0.016] },
        { t: 0.65, turn: [0, -0.008, 0.021] },
        { t: 1.05, turn: [0, 0.015, -0.03] },
        { t: 1.6, turn: [0, -0.01, 0.03] },
        { t: 2.6, turn: [0, 0.012, -0.02] },
        { t: HIT, turn: [0, 0.01, -0.01] },
        // Its legs go.
        { t: HIT + 0.38, turn: [0, 0.021, -0.057] },
        { t: HIT + 0.94, turn: [0, -0.02, 0.086] },
        { t: HIT + 1.35, turn: [0, 0.02, 0.2] },
        { t: FALL.leans, turn: [0, 0.02, 0.19] },
        // Three legs snap one after another. On the last one it hangs for a moment, and one looks down on the rows it is going to hit.
        { t: FALL.holds, turn: [-0.02, 0.03, 0.404] },
        // The last leg on the far side twists as it tears. The deck has a sideways speed at release.
        { t: FALL.goes, turn: [0.002, 0.027, 0.508], ease: 'fall' },
        // The posts take the load again before they break. Keep the speed continuous as the last one tears.
        { t: 7.41, turn: [0.09, 0.012, 0.92], ease: 'linear' },
        { t: DOWN, turn: [IMPACT_YAW, 0, 1.25], ease: 'linear' },
        { t: DOWN + 0.22, turn: [0.178, 0, 1.19], ease: 'stop' },
        { t: DOWN + 0.5, turn: [0.18, 0, 1.25], ease: 'fall' },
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
        // The foot bounces on the top row. It is still held there while the lamps spring back.
        { t: BEAT.slam - BEAT.mast + 0.24, turn: down(0.17), move: foot(-71.82, 14.48, 66.65), ease: 'stop' },
        { t: BEAT.slam - BEAT.mast + 0.52, turn: down(0.25), move: foot(-71.65, 14.08, 66.59), ease: 'fall' },
        { t: rolls, turn: down(0.253), move: rolling(0), ease: 'linear' },
        { t: rolls + accelerates, turn: down(0.27), move: rolling(accelerates / 2), ease: 'fall' },
        { t: startsBraking, turn: down(0.18), move: rolling(accelerates / 2 + cruise), ease: 'linear' },
        { t: stops, turn: down(0.11), move: rolling(travel), ease: 'stop' },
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
    // The bank climbs almost two metres in one between the fires and the road.
    // A timber loading ramp reaches the same lit kerb, from the car park. At 33 degrees a cart drove its nose into the foot of it, stood there, and then crept up.
    { id: 'bankRamp', at: bowl(206, -86.55, 2.113), yaw, keys: [], blocks: [
      { at: [0, 0, 0], half: [2.15, 0.13, 9.114], pitch: Math.atan2(5.74, 17.3), surface: 'wood', look: 'wood' },
    ] },
    ...guild,
    { id: 'frame', on: 'tower', at: [0, 0, 0], late: true, blocks: frame, keys: [] },
  ],
  // A falling player can catch the top rail at the point he reaches it. No assigned places.
  edges: [{ id: 'rail', on: 'tower', a: [-2.24, 15.14, -2.2], b: [-2.24, 15.14, 2.2], out: [-1, 0], reach: 0.48, shut: true }],
  lines: [
    // watchtower.ts puts the rungs at x=2.52..2.50. Leave room between the climber's chest and the wood.
    // Four rungs a second at full input. The last foot clears the lip before he steps onto the boards.
    { id: 'ladder', kind: 'climb', on: 'tower', out: [1, 0], speed: 4 * 14.4 / 42, shut: true,
      mount: { reach: 0.2, ticks: 4, speed: 2.5 }, ladder: { foot: [2.51, 0, 0], rung: [0.343, 0.343], wide: 0.27, rails: 14.4 },
      points: [[3, 0.04, 0], [2.88, 0.38, 0], [2.86, 13.52, 0], [2.65, 13.99, 0], [2.28, 14.04, 0], [1.65, 13.98, 0]] },
  ],
};
/** Where it goes off at midnight: a ring over the roofs, and two right above the field. */
const SHELLS: [number, number, number][] = [[-66, 30, 38], [-50, 92, 34], [-52, -40, 34], [12, 40, 42], [52, 74, 32], [50, -28, 32], [6, 112, 36], [-70, 60, 44], [4, -66, 36], [66, 24, 34], [-20, 24, 46], [-60, 8, 40]];
/** The lamps of the mast while it stands. */
const BANK = bowl(MAST.x + 3, MAST.z - 5, 33);
// The clock continues for players who decline the climb. Someone on the ladder gets a last full ascent.
function ready(ctx: MissionContext) {
  const alive = ctx.players.filter((p) => p.health > 0);
  return alive.every((p) => {
    const [x, y, z] = local(p.position);
    return !p.stunt && y >= 14 && Math.abs(x - TOWER.x) < 2.3 && Math.abs(z - TOWER.z) < 2.3;
  }) || (since(ctx, 'tm/climb') >= 24 && !alive.some((p) => p.stunt?.kind === 'climb'));
}
// Keep the entrance between the gateposts. The wreck, the other gates and the pens stay solid.
const breach = pieces.flatMap(({ thing, panels }) => {
  const { kind, x, z } = things[thing];
  if (kind === 'rack' && x < -17 && z > 44) return panels;
  if (x > -7 && x < -1 && z > 41 && z < 50 && (kind === 'wagon' || kind === 'hurdle')) return panels;
  return [];
});
const tunnel = bowl(45.8, 45.9, 0.2);
function through(ctx: MissionContext) {
  return ctx.players.every((p) => {
    const [x, y, z] = local(p.position);
    return p.health <= 0 || (x > 43 && y < 5 && Math.abs(z - 45.9) < 3.5);
  });
}
export const big: Big = {
  // The shared director must never collect players at a checkpoint while they are still playing.
  place: 'bowl', pass: true,
  steps: [
    { id: 'climb', matters: { at: LADDER, pull: 0, wider: 0 }, truce: true, men: 'busy' },
    { id: 'midnight', after: 0.5, when: ready, atMost: 36, matters: { at: BANK, half: [60, 34, 60], pull: 0.45, wider: 0 }, truce: true, men: 'busy' },
    { id: 'mast', after: BEAT.mast, faces: true, atMost: BEAT.mast + 5, matters: { on: 'mast', at: [-1, 16, 0], half: [1.4, 9, 2.6], pull: 0.45, wider: 1 }, truce: true, men: 'busy', actions: [{ piece: 'mast', do: 'start' }] },
    { id: 'tips', after: BEAT.under - BEAT.mast, matters: { on: 'tower', at: [-4.5, 13.2, 0], half: [4, 2.6, 2.6], pull: 0.24, wider: 0 }, truce: true, men: 'busy' },
    { id: 'thousands', after: BEAT.over + 0.35 - BEAT.under, matters: { at: RUN_IN, pull: 0.16, wider: 0 }, truce: true, men: 'busy' },
    { id: 'tunnel', after: BEAT.flood - BEAT.over - 0.35, matters: { at: tunnel, pull: 0.26, wider: 0 }, truce: true, men: 'busy', actions: [{ piece: 'stream', do: 'start' }] },
    // Somebody who went round the rush can already be outside. Nobody is moved into the mouth to watch.
    { id: 'look back', after: 8, when: through, atMost: 22, matters: { at: bowl(12, 46, 3), pull: 0.2, wider: 0 }, truce: true, lasts: 4 },
  ],
};

/** The beacon leaves the deck as it falls. Cross the parapet clear of the wreck, then turn east for the open grille. */
export function heed(step: string, ctx: MissionContext): Vec3 {
  if (step === 'climb') return LADDER;
  const first = ctx.players.find((p) => p.health > 0);
  // Midnight shuts the ladder even if someone stayed below. Only send
  // someone standing on the deck to the far side of it.
  if (first && (step === 'midnight' || step === 'mast' || step === 'tips')) {
    const run = host(ctx).world.course!, tower = run.piece('tower');
    if (run.under(first.position, ctx.tick) === tower) {
      if (step === 'tips' && falls(ctx) >= FALL.leans) return RUN_IN;
      return toWorld(run.poseAt(tower, ctx.tick), [-1.2, 13.98, 0.7]);
    }
  }
  // Show the next opening, never the point behind the player once he has passed it.
  const [x] = first ? local(first.position) : [45];
  return x < -41 ? RUN_IN : x < -7 ? bowl(-3, 46.4) : x < 25 ? bowl(29.8, 41.7) : tunnel;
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
// The warning comes from the floor actually under each rider. Movement already
// applies gravity along that normal. These contacts must not add a second pull.
export const TILT = { brace: 8, step: 15, slip: 25 };
export function unsteady(g: ReturnType<typeof host>) {
  const c = g.world.course!, i = c.piece('tower');
  for (const p of g.s.players) {
    if (p.health <= 0 || p.vehicle !== null || p.floored || p.stunt || p.stance !== 'stand' && p.stance !== 'crouch') continue;
    const t = p.clock ?? g.s.time;
    if (c.under(p.position, t) !== i) continue;
    const [x, y, z] = c.normal, before = c.poseAt(i, t - 1).r[4];
    const crosses = (degrees: number) => before > Math.cos(degrees * Math.PI / 180) && y <= Math.cos(degrees * Math.PI / 180);
    const step = crosses(TILT.step), slips = crosses(TILT.slip);
    if (!step && !slips && !crosses(TILT.brace)) continue;
    const speed = 2.6 + 0.3 / Math.hypot(x, z);
    contactPlayer(g, p, { what: step ? 'stagger' : 'shove', cause: 'floor', part: step ? 'legL' : 'torso',
      ticks: step ? 9 : 0, push: [x * speed, 0, z * speed] });
  }
}

// The file at the broken barrier loses its footing. Once the floor has gone,
// keep the fall even when the last player leaves the moving deck (slabs.apart).
// The men stay down while the crowd passes over them.
export function fallenRanks(g: ReturnType<typeof host>) {
  const a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.anim[i] !== anim.knockdown || !a.groups[a.group[i]].startsWith('line/')) continue;
    if (a.thrown[i] === 2) { // Already lying, not in flight (kick.ts).
      a.thrownTicks[i] = Math.max(60, a.thrownTicks[i]);
    } else if (!a.thrown[i] && a.vy[i] < 0 && !a.stun[i]) {
      const vy = a.vy[i];
      if (dropSoldier(g, i)) a.vy[i] = vy;
    }
  }
}

export function moment(ctx: MissionContext, midnight: () => void) {
  const g = host(ctx), step = ctx.big, cue = (signal: string) => ctx.act({ signal });
  if (mark(ctx, 'tm')) {
    ctx.act({ course: 'ladder', open: true });
    cue('moment/tower');
    ctx.act({ gaze: { at: LADDER, pull: 0.15, wider: 0 } });
    ctx.act({ checkpoint: true });
  }
  if (!step || step === 'climb') {
    // The scene can wait outside the bowl indefinitely before the climb begins.
    if (step === 'climb') mark(ctx, 'tm/climb');
    // The approach beacon stays at the foot. Once he takes the ladder the lens must not look back down.
    if (g.s.players.some((p) => p.stunt?.kind === 'climb') && mark(ctx, 'tm/grip'))
      ctx.act({ gaze: { at: bowl(TOWER.x + 2.5, TOWER.z, TOWER.top), pull: 0, wider: 0 } });
    if (since(ctx, 'tm') > 1.5 && mark(ctx, 'tm/warm')) shell(ctx, UNSEEN);
    return;
  }
  if (step === 'over') {
    mark(ctx, 'tm/done');
    return;
  }
  /** True once, as a step begins. */
  const begins = (id: string) => step === id && mark(ctx, 'tm/' + id);
  if (begins('midnight')) {
    ctx.act({ course: 'ladder', open: false });
    midnight();
  }
  if (begins('mast')) {
    cue('mast/falls');
    ctx.act({ throw: 'mast', in: BEAT.slam - BEAT.mast - 1, lasts: BEAT.struck - BEAT.slam + 1.7 });
  }
  begins('tips');
  if (step === 'mast' || step === 'tips' || step === 'thousands') scatter(ctx);
  // Over the whole stadium at once, from every corner of it: nobody has to be told where to look.
  if (step === 'midnight')
    SHELLS.forEach(([x, z, y], k) => {
      if (since(ctx, 'tm/midnight') <= 0.15 + k * 0.24 || !mark(ctx, 'tm/shell' + k)) return;
      shell(ctx, bowl(x, z, y));
    });
  // The stand feels it, and so does the tower.
  if (step === 'mast' && since(ctx, 'tm/mast') >= BEAT.slam - BEAT.mast && mark(ctx, 'tm/rows')) {
    ctx.act({ piece: 'tower', do: 'start' });
    ctx.act({ piece: 'tower', do: 'remove', in: wreckAt });
    ctx.act({ piece: 'frame', do: 'start', in: wreckAt });
    ctx.act({ throw: 'tower', in: FALL.leans + 0.4, lasts: DOWN - FALL.leans + 0.5 });
    ctx.act({ blast: bowl(-58, 51, 9.6), radius: 5, kind: 'boulder', damage: 120 });
    cue('mast/lands');
  }
  if (step === 'tips') {
    const age = falls(ctx);
    if (age > HIT && age < FALL.goes) unsteady(g);
    if (age >= HIT + 0.1 && mark(ctx, 'tm/struck')) cue('tower/struck');
    if (age >= FALL.grips && mark(ctx, 'tm/rail')) ctx.act({ course: 'rail', open: true });
    if (age >= FALL.slips && mark(ctx, 'tm/slips')) {
      ctx.act({ course: 'rail', open: false });
      // Keep the velocity of the hand on the turning rail. Everyone else is already in the hands of the floor or gravity.
      for (const p of g.s.players) if (p.stunt?.kind === 'hang' && g.world.course!.def.edges![p.stunt.on]?.id === 'rail') drop(p);
    }
  }
  if (step === 'thousands' || step === 'tunnel' || step === 'look back') fallenRanks(g);
  if (begins('thousands')) {
    cue('tower/over');
    // The impact brings down the loose barrier between the west stand and the ring.
    ctx.act({ collapse: CAMP_ID, panels: breach });
  }
  if (begins('tunnel')) cue('crowd/flood');
  if (step === 'thousands' || step === 'tunnel' || step === 'look back') {
    const elapsed = step === 'thousands' ? since(ctx, 'tm/thousands') - (BEAT.flood - BEAT.over - 0.35) : since(ctx, 'tm/tunnel');
    if (elapsed >= -BEFORE && mark(ctx, 'tm/rush')) ctx.act({ stream: 'rush', do: 'start', lasts: 32 });
    shoulders(ctx, elapsed, g.s.props);
  }
  if (begins('look back')) cue('moment/lookback');
}

// The ordinary foot soldiers already answer the shared warnings in sim/heed.ts. Riders, bosses and
// people with orders to flee are excluded there. They still feel the same blow, at their own distance.
function scatter(ctx: MissionContext) {
  const g = host(ctx), a = g.s.army, v = a.view;
  for (const b of blows(g.world.course, ctx.tick)) {
    if (b.force < 0.3 || ctx.tick > b.hit) continue;
    for (let i = 0; i < v.count; i++) {
      if (a.hp[i] <= 0 || v.engine[i] || a.thrown[i] || !(v.flags[i] & 8 || a.boss[i] || v.pose[i])) continue;
      if (Math.hypot(v.x[i] - b.at[0], v.z[i] - b.at[2]) > b.reach + b.radius) continue;
      const f = feels(b, [v.x[i], v.y[i], v.z[i]], ctx.tick, -1, g.world);
      if (f.force < 0.07 || f.in > 0.8 + f.force - (v.id[i] % 7) * 0.044) continue;
      a.startle[i] = Math.max(2, a.startle[i]);
      a.panic[i] = Math.max(a.panic[i], Math.ceil(30 * (f.in + 0.55 + f.force)));
      if (ctx.tick === b.hit) a.flinch[i] = Math.max(a.flinch[i], Math.ceil(5 + 10 * f.force));
    }
  }
}
