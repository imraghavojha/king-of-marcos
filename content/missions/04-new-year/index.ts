import { ANIMS } from '../../../src/shared/constants.ts';
import type { Act, Action, Mission, MissionContext, Prop } from '../../../src/sim/mission.ts';
import { ashore, away, below, burning, climbing, evening, field, leaving, OTHERS, PRISONERS, waiting } from './evening.ts';
import { mark } from '../06-home-court/host.ts';
import { seated } from './crowd.ts';
import { camp, GATES, ladders, RING, ringed } from './camp.ts';
import { first, whereabouts } from './champion.ts';
import { PLACE } from './siege.ts';
import { SHOULDERS } from './runners.ts';
import { course, heed, LADDER, big } from './moment.ts';
import { areas, bowl, doors, east, local, outside, sinks, south, start, tunnels, west, yaw } from './places.ts';
import { lines, voices } from './lines.ts';
import { life, lifeProps, lifeSetup } from './life.ts';
import { camped, roadAct, roadAreas, roadProps, roadSetup } from './road.ts';
import { gear } from './gear.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import set from './set.json' with { type: 'json' };

// Gladiator. PLAN.md has the map and the reasons, evening.ts what happens, crowd.ts who is watching.

/** The acts are places. This is the one thing that runs in all of them. */
const always = (...parts: ((ctx: MissionContext) => void)[]) => ({
  id: 'always',
  when(ctx: MissionContext) {
    for (const part of parts) part(ctx);
    return false;
  },
  actions: [],
});

const cue = (signal: string): Action => ({ signal });
const prop = (id: string, x: number, z: number, y: number, signal: string, more: Partial<Prop> = {}): Prop => ({
  id, at: bowl(x, z, y), via: 'use', radius: 2, actions: [cue(signal)], ...more,
});
/** Things in the air. They can only be looked at until they have landed. */
const gifts: Prop[] = [0, 1, 2, 3, 4].map((i) => ({ id: 'gift' + i, at: bowl(10, 30, 0.2), via: 'shot', radius: 0.01, actions: [] }));

