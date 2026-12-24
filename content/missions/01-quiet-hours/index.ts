import type { Action, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { ahead, areas, away, court, front4, look, progress, road, starts, truckAt, truckYaw } from './places.ts';
import { lines } from './lines.ts';
import { big, course, drivenHome, run, runAreas, way } from './run.ts';

// You find out by looking, in any order, from anywhere. See NOTES.md and plan.png.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const during = (c: C, id: string) => c.id === id;
const atTruck = (c: C, r: number) => {
  const t = c.vehicle('truck');
  return !!t && !!c.near(t.position, r);
};
const outside = (c: C) =>
  c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - 3540, p.position[2] + 300) > 175);
/** True once somebody has kept looking at a place for a while. Glances do not add up. */
function stared(c: C, at: string | Vec3, distance: number, seconds: number, key: string) {
  c.counters[key] = c.looks(at, distance) ? (c.counters[key] ?? 0) + 1 / 30 : 0;
  return c.counters[key] >= seconds;
}
/** Somebody is turned roughly towards a place, with nothing asked about what stands in between. */
const facing = (c: C, at: Vec3) =>
  c.players.some((p) => {
    const x = at[0] - p.position[0],
      z = at[2] - p.position[2];
    return p.health > 0 && -x * Math.sin(p.yaw) - z * Math.cos(p.yaw) > 0.62 * Math.hypot(x, z);
  });
/** Somebody is out of bed. The first seconds belong to film/wake, which can be skipped. */
const up = (c: C) => {
  if (!c.counters.up)
    c.counters.up =
      c.elapsed > 16 || c.players.some((p, i) => Math.hypot(p.position[0] - starts[i][0], p.position[2] - starts[i][2]) > 1.2) ? 1 : 0;
  return !!c.counters.up;
};
const alone = (c: C) => c.players.length === 1;
/** Near things wait a little after far ones, unless somebody is already looking at them. */
const calm = (c: C, seconds: number) => c.elapsed - (c.counters.lastFind ?? -99) > seconds;
const inTown = (p: Vec3) => Math.hypot(p[0] - 3540, p[2] + 300) < 150;
/** Remembers what the players have come across. Four of six is enough to know that something is very wrong. */
function found(c: C, what: string, now: boolean) {
  if (!now || !up(c)) return false;
  if (!c.counters['found/' + what]) c.counters.lastFind = c.elapsed;
  c.counters['found/' + what] = 1;
  return true;
}
const finds = (c: C) => Object.keys(c.counters).filter((k) => k.startsWith('found/')).length;
const knows = (c: C) => finds(c) >= 4 && c.elapsed - c.counters.lastFind > 14;
/** The battery charges by itself while somebody is around, and faster with hands on the cables. */
const charge = (c: C) => (c.counters.charge ?? 0) + c.work('cables');
const running = (c: C) => charge(c) >= 1;

