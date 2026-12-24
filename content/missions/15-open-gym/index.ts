import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { areas, start, starts } from './places.ts';
import { banner, beaten, broken, calm, captain, charge, drawUp, enough, fallen, gates, herd, job, left, loose, opened, out, over, peace, regroup } from './works.ts';
import { mark, since } from '../06-home-court/host.ts';
import { course, ride, stands, theRide } from './ride.ts';
import { lines } from './lines.ts';
import { life, lifeProps } from './life.ts';

// Horsemen without horses, then horses without horsemen, and once, alone on a field, both. See PLAN.md, herd.ts and works.ts.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });

const grooms: Encounter[] = [
  { id: 'grooms', contingent: 'orsola', units: ['levy', 'levy', 'dog'] },
  { id: 'onfoot', contingent: 'orsola', units: ['knight', 'levy', 'spearman'] },
  { id: 'kennel', contingent: 'orsola', units: ['dog', 'dog', 'falconer'] },
];
const chase: Encounter[] = [
  { id: 'pairs', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'runners', contingent: 'orsola', units: ['levy', 'spearman', 'levy', 'dog'] },
  ...grooms,
];
/** The king's huntsmen. What they hunt today is on horseback. */
const hunt: Encounter[] = [
  { id: 'hounds', contingent: 'orsola', units: ['dog', 'dog', 'dog'] },
  { id: 'hawking', contingent: 'orsola', units: ['falconer', 'dog', 'dog'] },
  { id: 'huntsmen', contingent: 'orsola', units: ['cavalry', 'dog', 'cavalry'] },
];
const officers: Encounter[] = [
  { id: 'staff', contingent: 'household', units: ['knight', 'manAtArms', 'crossbowman', 'levy'] },
  { id: 'porch', contingent: 'household', units: ['duelist', 'manAtArms', 'manAtArms'] },
  { id: 'guard', contingent: 'orsola', units: ['spearman', 'spearman', 'crossbowman', 'dog'] },
  ...chase,
];

/** The house: on every floor something else, and nobody has to meet all of them. Their own map ends at the glass doors, so each has his place. */
const sits = (unit: 'knight' | 'levy' | 'sergeant' | 'priest' | 'crossbowman' | 'pavise' | 'bearer' | 'manAtArms', at: [number, number, number], yaw: number, group: string, pose?: 'eat' | 'work' | 'talk' | 'guard'): Action => ({ spawn: { unit, at, yaw, count: 1, fixed: true, group, contingent: 'household', ...(pose && { pose, wakes: 'seen' as const }) } });
const house: Action[] = [
  sits('sergeant', [-1337.1, 23.67, 210.7], 0.8, 'mess', 'eat'), sits('knight', [-1335.4, 23.67, 212], 0.8, 'mess', 'eat'), sits('levy', [-1338.3, 23.67, 212.3], 0.8, 'mess', 'eat'),
  sits('crossbowman', [-1333.6, 26.53, 215.5], -2.4, 'rail'), sits('pavise', [-1332.4, 26.53, 216.7], -2.4, 'rail'),
  sits('priest', [-1277.2, 26.53, 250.5], 0, 'maps', 'work'), sits('knight', [-1322.4, 29.39, 236.1], 0.6, 'captains', 'talk'), sits('levy', [-1321.2, 29.39, 237], -2, 'captains', 'talk'),
  sits('manAtArms', [-1318.6, 32.3, 245.6], 0.6, 'roof'), sits('bearer', [-1325, 32.25, 214.6], -2.4, 'roof'), sits('crossbowman', [-1329, 32.25, 215.4], -2.4, 'roof'),
];
const works: Beat[] = [alive('gates', gates), alive('herd', herd), alive('charge', charge), alive('banner', banner), alive('regroup', regroup), alive('ride', ride), alive('life', life)];
/** Where a door can be opened: the nearest one, until one stands open. Then what makes the noise. */
const next = (c: C) => {
  if (loose(c)) return null;
  if (opened(c).length) return 'alarm';
  const me = c.players.find((p) => p.health > 0)?.position ?? start;
  return (['gateFront', 'gateCourt', 'gateEast'] as const).reduce((a, b) => (Math.hypot(areas[b].center[0] - me[0], areas[b].center[2] - me[2]) < Math.hypot(areas[a].center[0] - me[0], areas[a].center[2] - me[2]) ? b : a));
};