/** Follow the fight. Leave the grass unmarked between waves. */
function fight(ctx: MissionContext): Vec3 | null {
  const c = ctx.counters;
  if (c.broken !== undefined || c['over/' + c.round] !== undefined) return null;
  // Through the broad gate first. Outside it an enemy on the other side of the rail
  // made people charge the fence head-on.
  const entrant = ctx.players.find((p) => p.health > 0);
  if (entrant) {
    const [x, , z] = local(entrant.position);
    if (x > 30 && z > 36 && z < 49) return bowl(26, 41);
  }
  if (c.round === 4) return c.yield === undefined ? whereabouts(ctx) : null;
  if (c.round === 3) {
    if (c['tower/down'] !== undefined) return null;
    if (c['tower/there'] === undefined) return first(ctx, 'tower');
    const p = ctx.players.find((q) => q.health > 0);
    const [x, , z] = p ? local(p.position) : [RING.x, 0, RING.z];
    const side = x < PLACE[0] ? 0 : 1;
    for (const k of [side, 1 - side]) {
      const rope = ctx.prop('lashing' + k);
      if (!rope?.active) continue;
      // Round the front wheel when the remaining knot is on the far side.
      if (k !== side) {
        if (z < PLACE[1] + 2.9) return bowl(PLACE[0] + (side ? 3 : -3), PLACE[1] + 3.6, 0.2);
        return bowl(PLACE[0] + (k ? 2.7 : -2.7), PLACE[1] + 3.4, 0.2);
      }
      return rope.position;
    }
    return null;
  }
  if (c.round === 2) return first(ctx, 'r2');
  return first(ctx, c['r1/c'] === undefined ? 'r1' : 'anselm');
}
/** The west opening is offset from the watchtower. Clear its posts before turning. */
function escape(ctx: MissionContext): Vec3 | null {
  if (ctx.big === 'over') return null;
  if (ctx.big && ctx.big !== 'climb') return heed(ctx.big, ctx);
  const player = ctx.players.find((p) => p.health > 0);
  if (player) {
    const [x, , z] = local(player.position);
    const gate = GATES.find((g) => g.name === 'west')!;
    if (ringed(x, z) < 1.04) return bowl(gate.x - 2, gate.z - 0.5);
  }
  return LADDER;
}
/** Out of the cell by its door, down the passage, into the tunnel. A light behind two walls tells nobody where the door is. */
function way(ctx: MissionContext): Vec3 {
  const p = ctx.players.find((q) => q.health > 0) ?? ctx.players[0];
  const light = areas.light.center;
  if (!p) return light;
  const [x, y, z] = local(p.position);
  if (y > 3 || x < 42.5 || outside(p.position)) return light;
  // Between the two walls of the tunnel, which end at x 58: down it. A marker a step or two ahead says "here": people stopped at it and stood about, so each is far off.
  if (z > 44.5 && z < 47.5 && (x < 58.2 || (z > 44.9 && z < 47.1))) return x > 43.5 ? bowl(42, 46, 0.2) : light;
  if (z > 38 && x < 69.6) {
    // Where the straight way to `to` passes the line of the nearer wall. It is free beyond the end of it.
    const wall = z < 46 ? 44.5 : 47.5, inside = z > 44.5 && z < 47.5, past = (to: number, at: number) => inside || x + ((to - x) * (wall - z)) / (at - z) > 58.6;
    if (past(55, 46)) return bowl(55, 46, 0.6);
    // Round that end: to the open floor behind it, from where one looks down the tunnel. Along the wall first for whoever is deep in the wedge under the seats.
    if ((x > 60 || z > 39.8) && past(62.5, z < 46 ? 45.6 : 46.4)) return bowl(62.5, z < 46 ? 45.6 : 46.4, 0.9);
    if (x < 59 && (z > 42 || x < 51)) return z > 42 ? bowl(59.6, z < 46 ? 43 : 49, 0.8) : bowl(56.8, 41, 0.7);
  } else if (x < 51) return bowl(53.6, 41, 0.8);
  // Out by the back door of a cell one stands behind the cells. From there round their north end: straight on is a wall, and the marker once jumped to and fro there.
  if (x > 69.6) return z < 38 ? bowl(70.7, 39.5, 0.2) : bowl(66, 41.5, 0.2);
  // While it is shut it is the lock itself, in the middle of the gate: somebody who shakes it is let out sooner.
  // The walls are at z 9 and 19. Beside the lockers one can stand right against the first.
  // The wall runs through x = 60.5. Keep leading through the opening
  // until both shoulders are clear of the jamb.
  if (x > 59.8 && z > 9 && z < 19) return ctx.counters.gate === undefined ? bowl(61.1, 14, 1.2) : bowl(59.2, 13.1, 0.3);
  // The guard post stands across the straight way: its crates, its cart and the pillar beside them. The lane past it is at x 58.5.
  if (z < 30.5 && x > 57.6) return bowl(58.3, 43.2, 0.7);
  if (z < 28.5 && x > 53) return bowl(58.5, 23, 0.4);
  return bowl(56.8, 43.2, 0.7);
}
const exits = ['southOut', 'eastOut', 'westOut'] as const;
/** The nearest way out for whoever is furthest from one. */
function nearestExit(ctx: MissionContext) {
  // First the people, then the door.
  const them = waiting(ctx);
  if (them) return inward(ctx, them) ?? them;
  const p = ctx.players.find((q) => q.health > 0 && !outside(q.position)) ?? ctx.players[0];
  if (!p) return 'southOut';
  if (ctx.counters['yard/ours/1'] !== undefined && !outside(p.position)) {
    return inward(ctx, areas.tunnelStart.center) ?? through(p.position) ?? 'eastOut';
  }
  const far = (name: (typeof exits)[number]) => {
    const [x, , z] = local(p.position),
      [a, , b] = local(areas[name].center);
    return Math.hypot(a - x, b - z);
  };
  const out = exits.reduce((a, b) => (far(b) < far(a) - 12 ? b : a));
  return out === 'eastOut' ? (through(p.position) ?? out) : out;
}
/** They wait under the east stand. A light straight through it led people up the steps, to stand eight metres above it: from the field the way in is the tunnel. */
function inward(ctx: MissionContext, them: Vec3): Vec3 | null {
  const p = ctx.players.find((q) => q.health > 0) ?? ctx.players[0], [a, , b] = local(them);
  if (!p || a < 51 || a > 73.4 || b < 0 || b > 48 || outside(p.position)) return null;
  const [x, y, z] = local(p.position);
  if (y > 3 || x < 43 || (x < 51 && (z < 44.5 || z > 47.5))) return bowl(43.5, 46, 0.2);
  return z > 44.5 && z < 47.5 && x < 58.6 ? bowl(60.5, 45.8, 0.6) : null;
}
/** Under the east stand the door is behind two walls, and the only gap in the second one is at its north end. One corner after another. */
function through(at: Vec3): Vec3 | null {
  const [x, y, z] = local(at);
  if (y > 3 || x < 51 || x > 73.4 || z < 0 || z > 48 || outside(at)) return null;
  // Behind the cells, in a cell with its back door open, or out in the passage.
  if (x > 69.6) return z > 38 ? bowl(75.5, 39.5, 0.2) : bowl(70.7, 39.5, 0.2);
  if (x > 61 && z < 37 && z > 9) return bowl(70.7, z < 23 ? 14 : 32, 0.2);
  return z < 39 ? bowl(57.8, 41.5, 0.2) : x < 64 ? bowl(66, 41.5, 0.2) : bowl(75.5, 39.5, 0.2);
}