const foot: Encounter[] = [
  { id: 'searchers', contingent: 'pilgrims', units: ['levy', 'levy', 'spearman'] },
  { id: 'procession', contingent: 'pilgrims', units: ['sergeant', 'levy', 'levy', 'manAtArms', 'levy'] },
  { id: 'zealots', contingent: 'pilgrims', units: ['penitent', 'levy', 'penitent'] },
];
const war: Encounter[] = [
  ...foot,
  { id: 'bolts', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy'] },
  { id: 'wall', contingent: 'pilgrims', units: ['manAtArms', 'manAtArms', 'spearman', 'spearman', 'bearer'] },
  { id: 'lances', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'hounds', contingent: 'orsola', units: ['dog', 'dog', 'cavalry'] },
];
/** Everyone who comes for the truck. The engine catching scares them all off for a moment. */
const siege = (units: UnitId[], from: string, horn = false): Action => ({
  send: units,
  from,
  horn,
  group: 'siege',
  contingent: units[0] === 'cavalry' ? 'orsola' : 'pilgrims',
});
const lastPush: Encounter[] = [
  ...war,
  { id: 'charge', contingent: 'orsola', units: ['cavalry', 'cavalry', 'cavalry'] },
  { id: 'crush', contingent: 'pilgrims', units: ['levy', 'levy', 'levy', 'spearman', 'levy', 'penitent', 'levy'] },
];

/** Three ways between the shutter and the office, as areas. */
const WAYS = ['four', 'pool', 'north'] as const;
/** Neighbours who saw the truck. They run there, so there is somebody to run after. */
const runners: Action[] = (
  [
    [3502.9, -32.2, -286.5],
    [3541.6, -32.1, -260.5],
    [3533.4, -32.1, -298.8],
    [3480, -32.6, -322],
    [3547, -32.1, -285],
    [3516.8, -31.9, -358.4],
    [3557.1, -32.1, -337.4],
    [3532.8, -32, -366.3],
  ] as Vec3[]
).flatMap((at, i): Action[] => [
  { person: 'runner' + i, kind: i % 2 ? 'student' : 'neighbour', at },
  // Along the wall that will open, in view and out of the way. They are the first ones through.
  { person: 'runner' + i, to: court(-4.3 + (i % 4) * 1.25, 1.5 + (i >> 2) * 1.6), pace: 'run' },
]);
const matePlace = (c: C): Vec3 => c.person('mate')?.position ?? areas.mate.center;
const chasers = ['hunters', 'siege', 'firstRiders', 'armed/riders', ...lastPush.map((e) => e.id)];
// The engine fills quiet corners of an act with men of its own, in groups called <act>/street.
const street = ['home', 'run', 'armed', 'truck', 'drive'].map((act) => act + '/street');
const everyone = [...chasers, ...street, 'cart', 'fires', 'bridge', 'shop', 'verge', 'lastRank'];
const all = (who: string[], pose: 'flee' | 'resume' | 'guard'): Action[] => who.map((group) => ({ group, pose }));

/** Where the neighbours end up in front of the shutter: a place for everyone, and none between the players and what they look back at. */
const DOORSTEP: [a: number, c: number][] = [[-0.6, -2.6], [-0.7, -4.4], [0.7, -5.6], [-0.8, -0.8], [0.9, -4], [2.2, -5], [0.4, -7], [2.4, -6.6], [1.8, -8]];
/** The world after the horn, whoever was there to hear it. */
const morning: Action[] = [
  { pace: 'run' },
  cue('horn'),
  cue('moment/horn'),
  { group: 'scouts', pose: 'join' },
  { group: 'lanterns', pose: 'join' },
  { weather: 'mist', hour: 7.06 },
  { person: 'neighbour', mode: 'hide' },
];
/** The host west of the interstate, in blocks on ground that is really open. */
const block = (at: Vec3, count: number, group: string, yaw = -Math.PI / 2): Action => ({
  spawn: { unit: 'levy', at, count, group, yaw, pose: 'guard', fixed: true },
});

export default {
  id: '01-quiet-hours',
  day: 0,
  contingent: 'pilgrims',
  start: starts[0],
  starts,
  yaw: look,
  weapons: [],
  areas: { ...areas, ...runAreas },
  course,
  objectives: [],
  setup: [
    { weather: 'mist', hour: 6.68 },
    { vehicle: 'pickup', at: truckAt, yaw: truckYaw, tag: 'truck' },
    { throttle: 'truck', enabled: false },
    // Left with the doors open by people who ran. Anyone on foot can take one.
    { vehicle: 'sedan', at: [3716, -36.6, -340], yaw: 0.2, tag: 'left1' },
    { vehicle: 'suburban', at: [3300, -32.8, -270], yaw: 0.8, tag: 'left2' },
    { vehicle: 'sedan', at: [3030, -30.2, -204], yaw: 1.2, tag: 'left3' },
    // Nobody got further than this. One lane is still open between them.
    { vehicle: 'suburban', at: [2800, -31.4, -356.5], yaw: 1.5, tag: 'jam1' },
    { vehicle: 'sedan', at: [2784, -31.8, -367], yaw: 0.35, tag: 'jam2' },
    { vehicle: 'sedan', at: [2763, -32.1, -378.5], yaw: 1.15, tag: 'jam3' },
    // Somebody else's car by the front, if the truck burns. Locked until the truck has had its turn.
    { vehicle: 'sedan', at: [3548.5, -32.6, -407.5], yaw: 0.8, tag: 'left0' },
    { throttle: 'left0', enabled: false },
    { person: 'neighbour', kind: 'neighbour', at: 'nextDoor' },
    { person: 'mechanic', kind: 'neighbour', at: 'hood', hideAt: 'shelter' },
    { reward: 'pistol', at: 'glovebox' },
    { reward: 'pumpShotgun', at: 'office' },
    { reward: 'ammo', at: [3514.1, -31.9, -371.6] },
    { reward: 'heal', at: 'gym' },
    { setProp: 'leads', active: false },
    // Behind the seat of a maintenance truck in Texas.
    { reward: 'doubleBarrel', at: [3619.4, -32.8, -374.2] },
    { reward: 'heal', at: [3617.6, -32.8, -377] },
  ],
  props: [
    { id: 'leads', at: 'office', via: 'use', radius: 2.4, actions: [cue('office/cables')] },
    { id: 'cables', at: 'hood', via: 'use', radius: 3, work: 55, actions: [cue('truck/charged')] },
  ],
  acts: [
    {
      id: 'home',
      region: ['complex'],
      beacon: () => null,
      quiet: true,
      // Nobody runs through their own flat at 6:41. Sprinting still works for whoever wants to.
      pace: 'walk',
      arrive: [cue('film/wake')],
      settle: morning,
      population: [
        { id: 'dryer', kind: 'guard', at: areas.dryer.center, count: 1, units: ['levy'], pose: 'sit', yaw: 0.8, calm: true },
        { id: 'scouts', kind: 'guard', at: areas.frontEntry.center, count: 3, units: ['levy', 'spearman', 'levy'], yaw: 0.4 },
        { id: 'lanterns', kind: 'patrol', at: areas.backGate.center, count: 3, units: ['levy'], yaw: 3 },
      ],
      beats: [
        // Somebody who plays alone does not live alone.
        { id: 'company', when: alone, actions: [{ person: 'mate', kind: 'student', at: 'mate' }] },
        // These three come to you wherever you are.
        { id: 'dogs', when: (c) => up(c) && c.elapsed > 9, actions: [cue('moment/dogs')] },
        { id: 'odd', gap: 4, when: (c) => c.elapsed > 13 && !alone(c), actions: [lines.dogs] },
        { id: 'mate', gap: 4, when: (c) => c.elapsed > 13 && alone(c) && !!c.near('mate', 9), actions: [lines.mate1] },
        { id: 'power', gap: 4, when: (c) => c.elapsed > 24, actions: [cue('moment/power')] },
        { id: 'again', gap: 2, when: (c) => c.elapsed > 26 && alone(c) && !!c.near('mate', 8), actions: [lines.mate2] },
        // Every proof comes twice: first on a screen, then through the window next to it.
        {
          id: 'tv',
          when: (c) => up(c) && (!!c.near('tv', 3.2) || !!c.near('balcony', 2.5)),
          actions: [cue('moment/tv')],
        },
        {
          id: 'glow',
          when: (c) => {
            if (c.counters.tv || (up(c) && (c.near('tv', 3.2) || c.near('balcony', 2.5)))) c.counters.tv = (c.counters.tv ?? 0) + 1 / 30;
            return found(c, 'glow', c.counters.tv > 5);
          },
          actions: [cue('moment/glow')],
        },
        { id: 'us', gap: 1, when: (c) => c.counters.tv > 7 && alone(c) && !!c.near('mate', 11), actions: [lines.tv] },
        // These wait to be found.
        {
          id: 'horse',
          when: (c) => found(c, 'horse', stared(c, 'hedge', 60, 0.5, 'saw/horse') || !!c.near('hedge', 14)),
          actions: [cue('moment/horse'), lines.horse],
        },
        { id: 'pat', gap: 3, when: (c) => !!c.near('hedge', 5), actions: [lines.horseNear] },
        {
          id: 'film',
          when: (c) => found(c, 'film', stared(c, 'nextDoor', 30, 0.4, 'saw/film') || (!!c.near('balcony', 2.2) && calm(c, 9))),
          actions: [cue('moment/neighbour'), lines.film1],
        },
        {
          id: 'festival',
          gap: 5,
          when: (c) => (c.counters.filmed = c.counters['found/film'] ? (c.counters.filmed ?? 0) + 1 / 30 : 0) > 5 && !!c.near('nextDoor', 16),
          actions: [lines.film2],
        },
        { id: 'arrow', gap: 2, when: (c) => found(c, 'arrow', !!c.near('arrow', 5) && !!c.looks('arrow', 6)), actions: [cue('moment/arrow'), lines.arrow] },
        {
          id: 'dryer',
          gap: 1,
          when: (c) => {
            if (c.counters['met/dryer'] || c.looks('dryer', 7) || c.near('dryer', 2)) c.counters['met/dryer'] = (c.counters['met/dryer'] ?? 0) + 1 / 30;
            return found(c, 'dryer', !!c.counters['met/dryer']);
          },
          actions: [cue('moment/dryer'), lines.dryer1],
        },
        { id: 'warning', when: (c) => c.counters['met/dryer'] > 5, actions: [lines.dryer2] },
        {
          id: 'lights',
          gap: 2,
          when: (c) =>
            found(
              c,
              'lights',
              stared(c, 'riverLights', 170, 1.2, 'saw/river') || stared(c, 'frontLights', 170, 1.2, 'saw/front'),
            ),
          actions: [cue('moment/lights'), lines.lights],
        },
        { id: 'crank', gap: 6, when: (c) => c.elapsed > 70, actions: [cue('truck/cranks')] },
      ],
      nudge: () => [lines.idleHome],
      // Seen, loud, gone, at the truck, certain that something is wrong, or three minutes on the clock.
      // Everything that is found brings the horn 20 seconds closer, but never on top of the find.
      done: (c) =>
        during(c, 'home') && (c.seen || c.noise > 24 || outside(c) || atTruck(c, 9) || knows(c) || (c.elapsed > 170 - 20 * finds(c) && calm(c, 8))),
    },
    {
      id: 'run',
      goal: 'Get out',
      region: ['complex'],
      beacon: way,
      arrive: [
        ...morning,
        cue('moment/run'),
        { person: 'mechanic', to: 'hall', pace: 'run' },
        { send: ['cavalry', 'cavalry'], from: 'front', contingent: 'orsola', group: 'firstRiders' },
        ...runners,
      ],
      population: [
        { id: 'looters', kind: 'looters', groups: 3, count: [2, 3, 3, 4], units: ['levy', 'looter', 'levy'] },
        { id: 'first', kind: 'stragglers', groups: 4, count: [2, 2, 3, 3] },
      ],
      pressure: { limit: 4, rest: [18, 28], mix: foot },
      beats: [
        {
          // Every step of it is in run.ts. Nobody can miss it, whichever way he came.
          id: 'moment',
          when: (c) => {
            run(c);
            return false;
          },
          actions: [],
        },
        { id: 'inside', when: (c) => c.elapsed > 1, actions: [lines.horn] },
        { id: 'stone', when: (c) => c.elapsed > 1.6, actions: [cue('moment/stone')] },
        { id: 'hit', when: (c) => c.elapsed > 3.4, actions: [{ blast: 'corner', radius: 5 }] },
        { id: 'door', when: (c) => c.elapsed > 2.5 && alone(c) && !!c.near(matePlace(c), 9), actions: [lines.mateHorn1] },
        { id: 'swords', when: (c) => c.elapsed > 7 && alone(c) && !!c.near(matePlace(c), 9), actions: [lines.mateHorn2] },
        { id: 'where', when: (c) => c.elapsed > 13 && alone(c) && !!c.near(matePlace(c), 12), actions: [lines.mateHorn3] },
        { id: 'follow', when: (c) => c.elapsed > 15 && alone(c), actions: [{ person: 'mate', to: 'court', pace: 'run' }] },
        {
          // The wall is open. Whoever is in the court runs for it, and shouts.
          id: 'through',
          when: (c) => c.counters['run/front'] > 0 && c.tick - c.counters['run/front'] > 55,
          actions: [lines.mateRun, ...DOORSTEP.map(([a, d], i): Action => ({ person: i ? 'runner' + (i - 1) : 'mate', to: front4(a, d), pace: 'run' }))],
        },
        { id: 'duck', when: (c) => c.big === 'slab', actions: [lines.duck] },
        { id: 'here', when: (c) => c.big === 'lot', actions: [lines.door] },
        { id: 'kitchen', when: (c) => c.big === 'quiet', actions: [lines.safe] },
        {
          // Miles away when it begins. They have not walked past an army for nothing: it drives them home.
          id: 'driven',
          when: (c) => {
            const lost = !c.big && c.players.every((p) => p.health <= 0 || Math.hypot(p.position[0] - 3560, p.position[2] + 310) > 230);
            c.counters['run/lost'] = lost ? (c.counters['run/lost'] ?? 0) + 1 / 30 : 0;
            if (c.counters['run/lost'] > 40) drivenHome(c);
            return false;
          },
          actions: [],
        },
        { id: 'keys', gap: 2, when: (c) => c.elapsed > 6 && !c.big, actions: [lines.runner] },
        { id: 'foot', when: (c) => c.elapsed > 12 && !c.big, actions: [{ send: ['levy', 'spearman', 'levy'], from: 'river', group: 'siege' }] },
      ],
      nudge: (c) => [c.inside('flat') ? lines.idleRunUpstairs : lines.idleRun],
      big,
      done: (c) => c.big === 'over',
    },
    {
      id: 'armed',
      goal: 'Cables from the office',
      region: ['complex'],
      // There and back, across everything they have just run through.
      beacon: (c) => (c.used('leads') ? (c.vehicle('truck')?.position ?? truckAt) : 'office'),
      breath: 20,
      arrive: [
        { person: 'ana', kind: 'wounded', at: 'hurt' },
        // One find on each way.
        { reward: 'phone', at: [3562.6, -32, -377] },
        { reward: 'ammo', at: [3541.5, -31.9, -349.5] },
        { reward: 'heal', at: [3540.4, -31.9, -350.2] },
        { reward: 'pistol', at: [3581, -32.2, -407] },
        { reward: 'brick', at: [3585.4, -32.1, -371.8] },
        { reward: 'brick', at: [3563, -32.2, -403] },
        { director: true }, { setProp: 'leads', active: true }, { person: 'mechanic', to: 'hall' },
      ],
      settle: [{ setProp: 'leads', active: false }],
      population: [
        // The obvious way. He gathers everybody who is afraid around a fire and shouts louder than he believes it.
        { id: 'flock', kind: 'camp', at: 'pool', count: [6, 7, 8, 9], units: ['priest', 'levy', 'penitent', 'levy', 'spearman', 'levy'] },
        { id: 'edge', kind: 'patrol', at: 'deck4', count: [2, 3, 3, 4], units: ['levy', 'spearman'] },
        // The quick way. Two who have found a refrigerator, and one who has had enough. None of them wants to fight.
        { id: 'thieves', kind: 'looters', at: 'four', count: 2, units: ['looter', 'looter'] },
        { id: 'homesick', kind: 'guard', at: areas.homesick.center, count: 1, units: ['levy'], pose: 'sit', calm: true },
        // The long way. A father, two sons and an uncle with what hung in the barn, and their dogs.
        { id: 'family', kind: 'camp', at: 'north', count: [4, 4, 5, 5], units: ['levy', 'levy', 'levy', 'penitent'] },
        { id: 'dogs', kind: 'patrol', at: 'northBack', count: [1, 2, 2, 3], units: ['dog'], contingent: 'orsola' },
        { id: 'pickets', kind: 'guard', at: 'carports', count: [3, 4, 5, 6], units: ['manAtArms', 'spearman', 'levy'] },
      ],
      // Pilgrims on their first morning: who they are matters more than how many.
      pressure: { limit: 7, rest: [22, 36], bands: ['drum', 'falcon', 'shields', 'riders'], goals: ['kill', 'hold', 'cut'], mobs: false },
      beats: [
        { id: 'errand', when: (c) => c.elapsed > 2.5, actions: [lines.mechanic0] },
        { id: 'rifle', when: (c) => c.players.some((p) => p.weapon === 'huntingRifle'), actions: [lines.rifle] },
        // Which way they came. Written down, because they will not get back by it.
        {
          id: 'ways',
          when: (c) => {
            if (!c.used('leads')) for (const [n, name] of WAYS.entries()) if (c.near(areas[name].center, areas[name].radius + 2)) c.counters['way/came'] = n + 1;
            return false;
          },
          actions: [],
        },
        ...WAYS.map((name, n) => ({
          id: 'shut/' + name,
          when: (c: C) => c.used('leads') && c.counters['way/came'] === n + 1,
          actions: [{ encounter: { band: n === 1 ? 'drum' : 'shields', goal: 'hold', from: name } } as Action, [lines.shutFour, lines.shutPool, lines.shutNorth][n]],
        })),
        { id: 'preach', gap: 5, when: (c) => !!c.near('pool', 34) && c.alive('flock') > 3, actions: [lines.priest] },
        { id: 'cold', gap: 7, when: (c) => !!c.near('four', 9) && c.alive('thieves') > 0, actions: [lines.loot] },
        { id: 'lyon', gap: 6, when: (c) => !!c.near('homesick', 6) && c.alive('homesick') > 0, actions: [lines.home1] },
        { id: 'warned', gap: 7, when: (c) => !!c.near('homesick', 4) && c.alive('homesick') > 0, actions: [lines.home2] },
        // Somebody lies in the way who cannot walk. Whoever carries her has no hand free, so the others stay close.
        { id: 'ana', gap: 6, when: (c) => !!c.near('hurt', 9), actions: [lines.hurt1] },
        {
          id: 'saved',
          when: (c) => {
            const ana = c.person('ana');
            return !!ana && ana.mode !== 'carry' && ana.health !== 0 && Math.hypot(ana.position[0] - areas.hall.center[0], ana.position[2] - areas.hall.center[2]) < 6;
          },
          actions: [lines.hurt2, { reward: 'heal', at: [3582.2, -32, -371.4] }, { reward: 'heal', at: [3581.6, -32, -370.6] }, { reward: 'ammo', at: [3582.8, -32, -372.2] }],
        },
      ],
      nudge: (c) => [c.used('leads') ? lines.idleBack : lines.idleArmed, cue('truck/cranks')],
      done: (c) => c.used('leads') && atTruck(c, 9),
    },
    {
      id: 'truck',
      goal: 'Get it running',
      region: ['complex'],
      beacon: (c) => c.vehicle('truck')?.position ?? truckAt,
      arrive: [{ weather: 'mist', hour: 7.16 }, lines.mechanic1, { person: 'mechanic', to: 'hood', pace: 'run' }, { reward: 'ammo', at: [3619.6, -32.8, -379.6] }],
      settle: [{ throttle: 'truck', enabled: true }, { throttle: 'left0', enabled: true }, { setProp: 'cables', active: false }],
      population: [{ id: 'lastRank', kind: 'guard', at: 'backGate', count: [5, 6, 7, 9], units: ['levy', 'levy', 'manAtArms'] }],
      // They have understood what the truck is for.
      pressure: { limit: 10, rest: [14, 22], bands: ['engineers', 'riders', 'smoke', 'shields', 'drum'], goals: ['burn', 'kill', 'cut'], things: { burn: 'truck' } },
      beats: [
        {
          // Not an event: the battery itself. Stays with the truck whatever else happens.
          id: 'battery',
          when: (c) => {
            if (atTruck(c, 22)) c.counters.charge = Math.min(1, (c.counters.charge ?? 0) + 1 / (30 * 110));
            return false;
          },
          actions: [],
        },
        { id: 'ask', when: (c) => c.elapsed > 3, actions: [lines.mechanic2] },
        // Each side in turn, then two at once. All of them are far away when they are called.
        // More hands to hold the lot, more men to hold it against.
        {
          id: 'crew',
          gap: 6,
          when: (c) => c.players.length > 1 && charge(c) > 0.3,
          actions: [siege(['manAtArms', 'levy', 'spearman', 'levy', 'levy'], 'eastLot')],
        },
        { id: 'grass', gap: 2, when: (c) => charge(c) > 0.03, actions: [siege(['cavalry', 'cavalry'], 'verge', true)] },
        { id: 'front', gap: 4, when: (c) => charge(c) > 0.22, actions: [siege(['levy', 'spearman', 'levy', 'levy'], 'pool')] },
        {
          id: 'lane',
          gap: 4,
          when: (c) => charge(c) > 0.42,
          actions: [siege(['penitent', 'levy', 'levy'], 'eastLot'), { reward: 'ammo', at: [3626.5, -32.8, -378.4] }],
        },
        { id: 'cough', when: (c) => charge(c) > 0.6, actions: [cue('truck/coughs'), lines.mechanic3] },
        {
          id: 'both',
          gap: 3,
          when: (c) => charge(c) > 0.66,
          actions: [
            siege(['cavalry', 'cavalry'], 'verge', true),
            siege(['levy', 'levy', 'penitent', 'levy'], 'front'),
          ],
        },
      ],
      nudge: () => [lines.idleTruck, cue('truck/cranks')],
      done: running,
    },
    {
      id: 'drive',
      goal: 'The overpass',
      region: away,
      beacon: (c) => {
        const t = c.vehicle('truck'),
          p = t?.occupants.length ? t.position : c.players.find((q) => q.health > 0)?.position;
        return p ? ahead(p, c.counters.leg ?? -1, !!t?.occupants.length && !c.counters.lane) : 'deck';
      },
      arrive: [
        { throttle: 'truck', enabled: true },
        { throttle: 'left0', enabled: true },
        // Tomorrow's toll camp does not stand on the overpass yet.
        { heroSets: { 'strip-tapo': { toll: false, camp: false } } },
        { setProp: 'cables', active: false },
        // The sun comes up while they drive. The change takes about 20 seconds.
        { weather: 'sunrise', hour: 7.28 },
        cue('moment/truck'),
        lines.mechanic4,
        { person: 'mechanic', mode: 'hide' },
        // A V8 with no muffler, the horn stuck on, high beams. No horse here has ever heard that.
        ...all(chasers, 'flee'),
        { director: false },
      ],
      population: [
        { id: 'cart', kind: 'guard', at: 'block', count: [6, 7, 8, 10], units: ['manAtArms', 'levy', 'levy'], yaw: -0.8 },
        { id: 'fires', kind: 'camp', at: 'camp', count: [8, 9, 10, 12] },
        { id: 'bridge', kind: 'guard', at: 'underpass', count: [5, 6, 7, 8] },
        { id: 'shop', kind: 'looters', at: 'shop', count: [3, 4, 4, 5], units: ['looter', 'levy', 'looter'] },
        { id: 'verge', kind: 'stragglers', groups: 8, count: 3 },
      ],
      pressure: { limit: 9, rest: [12, 20], mix: [war[5], war[6], lastPush[7]] },
      beats: [
        ...road.slice(2, 17).filter((_, i) => i % 3 === 0).map((at, i) => ({
          id: 'flank' + i,
          when: (c: C) => c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 70),
          actions: [{ send: ['cavalry', 'cavalry'], from: at, contingent: 'orsola', group: 'siege' } as Action],
        })),
        {
          // How far down the road the party has been. Never less than before.
          id: 'leg',
          when: (c) => {
            const t = c.vehicle('truck'),
              now = c.counters.leg ?? -1;
            if (t?.occupants.length && Math.hypot(t.position[0] - 3658, t.position[2] + 262) < 24) c.counters.lane = 1;
            // People on foot count once nobody can be waiting for them in the truck. Whoever has begun the road stays on it.
            for (const p of c.players)
              if (p.health > 0 && (p.vehicle !== null || (!t?.occupants.length && (now >= 0 || !inTown(p.position) || !!c.near('backGate', 14)))))
                c.counters.leg = Math.max(c.counters.leg ?? -1, progress(p.position, now));
            return false;
          },
          actions: [],
        },
        { id: 'again', when: (c) => c.elapsed > 7, actions: [...all(chasers, 'resume'), { director: true }] },
        { id: 'ram', when: (c) => !!c.near('block', 55), actions: [lines.block] },
        // One sight at a time, each seen from far enough away to wonder about it. Drawn in stage/missions/01.ts.
        { id: 'house', when: (c) => !!c.near('house', 160), actions: [cue('road/house')] },
        {
          id: 'family',
          when: (c) => !!c.near('family', 95),
          actions: [
            { person: 'father', kind: 'neighbour', at: 'family' },
            { person: 'daughter', kind: 'student', at: [3148.4, -32.2, -177.6] },
            cue('road/family'),
          ],
        },
        { id: 'stop', when: (c) => !!c.near('family', 38), actions: [lines.stop] },
        { id: 'jam', when: (c) => !!c.near('jam', 80), actions: [cue('road/jam')] },
        { id: 'shop', when: (c) => !!c.near('shop', 60), actions: [cue('road/shop')] },
        { id: 'under', when: (c) => !!c.near('underpass', 75), actions: [cue('road/bridge')] },
      ],
      nudge: () => [lines.idleRoad],
      done: (c) => c.inside('deck'),
    },
    {
      id: 'overpass',
      region: ['deck'],
      beacon: () => null,
      quiet: true,
      arrive: [
        { weather: 'sunrise', hour: 7.48 },
        { throttle: 'truck', enabled: false },
        // One rider, one lantern, twelve metres away. He does nothing at all.
        { spawn: { unit: 'cavalry', at: 'lantern', count: 1, fixed: true, group: 'lantern', pose: 'guard', yaw: -2.5 } },
        // The first two are the front rank of the title scene. Behind them the haze does the counting.
        // 1,740 in all: after a long game with four players about 1,000 of the 3,000 slots are taken.
        block([2508, -31.2, -418], 210, 'van'),
        block([2480, -30.8, -418], 210, 'van'),
        block([2452, -30.3, -418], 210, 'van'),
        block([2425, -30, -418], 210, 'van'),
        block([2410, -29.8, -418], 200, 'main'),
        block([2396, -29.6, -418], 200, 'main'),
        block([2379, -29.2, -416], 200, 'main'),
        block([2362, -28.9, -414], 180, 'main'),
        block([2326, -28.4, -411], 120, 'main'),
        // Whoever was chasing reins in and watches. They know what is on the other side.
        ...all(everyone, 'guard'),
        cue('film/title'),
      ],
      beats: [
        { id: 'engine', when: (c) => c.elapsed > 1.5, actions: [lines.dead] },
        {
          // Everything counts that a person does when they see that: look, however briefly, walk up to him, shoot.
          id: 'host',
          when: (c) => {
            if (facing(c, areas.hostRoad.center)) c.counters['saw/host'] = (c.counters['saw/host'] ?? 0) + 1 / 30;
            if (c.elapsed > 3 && (c.noise > 24 || c.near('lantern', 6))) c.counters['saw/host'] = 99;
            return false;
          },
          actions: [],
        },
        // Latecomers too.
        { id: 'halt', when: (c) => c.elapsed > 4, actions: all(everyone, 'guard') },
      ],
      // Over when somebody has really taken it in. Whoever refuses to look gets half a minute.
      done: (c) => during(c, 'overpass') && c.elapsed > 6 && ((c.counters['saw/host'] ?? 0) > 6.5 || c.elapsed > 26),
    },
  ],
} satisfies Mission;
