import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { areas, dam as wall, ladders, look, start, starts, wedges } from './places.ts';
import { bed, column, head, turned } from './bed.ts';
import { broken, calm, closed, dam, gone, next, out, over } from './dam.ts';
import { since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// The army drained a river to march in it. All of it is behind the road bridge. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: the men in the bed and the dam live in every act. */
const always: Beat = { id: 'river', when: (c) => (dam(c), bed(c), false), actions: [] };

const wet: Encounter[] = [
  { id: 'pickets', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy'] },
  { id: 'carriers', contingent: 'guild', units: ['engineer', 'levy', 'manAtArms', 'levy'] },
  { id: 'bolts', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy'] },
  { id: 'hooks', contingent: 'redBoar', units: ['hookman', 'manAtArms', 'levy'] },
  { id: 'devout', contingent: 'pilgrims', units: ['penitent', 'levy', 'penitent'] },
];
const alarm: Encounter[] = [
  ...wet.slice(1),
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'fire', contingent: 'guild', units: ['firePot', 'manAtArms', 'levy', 'levy'] },
  { id: 'braces', contingent: 'guild', units: ['engineer', 'engineer', 'manAtArms', 'sapper'] },
];
const atDam = (c: C) => !!c.near('crown', 14) || !!c.near('foot', 7) || [0, 1, 2].some((k) => c.work('wedge' + k) > 0 || out(c, k));

export default {
  id: '07-high-water',
  day: 5,
  contingent: 'guild',
  start,
  starts,
  yaw: look,
  areas,
  structures: [wall],
  ladders,
  // The old crossing stood where they march now.
  heroSets: { 'river-center': { 'span-1': false, 'span-2': false, 'span-3': false, ramps: false } },
  objectives: [],
  setup: [
    // First, so that the men in the bed are soldiers 0 to 299. Both the hook and the stage count on it.
    ...column,
    { weather: 'storm', hour: 17.5 },
    { flood: closed },
    { person: 'ranger', kind: 'neighbour', at: 'hire' },
    { vehicle: 'pickup', at: [470, -37.8, 246], yaw: 0.9, tag: 'truck' },
    { reward: 'heal', at: 'hire' },
    { reward: 'ammo', at: 'tablesEast' },
    { reward: 'ammo', at: 'tablesWest' },
    { reward: 'heal', at: 'stage' },
    { reward: 'heal', at: 'campWest' },
    { reward: 'dynamite', at: 'campEast' },
    { reward: 'ammo', at: [470, -40.4, 33] },
    { reward: 'heal', at: [458, -40.4, 33] },
  ],
  props: [
    // Not a target. It says that the dam stands. See solid.ts in mission 6.
    { id: 'dam', at: [464.2, -46, 44.6] as [number, number, number], via: 'shot' as const, radius: 0.001, repeat: true, actions: [] },
    ...wedges.map((at, k) => ({ id: 'wedge' + k, at, via: 'use' as const, radius: 3.4, work: 8, actions: [cue('wedge/out')] })),
  ],
  acts: [
    {
      id: 'rain',
      goal: 'The drum',
      region: ['lawn'],
      beacon: 'edge',
      quiet: true,
      arrive: [cue('film/turtle'), cue('storm/gutters')],
      population: [
        { id: 'shed', kind: 'looters', at: areas.yard.center, count: [2, 3, 3, 4], units: ['looter', 'levy', 'looter'], contingent: 'redBoar' },
        { id: 'supper', kind: 'camp', at: areas.breezeway.center, count: [4, 5, 6, 7], contingent: 'pilgrims' },
        { id: 'hutmen', kind: 'stragglers', at: areas.hut.center, count: 3, contingent: 'pilgrims' },
        { id: 'round', kind: 'patrol', at: areas.oaks.center, count: [3, 4, 4, 5], contingent: 'guild', units: ['sergeant', 'manAtArms', 'levy'] },
        { id: 'sleepers', kind: 'camp', at: areas.stage.center, count: [4, 5, 6, 7], contingent: 'pilgrims' },
      ],
      pressure: { limit: 7, rest: [25, 40], mix: wet },
      beats: [
        always,
        { id: 'who', when: (c) => c.elapsed > 15, actions: [lines.drum] },
        { id: 'awake', when: (c) => c.elapsed > 16 && (c.seen || c.noise > 20 || c.elapsed > 80 || !c.near(start, 48)), actions: [{ director: true }] },
        { id: 'ranger', gap: 2, when: (c) => !!c.near('hire', 6), actions: [lines.ranger] },
        { id: 'ranger2', gap: 4, when: (c) => !!c.near('hire', 6), actions: [lines.ranger2] },
      ],
      nudge: () => [lines.idleRain],
      done: (c) => c.id === 'rain' && !!c.near('edge', 9),
    },
    {
      id: 'bed',
      goal: 'The road bridge',
      region: ['park'],
      beacon: 'crown',
      population: [
        { id: 'east', kind: 'camp', at: areas.campEast.center, count: [5, 6, 8, 9], contingent: 'guild', units: ['engineer', 'levy', 'manAtArms', 'levy'] },
        { id: 'under', kind: 'stragglers', at: areas.tablesEast.center, count: 3, contingent: 'pilgrims' },
        { id: 'picnic', kind: 'camp', at: areas.tablesWest.center, count: [4, 5, 6, 7], contingent: 'redBoar', units: ['crossbowman', 'levy', 'pavise', 'levy'] },
        { id: 'west', kind: 'camp', at: areas.campWest.center, count: [5, 6, 7, 9], contingent: 'pilgrims' },
        { id: 'horses', kind: 'horses', at: areas.univ.center, count: [2, 2, 3, 4], contingent: 'orsola' },
        { id: 'south', kind: 'guard', at: areas.lowerBridge.center, count: [2, 3, 3, 4], units: ['crossbowman', 'manAtArms'], contingent: 'redBoar' },
        { id: 'upper', kind: 'guard', at: areas.upperBridge.center, count: [1, 2, 2, 3], units: ['hookman', 'levy'], contingent: 'redBoar' },
        { id: 'courts', kind: 'camp', at: areas.courts.center, count: [6, 7, 9, 10], contingent: 'pilgrims' },
        { id: 'lawnmen', kind: 'patrol', at: areas.westLawn.center, count: [3, 4, 5, 6] },
        { id: 'crew', kind: 'guard', at: [464, -40.45, 40.4], count: [3, 4, 5, 6], units: ['engineer', 'manAtArms', 'engineer'], pose: 'work', contingent: 'guild' },
        { id: 'gate', kind: 'guard', at: areas.roadEast.center, count: [3, 4, 5, 6], units: ['spearman', 'manAtArms', 'levy'] },
      ],
      pressure: { limit: 9, rest: [25, 38], mix: wet },
      beats: [
        always,
        { id: 'where', when: (c) => !!c.near('edge', 16) || !!c.near('upperBridge', 9), actions: [lines.where] },
        { id: 'many', gap: 3, when: (c) => c.elapsed > 3 && !turned(c) && !!c.near('edge', 16) && c.counters.crush === undefined, actions: [lines.many] },
        { id: 'bridge', gap: 5, when: (c) => c.elapsed > 11, actions: [lines.bridge] },
        { id: 'arms', gap: 2, when: (c) => c.counters.crush !== undefined, actions: [cue('bed/crush'), lines.crush] },
      ],
      nudge: () => [lines.idleBed],
      done: atDam,
    },
    {
      id: 'dam',
      goal: 'Let it go',
      region: ['damhead', 'lawn'],
      beacon: (c) => (gone(c) ? null : next(c)),
      population: [{ id: 'road', kind: 'patrol', at: areas.roadWest.center, count: [3, 4, 5, 6], units: ['sergeant', 'spearman', 'manAtArms'] }],
      pressure: { limit: 9, rest: [16, 26], mix: alarm },
      beats: [
        always,
        { id: 'wedges', when: (c) => c.elapsed > 1 && !gone(c), actions: [lines.wedge] },
        { id: 'first', when: (c) => since(c, 'dam/first') > 1.2 && !gone(c), actions: [lines.first] },
        { id: 'turned', when: (c) => since(c, 'dam/first') > 5 && !gone(c), actions: [lines.turned, { send: ['cavalry', 'cavalry'], from: 'univ', contingent: 'orsola' }] },
        { id: 'braces', when: (c) => since(c, 'dam/first') > 14 && !gone(c), actions: [{ send: ['engineer', 'manAtArms', 'levy', 'engineer'], from: 'farEast', contingent: 'guild', group: 'crew' }] },
        { id: 'climbers', when: (c) => since(c, 'dam/first') > 0 && head(c) < 16 && !gone(c), actions: [{ send: ['climber', 'climber', 'climber'], from: 'campWest', contingent: 'guild' }, cue('bed/near')] },
        { id: 'both', when: (c) => since(c, 'dam/first') > 34 && !gone(c), actions: [{ send: ['levy', 'spearman', 'levy', 'penitent'], from: 'univ' }, { send: ['cavalry', 'cavalry'], from: 'farEast', contingent: 'orsola', horn: true }] },
        { id: 'second', when: (c) => since(c, 'dam/second') > 1 && !gone(c), actions: [lines.second] },
      ],
      nudge: () => [lines.idleDam],
      done: (c) => since(c, 'wave/over') > 1.5,
    },
    {
      id: 'after',
      // It begins when the water has gone by, wherever anybody is. Never by walking somewhere.
      region: ['lawn'],
      beacon: () => null,
      quiet: true,
      breath: 40,
      arrive: [{ director: false }, { alert: false }, { weather: 'overcast', hour: 17.56 }, cue('storm/eases'), cue('rope/bank')],
      beats: [
        always,
        { id: 'calm', when: (c) => (calm(c), false), actions: [] },
        { id: 'quiet', when: (c) => c.elapsed > 3, actions: [cue('river/sound')] },
        { id: 'all', when: (c) => c.elapsed > 6, actions: [lines.boot] },
      ],
      done: (c) => c.id === 'after' && over(c) && broken(c) && c.elapsed > 10,
    },
  ],
} satisfies Mission;