export default {
  id: '15-open-gym',
  day: 14,
  contingent: 'orsola',
  start,
  starts,
  yaw: 3.01,
  areas,
  heroSets: { 'landmark-rec': { cavalry: true }, 'landmark-blanco': { occupied: true }, 'landmark-blanco-deck': { occupied: true } },
  weapons: ['leverAction', 'autoShotgun', 'knife'],
  objectives: [],
  course,
  setup: [
    { weather: 'clear', hour: 16.55 },
    { reward: 'heal', at: 'desk' },
    { reward: 'ammo', at: 'lounge' },
    { reward: 'ammo', at: 'yard' },
    { reward: 'heal', at: 'upper' },
    { reward: 'battleRifle', at: 'weights' },
    { reward: 'brick', at: [-1053, 19.4, 42] },
    { reward: 'bottle', at: 'lockers' },
    { reward: 'phone', at: 'boxing' },
    { reward: 'ammo', at: 'near' },
    { reward: 'brick', at: [-1192, 21.4, 2] },
    { reward: 'heal', at: 'read' },
    { reward: 'ammo', at: 'circle' },
    // The groundsman's cart looks across the field. Two horses nobody has unsaddled.
    { vehicle: 'golfCart', at: [-1190, 21.4, -4], yaw: 1.95, tag: 'cart' },
    { vehicle: 'horse', at: [-1186, 21.3, -10], yaw: 1.6, tag: 'mare' },
    { vehicle: 'horse', at: [-1262, 17.6, 140], yaw: 0.4, tag: 'grey' },
  ],
  props: [
    { id: 'gateFront', at: [-1111.3, 22.1, 45.1], via: 'use', radius: 3, work: 1.4, actions: [] },
    { id: 'gateCourt', at: [-1088.6, 22.1, 71.6], via: 'use', radius: 3, work: 1.4, actions: [] },
    { id: 'gateEast', at: [-1061, 22.1, 122], via: 'use', radius: 3, work: 1.4, actions: [] },
    { id: 'alarm', at: [areas.alarm.center[0], 22.3, areas.alarm.center[2]], via: 'use', radius: 2.6, work: 0.6, actions: [] },
    { id: 'saddles', at: [-1140, 21, 36], via: 'use', radius: 2.6, work: 2.2, actions: [cue('job/saddles'), lines.saddles1] },
    { id: 'winch', at: [-1183.6, 21.9, 76.4], via: 'use', radius: 2.6, work: 2.8, actions: [cue('job/ramp'), lines.winch] },
    { id: 'horn', at: [-1119.2, 25.9, 37], via: 'use', radius: 2.4, work: 0.8, actions: [cue('job/horn'), lines.hornGone] },
    { id: 'board', at: 'board', via: 'shot', radius: 1.3, actions: [] },
    { id: 'rope', at: [-1326.6, 33.2, 212.6], via: 'use', radius: 2.6, work: 2.4, actions: [cue('rope/cut')] },
    ...lifeProps,
  ],
  acts: [
    {
      id: 'stable',
      goal: 'The hooves',
      // Grooms, not soldiers. They look up when somebody is loud.
      quiet: true,
      region: ['front', 'back', 'gym', 'heights'],
      beacon: 'middle',
      arrive: [cue('film/broom')],
      population: [
        { id: 'smokers', kind: 'camp', at: 'plaza', count: [4, 5, 6, 7], units: ['levy', 'spearman', 'levy', 'priest'] },
        { id: 'porters', kind: 'patrol', at: 'arcade', count: [3, 4, 4, 5], units: ['levy', 'levy', 'manAtArms'], route: ['arcade', 'corner', 'street', 'plaza'] },
        { id: 'eastmen', kind: 'guard', at: 'corner', count: [2, 2, 3, 3], units: ['spearman', 'crossbowman'] },
        { id: 'desk', kind: 'guard', at: 'desk', count: [2, 3, 3, 4], units: ['manAtArms', 'levy'] },
        { id: 'grooms', kind: 'camp', at: 'middle', count: [5, 6, 7, 9], units: ['levy'], pose: 'work', calm: true },
        { id: 'trackmen', kind: 'guard', at: 'track', count: [2, 3, 3, 4], units: ['crossbowman', 'levy'] },
        { id: 'smiths', kind: 'camp', at: 'weights', count: [4, 5, 6, 7], units: ['engineer', 'levy', 'levy'], pose: 'work' },
        { id: 'chapel', kind: 'stragglers', at: 'chapel', count: 4 },
        { id: 'washers', kind: 'stragglers', at: 'pool', count: 3 },
        { id: 'sleepers', kind: 'camp', at: 'upper', count: [4, 5, 6, 7], units: ['knight', 'levy', 'knight'], pose: 'sit' },
        { id: 'breakfast', kind: 'camp', at: 'harris', count: [4, 5, 6, 8], units: ['knight', 'levy', 'manAtArms', 'levy'], pose: 'eat' },
        { id: 'trailmen', kind: 'patrol', at: 'trail', count: [3, 4, 5, 6], units: ['spearman', 'levy', 'dog'] },
      ],
      pressure: { limit: 8, rest: [25, 38], mix: grooms },
      beats: [
        ...works,
        { id: 'smell', when: (c) => c.elapsed > 14, actions: [lines.smell] },
        { id: 'inside', gap: 4, when: (c) => !!c.looks('gateCourt', 40) || !!c.near('lobby', 9), actions: [lines.inside] },
        { id: 'awake', when: (c) => c.elapsed > 15 && (c.seen || c.noise > 26 || c.elapsed > 110), actions: [{ director: true }] },
      ],
      nudge: () => [lines.idleStreet],
      done: (c) => c.inside('courts') || loose(c),
    },
    {
      id: 'ready',
      goal: 'Get them ready',
      enter: 'done',
      region: ['courts', 'gym', 'front', 'back'],
      beacon: job,
      // The grooms do not fight. They want their animals quiet, and that is all they want.
      quiet: true,
      population: [
        { id: 'waterers', kind: 'camp', at: 'pool', count: [4, 5, 6, 7], units: ['levy'], pose: 'work', calm: true },
        { id: 'poolmen', kind: 'guard', at: 'ramp', count: [2, 2, 3, 4], units: ['spearman', 'levy'] },
        { id: 'hornman', kind: 'guard', at: 'ledge', count: [1, 1, 2, 2], units: ['crossbowman'] },
        { id: 'tackmen', kind: 'patrol', at: 'tack', count: [2, 3, 3, 4], units: ['levy', 'manAtArms'], route: ['tack', 'weights', 'lobby', 'tack'] },
      ],
      pressure: { limit: 6, rest: [30, 45], mix: grooms },
      beats: [
        ...works,
        { id: 'jobs', when: (c) => c.elapsed > 1.5, actions: [lines.jobs] },
        { id: 'groom', gap: 4, when: (c) => c.elapsed > 9 && !!c.near('middle', 16) && c.noise < 30, actions: [lines.groom] },
        { id: 'groom2', gap: 4, when: (c) => left(c).length < 3 && (!!c.near('pool', 12) || !!c.near('middle', 14)), actions: [lines.groom2] },
        { id: 'sunset', gap: 3, when: (c) => !!c.near('ramp', 9), actions: [lines.sunset] },
        { id: 'uneasy', gap: 5, when: (c) => c.noise > 34 && c.noise < 55 && c.inside('courts'), actions: [lines.uneasy] },
        // Somebody has been loud after all.
        { id: 'early', when: (c) => loose(c), actions: [{ goto: 'stampede' }] },
      ],
      nudge: () => [lines.jobs],
      done: (c) => c.id === 'ready' && !left(c).length,
    },
    {
      id: 'stampede',
      goal: 'Let them go',
      enter: 'done',
      region: ['courts', 'gym', 'front', 'back', 'heights'],
      beacon: next,
      pressure: { limit: 7, rest: [25, 36], mix: grooms },
      beats: [
        ...works,
        { id: 'many', when: (c) => c.elapsed > 0.8 && !loose(c), actions: [lines.many] },
        { id: 'idea', gap: 3.5, when: (c) => c.elapsed > 4 && !loose(c), actions: [lines.idea] },
        { id: 'board', gap: 6, when: (c) => opened(c).length > 0 && !loose(c), actions: [lines.board] },
      ],
      nudge: () => [lines.idleCourts],
      done: (c) => c.id === 'stampede' && out(c),
    },
    {
      id: 'ride',
      goal: 'The four with saddles',
      region: ['courts', 'gym', 'front', 'back'],
      enter: 'done',
      beacon: (c) => (c.big === '' || c.big === 'saddles' ? stands[Math.min(3, c.players.length - 1)].at : null),
      quiet: true,
      arrive: stands.map(({ at, yaw }, k): Action => ({ vehicle: 'horse', at, yaw, tag: 'ride' + k })),
      big: theRide,
      beats: [...works, alive('line', drawUp), { id: 'afoot', when: (c) => c.big === '' && c.elapsed > 12 && c.inside('field'), actions: [{ goto: 'field' }] }],
      nudge: () => [lines.saddles],
      done: (c) => c.id === 'ride' && c.big === 'over',
    },
    {
      id: 'field',
      goal: 'Across the field',
      // Out here they are after the ride, or on foot if they would not get on. Nobody strolls past the stable by accident.
      enter: 'done',
      region: ['field', 'west', 'heights'],
      beacon: 'far',
      breath: 5,
      population: [
        { id: 'grounds', kind: 'stragglers', at: 'shed', count: 3 },
        { id: 'touchmen', kind: 'patrol', at: 'touch', count: [3, 4, 5, 5], units: ['spearman', 'levy', 'crossbowman'] },
      ],
      pressure: { limit: 8, rest: [14, 22], mix: hunt },
      beats: [
        ...works,
        alive('line', drawUp),
        { id: 'see', when: (c) => !over(c) && !!c.looks([-1290, 23.5, -28], 150), actions: [lines.line] },
        { id: 'chasers', when: (c) => c.elapsed > 0.5 && over(c) && mark(c, 'chasers'), actions: [{ spawn: { unit: 'levy', at: 'meadow', count: 6, group: 'chasers', contingent: 'orsola', pose: 'flee' } }, { spawn: { unit: 'knight', at: 'centre', count: 3, group: 'unhorsed', contingent: 'orsola' } }] },
        { id: 'loose', gap: 2, when: (c) => over(c) && !!c.near('near', 30), actions: [lines.loose] },
        { id: 'horses', gap: 4, when: (c) => !!c.near([-1186, 21.3, -10], 9), actions: [lines.horses] },
        { id: 'second', when: (c) => since(c, 'line/go') > 14 && !broken(c), actions: [{ send: ['cavalry', 'cavalry', 'cavalry'], from: 'meadow', contingent: 'orsola', horn: true }] },
      ],
      nudge: () => [lines.idleField],
      // Riders who have not caught anybody after a minute and a half are called back.
      done: (c) => c.id === 'field' && ((c.elapsed > 4 && broken(c) && !!c.near('far', 24)) || c.elapsed > 95),
    },
    {
      id: 'duel',
      goal: 'Unhorse their captain',
      enter: 'done',
      // He follows them into the hall, and only there she slows down.
      region: ['field', 'west', 'gym', 'courts', 'front', 'back'],
      beacon: () => null,
      quiet: true,
      breath: 4,
      arrive: [{ signal: 'captain/comes' }, lines.captain, { reward: 'ammo', at: 'centre' }, { reward: 'ammo', at: 'far' }, { reward: 'ammo', at: 'near' }, { reward: 'heal', at: 'shed' }],
      beats: [
        ...works,
        alive('captain', captain),
        { id: 'hint', when: (c) => c.elapsed > 28 && !beaten(c), actions: [lines.shy] },
      ],
      nudge: () => [lines.shy],
      done: (c) => c.id === 'duel' && c.elapsed > 3 && (beaten(c) || enough(c)),
    },
    {
      id: 'officers',
      goal: 'The war banner',
      region: ['blanco', 'heights'],
      beacon: (c) => (fallen(c) ? null : 'banner'),
      arrive: [{ weather: 'clear', hour: 17.2 }, { reward: 'ammo', at: 'touch' }, { reward: 'ammo', at: 'lawn' }, { reward: 'heal', at: 'lawn' }, { reward: 'ammo', at: 'siege' }, { reward: 'heal', at: 'siege' }, { reward: 'ammo', at: 'mess' }, ...house],
      population: [
        // A house full of officers, on every floor something else: nobody has to meet all of them.
        { id: 'colours', kind: 'guard', at: 'lawn', count: [3, 4, 5, 6], units: ['manAtArms', 'spearman', 'bearer'], contingent: 'household' },
        { id: 'readmen', kind: 'patrol', at: 'read', count: [3, 4, 5, 6], units: ['spearman', 'levy', 'crossbowman'] },
        { id: 'door', kind: 'guard', at: 'portal', count: [2, 2, 3, 4], units: ['spearman', 'manAtArms'], contingent: 'household' },
        { id: 'mounts', kind: 'horses', at: 'circle', count: [2, 2, 3, 4] },
      ],
      pressure: { limit: 6, rest: [28, 42], mix: officers },
      beats: [
        ...works,
        { id: 'see', when: (c) => !!c.looks([-1326.6, 37, 212.6], 130), actions: [lines.banner] },
        // While it stands they come back, and every time a little better dressed.
        { id: 'rally', when: (c) => c.elapsed > 75 && !fallen(c), actions: [{ send: ['knight', 'manAtArms', 'spearman', 'levy'], from: 'portal', contingent: 'household', horn: true }] },
      ],
      nudge: () => [lines.idleBanner],
      done: (c) => since(c, 'banner/down') > 4.5,
    },
    {
      id: 'ridge',
      goal: 'Up to Holland',
      // Every act may use these roads. Only the banner makes them the way home.
      enter: 'done',
      region: ['heights', 'blanco'],
      beacon: 'ridge',
      breath: 12,
      arrive: [{ weather: 'clear', hour: 18.2 }, { vehicle: 'horse', at: [-1274, 19.8, 183], yaw: 0.2, tag: 'bay' }, { reward: 'ammo', at: 'road' }, { reward: 'heal', at: 'freedom' }],
      population: [
        { id: 'roadmen', kind: 'stragglers', at: 'road', groups: 2, count: 3 },
        { id: 'camp', kind: 'camp', at: 'freedom', count: [5, 6, 7, 8], units: ['levy', 'priest', 'levy', 'spearman'], contingent: 'pilgrims' },
        { id: 'bendmen', kind: 'guard', at: 'bend', count: [2, 3, 3, 4], units: ['spearman', 'levy'] },
      ],
      cars: ['suburban'],
      pressure: { limit: 4, rest: [40, 60], mix: grooms },
      beats: [
        ...works,
        { id: 'stopped', when: (c) => c.elapsed > 0.6 && fallen(c), actions: [lines.down] },
        { id: 'up', gap: 4, when: () => true, actions: [lines.up] },
        { id: 'riders', when: (c) => !!c.near('road', 34), actions: [{ send: ['cavalry', 'cavalry'], from: 'touch', contingent: 'orsola', horn: true }] },
        { id: 'top', when: (c) => !!c.near('ridge', 34) && (calm(c), true), actions: [{ director: false }] },
      ],
      nudge: () => [lines.idleRidge],
      done: (c) => c.id === 'ridge' && c.inside('ridge'),
    },
    {
      id: 'last',
      // One second between the last step and the ending, so that nobody dies while it plays.
      enter: 'done',
      region: ['ridge'],
      beacon: () => null,
      quiet: true,
      arrive: [{ director: false }],
      beats: [alive('peace', (c) => peace(c, areas.ridge.center, 40))],
      done: (c) => c.id === 'last' && c.elapsed > 0.8,
    },
  ],
} satisfies Mission;