/** Walking out is not the end of the evening. Only the evening is. So the outside belongs to every act. */
const AROUND = ['aroundSouth', 'aroundNorth', 'aroundEast', 'aroundWest'];

const DEAD = ANIMS.indexOf('death');
const roadside: Action[] = [{piece:'road camp',do:'start'}, {piece:'cart waits',do:'start'}];
const acts: Act[] = [
  {
    id: 'Below',
    region: ['under', ...AROUND],
    beacon: way,
    quiet: true,
    beats: [always(life, evening, below)],
    nudge: (ctx) => {
      if (ctx.counters.gate === undefined) return [lines.edge];
      return ctx.counters.tunnel === undefined && mark(ctx, 'said/passage') ? [lines.walk] : [];
    },
    settle: [{ weaponsLowered: false }, { setProp: 'bars', active: false }],
    done: (ctx) =>
      ctx.counters.broken !== undefined ||
      ctx.players.some((p) => {
        const [x, y] = local(p.position);
        return p.health > 0 && !outside(p.position) && (x < 39.5 || y > 5.4);
      }),
  },
  {
    id: 'The bowl', resumeAt: bowl(25, 43),
    goal: 'Last until midnight',
    region: ['bowl', 'eastSeats', 'northStand', 'tunnelSouth', 'under', ...AROUND],
    // Where it is fought. The way to the king leads through forty spears, and nobody is sent there.
    beacon: fight,
    // Quivers left by the stakes and the south pad, beside the arrows already in the turf.
    // Each holds three bolts. Leave them in place from the start for anyone who remembers them.
    arrive: [
      { reward: 'ammo', at: bowl(22.4, 36.8), hint: 'Bolts by the stakes!' },
      { reward: 'ammo', at: bowl(16.8, 47.6) },
    ],
    quiet: true,
    beats: [always(life, evening, field)],
    done: burning,
  },
  {
    // The big moment. One way, and it is up. See moment.ts.
    id: 'The tower', resumeAt: bowl(-14, 32),
    goal: 'Climb the watchtower',
    // Its own top, and outside, so that somebody out there is not taken for having left already. Not the bowl: the engine
    // moves on to the furthest act whose ground somebody enters, and this one has to be begun.
    region: ['towerTop', ...AROUND],
    beacon: escape,
    quiet: true,
    big,
    beats: [always(life, evening, climbing)],
    done: ashore,
  },
  {
    id: 'Out', arrive: roadside, settle: roadside, resumeAt: bowl(26, 42),
    goal: 'Lead prisoners outside',
    region: AROUND,
    beacon: nearestExit,
    // Riders without orders. They hunt, but there are more people running than there are of them.
    pressure: { limit: 5, rest: [30, 50] },
    population: [
      { kind: 'camp', at: 'southYard', contingent: 'pilgrims', count: 5 },
      { kind: 'horses', at: 'northYard', contingent: 'orsola', count: 2 },
      { kind: 'patrol', contingent: 'household', groups: 2, count: 3 },
    ],
    beats: [always(life, evening, leaving, camped)],
    done: away,
  },
  // From the door to the road. See road.ts.
  roadAct,
];

