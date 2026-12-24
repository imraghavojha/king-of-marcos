import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { areas, start, starts } from './places.ts';
import { banner, broken, calm, charge, drawUp, fallen, gates, herd, loose, opened, out, over, peace, regroup } from './works.ts';
import { mark, since } from '../06-home-court/host.ts';
import { course, ride, stands, theRide } from './ride.ts';
import { lines } from './lines.ts';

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
const officers: Encounter[] = [
  { id: 'staff', contingent: 'household', units: ['knight', 'manAtArms', 'crossbowman', 'levy'] },
  { id: 'porch', contingent: 'household', units: ['duelist', 'manAtArms', 'manAtArms'] },
  { id: 'guard', contingent: 'orsola', units: ['spearman', 'spearman', 'crossbowman', 'dog'] },
  ...chase,
];

const works: Beat[] = [alive('gates', gates), alive('herd', herd), alive('charge', charge), alive('banner', banner), alive('regroup', regroup), alive('ride', ride)];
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
  heroSets: { 'landmark-rec': { cavalry: true } },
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
    { id: 'board', at: 'board', via: 'shot', radius: 1.3, actions: [] },
    { id: 'rope', at: [-1286, 22.8, 206], via: 'use', radius: 2.6, work: 2.4, actions: [cue('rope/cut')] },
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
      id: 'stampede',
      goal: 'Let them go',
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
      beats: [...works, { id: 'afoot', when: (c) => c.big === '' && c.inside('field'), actions: [{ goto: 'field' }] }],
      nudge: () => [lines.saddles],
      done: (c) => c.id === 'ride' && c.big === 'over',
    },
    {
      id: 'field',
      goal: 'Across the field',
      region: ['field', 'west', 'heights'],
      beacon: (c) => (over(c) || broken(c) ? 'touch' : 'far'),
      breath: 5,
      population: [
        { id: 'grounds', kind: 'stragglers', at: 'shed', count: 3 },
        { id: 'touchmen', kind: 'patrol', at: 'touch', count: [3, 4, 5, 5], units: ['spearman', 'levy', 'crossbowman'] },
      ],
      pressure: { limit: 9, rest: [20, 30], mix: chase },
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
      done: (c) => c.id === 'field' && c.elapsed > 3 && broken(c),
    },
    {
      id: 'officers',
      goal: 'The war banner',
      region: ['blanco', 'heights'],
      beacon: (c) => (fallen(c) ? null : 'banner'),
      arrive: [{ weather: 'clear', hour: 17.2 }],
      population: [
        { id: 'colours', kind: 'guard', at: 'lawn', count: [4, 5, 6, 8], units: ['knight', 'manAtArms', 'bearer', 'spearman'], contingent: 'household' },
        { id: 'council', kind: 'camp', at: [-1291, 21.6, 199], count: [5, 6, 7, 9], units: ['knight', 'sergeant', 'priest', 'levy'], contingent: 'household' },
        { id: 'readmen', kind: 'patrol', at: 'read', count: [4, 5, 6, 7], units: ['spearman', 'levy', 'crossbowman'] },
        { id: 'wing', kind: 'guard', at: 'wing', count: [2, 3, 4, 4], units: ['crossbowman', 'pavise'], contingent: 'household' },
        { id: 'deckmen', kind: 'patrol', at: 'deck', count: [3, 4, 4, 5], units: ['manAtArms', 'levy', 'dog'] },
        { id: 'door', kind: 'guard', at: 'portal', count: [2, 2, 3, 4], units: ['spearman', 'manAtArms'], contingent: 'household' },
        { id: 'mounts', kind: 'horses', at: 'circle', count: [2, 2, 3, 4] },
      ],
      pressure: { limit: 10, rest: [16, 26], mix: officers },
      beats: [
        ...works,
        { id: 'see', when: (c) => !!c.looks([-1286, 30, 206], 130), actions: [lines.banner] },
        // While it stands they come back, and every time a little better dressed.
        { id: 'rally', when: (c) => c.elapsed > 26 && !fallen(c), actions: [{ send: ['knight', 'manAtArms', 'spearman', 'levy'], from: 'portal', contingent: 'household', horn: true }] },
        { id: 'rally2', when: (c) => c.elapsed > 62 && !fallen(c), actions: [{ send: ['cavalry', 'cavalry', 'knight'], from: 'deck', contingent: 'orsola', horn: true }] },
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
        { id: 'bendmen', kind: 'guard', at: 'bend', count: [3, 4, 5, 6], units: ['spearman', 'crossbowman', 'levy'] },
      ],
      cars: ['suburban'],
      pressure: { limit: 8, rest: [16, 26], mix: chase },
      beats: [
        ...works,
        { id: 'stopped', when: (c) => c.elapsed > 0.6 && fallen(c), actions: [lines.down] },
        { id: 'up', gap: 4, when: () => true, actions: [lines.up] },
        { id: 'riders', when: (c) => !!c.near('road', 34), actions: [{ send: ['cavalry', 'cavalry', 'cavalry'], from: 'touch', contingent: 'orsola', horn: true }] },
        { id: 'late', when: (c) => !!c.near('bend', 26), actions: [{ send: ['cavalry', 'cavalry'], from: 'freedom', contingent: 'orsola' }] },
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