export default {
  // Trees of the town that grew through a stair or a floor here (tools/lab/trunks.ts).
  felled: [[1368.24, -159.84]],
  id: '04-new-year', voices, heavyHorses: true,
  // Horses keep out of walls and columns with head and croup, and never squeeze through. See horse.ts.
  firmHorses: true,
  day: 2,
  contingent: 'household',
  start,
  // See over a second rank of shields while surrounded. The normal camera still checks
  // cover and owns every aiming frame. Keep the aim direction.
  approach(act, position, player, snapshot) {
    if (act !== 'The bowl' || player.stance !== 'stand') return null;
    const v = snapshot.soldiers;
    let close = 0;
    for (let i = 0; i < v.count && close < 2; i++)
      if (!v.pose?.[i] && v.anim[i] !== DEAD && Math.abs(v.y[i] - position[1]) < 2 && Math.hypot(v.x[i] - position[0], v.z[i] - position[2]) < 5) close++;
    if (close < 2) return null;
    return { at: snapshot.objective?.target ?? position, pull: 0, wider: 9, back: -0.35, low: -0.85 };
  },
  yaw: west,
  weapons: [],
  // Nobody in there has a gun, and falling over does not give him one.
  sidearm: false,
  // Prisoners have no telephone, and nobody they could ring knows where they are.
  phone: false,
  areas: { ...areas, ...roadAreas },
  set: set as unknown as Mission['set'],
  structures: [...doors, tunnels, sinks, camp],
  course: { ...course, pieces: [...course.pieces!, ...gear] },
  ladders,
  // The jousting set is a clean one. The camp in camp.ts takes its place.
  heroSets: { stadium: { tournament: false } },
  acts,
  objectives: [],
  setup: [
    { weather: 'clear', hour: 23.68 },
    cue('stadium/relay'),
    cue('stadium/floodlights'),
    { weaponsLowered: true, allowRaise: false },
    ...['laneA0', 'laneB0', 'laneA1', 'laneB1'].map((id): Action => ({ setProp: id, active: false })),
    ...seated,
    // It has been standing at the north end all evening under a sheet. Nobody has explained it.
    { spawn: { unit: 'siegeTower', at: 'northEnd', group: 'tower', yaw: south, contingent: 'guild', pose: 'work' } },
    ...[[-43.6, 23.4], [-43.6, 30.6], [-47.4, 22.6], [-47.4, 31.4]].map(([x, z]): Action => ({
      spawn: { unit: 'knight', at: bowl(x, z, 5.1), group: 'king', yaw: east, contingent: 'household', pose: 'guard', fixed: true },
    })),
    { spawn: { unit: 'manAtArms', at: bowl(57.4, 20.5), group: 'escort', yaw: east, pose: 'guard', fixed: true } },
    { spawn: { unit: 'manAtArms', at: bowl(61.4, 38), group: 'escort', yaw: west, pose: 'guard', fixed: true } },
    { spawn: { unit: 'levy', at: bowl(61.6, -2.6), group: 'escort', yaw: south, pose: 'sit', fixed: true } },
    ...[...PRISONERS, ...OTHERS].map(([person, x, z]): Action => ({ person, kind: 'prisoner', at: bowl(x, z, 0.26) })),
    // Three frightened men and nobody has told them why either.
    { spawn: { unit: 'levy', at: bowl(27.2, 39.6), group: 'r1', count: 3, yaw: east, contingent: 'pilgrims', pose: 'guard', wakes: 'hurt' } },
    { vehicle: 'pickup', at: 'truck', tag: 'truck', yaw },
    { vehicle: 'golfCart', at: 'cart', tag: 'cart', yaw: west },
    ...SHOULDERS.map((id): Action => ({ setProp: id, active: false })),
    ...[0, 1, 2, 3, 4, 5, 6].map((k): Action => ({ setProp: 'mood' + k, active: false })),
    ...['grilleA', 'grilleB', 'grilleS'].map((id): Action => ({ setProp: id, active: false })),
    { setProp: 'wire', active: false },
    { setProp: 'lashing0', active: false },
    { setProp: 'lashing1', active: false },
    { setProp: 'knot0', active: false },
    { setProp: 'knot1', active: false },
    { setProp: 'mastWinch', active: false },
    { setProp: 'gift0', active: false },
    { setProp: 'gift1', active: false },
    { setProp: 'gift2', active: false },
    { setProp: 'gift3', active: false },
    { setProp: 'gift4', active: false },
    ...lifeSetup,
    ...roadSetup,
  ],
  props: [
    prop('cut', 66.5, 10.95, 1.05, 'hands/free', { work: 0.6, says: 'Cut bonds' }),
    prop('bars', 61.1, 14, 1.2, 'bars/rattle', { repeat: true, radius: 1.9, says: 'Rattle bars' }),
    prop('back', 68.6, 15, 1.1, 'back/open', { work: 1, says: 'Force door', radius: 1.8 }),
    prop('farBars', 59.8, 33, 1.1, 'far/open', { work: 0.8, says: 'Free prisoners' }),
    // Never opens by hand. It is here because settle() looks for a prop of the same name.
    { id: 'farBack', at: bowl(69.5, 32, 6), via: 'shot', radius: 0.01, actions: [] },
    prop('mouth', 41.6, 46, 1.2, 'mouth/shove', { says: 'Push the door', repeat: true, radius: 1.8 }),
    prop('grilleA', 42.26, -7.2, 1.1, 'grille/a', { work: 1, says: 'Lift grille', radius: 2.2 }),
    prop('grilleB', 42.26, 44.8, 1.1, 'grille/b', { work: 1, says: 'Lift grille', radius: 2.2 }),
    prop('grilleS', 2.6, 88.26, 1.1, 'grille/s', { work: 1, says: 'Lift grille', radius: 2.4 }),
    prop('breaker', 65, -8.064, 1.44, 'breaker/pulled', { work: 0.6, says: 'Kill lights', radius: 3 }),
    prop('wire', 69.6, 20, 14, 'wire/live', { work: 0.8, says: 'Light fuse', radius: 2.5 }),
    prop('mastWinch', -71.6, 66.4, 14, 'mast/loose', { work: 1, says: 'Release mast', radius: 2.4 }),
    prop('valveA', 35.4, -2, 0.7, 'sprinkler/a', { says: 'Open the valve', repeat: true }),
    prop('valveB', 35.4, 62, 0.7, 'sprinkler/b', { says: 'Open the valve', repeat: true }),
    // The two lashings at its feet. rolls() in siege.ts puts them there once it stands.
    ...[0, 1].flatMap((k) => {
      const x = PLACE[0] + (k ? 2.7 : -2.7), z = PLACE[1] + 1.7;
      return [
        prop('lashing' + k, x, z, 0.7, 'tower/cut' + k, { work: 0.6, radius: 2.2, says: 'Cut rope' }),
        prop('knot' + k, x, z, 0.86, 'tower/cut' + k, { via: 'shot', radius: 0.39 }),
      ];
    }),
    prop('striper', 22, 13, 0.8, 'striper/burst', { says: 'Tip the paint over' }),
    prop('cannon', 29.4, 31, 1, 'cannon/fire', { says: 'Fire the cannon', repeat: true }),
    ...gifts,
    // Where the riders will ride, from A to B. Read by stage/missions/04.ts, which lights the torches.
    ...['laneA0', 'laneB0', 'laneA1', 'laneB1'].map((id): Prop => ({ id, at: bowl(12, 31), via: 'shot', radius: 0.01, actions: [] })),
    // What the whole stand thinks of them, -40 to 100, in x.
    { id: 'love', at: [0, 0, 0], via: 'shot', radius: 0.01, actions: [] },
    // Where the Champion came off his horse, and three metres before her head: the stage lets her run from there.
    { id: 'freed', at: [0, 0, 0], via: 'shot', radius: 0.01, actions: [] },
    { id: 'freedTo', at: [0, 0, 0], via: 'shot', radius: 0.01, actions: [] },
    // Only occupied as a runner turns aside. These are never targets.
    ...SHOULDERS.map((id): Prop => ({ id, at: [0, 0, 0], via: 'shot', radius: 0.01, actions: [] })),
    // The mood of each block, as a number in x. It is never touched, only read. See crowd.ts and stage/stand.ts.
    ...[0, 1, 2, 3, 4, 5, 6].map((k): Prop => ({ id: 'mood' + k, at: [1, 0, 0], via: 'shot', radius: 0.01, actions: [] })),
    ...lifeProps,
    ...roadProps,
  ],
} satisfies Mission;
