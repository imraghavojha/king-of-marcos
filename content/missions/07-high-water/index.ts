import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { across, areas, BANK, dam as wall, ladders, look, PIN, start, starts, wedges } from './places.ts';
import { bed, column, head, turned } from './bed.ts';
import { both, broken, calm, closed, dam, next, out, over } from './dam.ts';
import { course } from './course.ts';
import './bands.ts';
import { big, moment, pointer } from './moment.ts';
import { life, people, things } from './life.ts';
import { since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// The army drained a river to march in it. All of it is behind the road bridge. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: the men in the bed and the dam live in every act. */
const always: Beat = { id: 'river', when: (c) => (moment(c), dam(c), bed(c), life(c), false), actions: [] };

const wet: Encounter[] = [
  { id: 'pickets', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy'] },
  { id: 'carriers', contingent: 'guild', units: ['engineer', 'levy', 'manAtArms', 'levy'] },
  { id: 'bolts', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'crossbowman'], plan: 'bank' },
  { id: 'hooks', contingent: 'redBoar', units: ['hookman', 'manAtArms', 'levy'] },
  { id: 'devout', contingent: 'pilgrims', units: ['penitent', 'levy', 'penitent'] },
];
const alarm: Encounter[] = [
  ...wet.slice(1),
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'fire', contingent: 'guild', units: ['firePot', 'manAtArms', 'levy', 'levy'] },
  { id: 'braces', contingent: 'guild', units: ['engineer', 'engineer', 'manAtArms', 'sapper'] },
];
/** Whoever has run out to the east is led back along University Drive. A straight line would go through the arena. */
const back = (c: C) => { const up = c.players.filter((p) => p.health > 0); return up.length && up.every((p) => p.position[0] > 572) ? areas.eastRoad.center : null; };
const atDam = (c: C) => !!c.near('crown', 14) || !!c.near('foot', 7) || wedges.some((_, k) => c.work('wedge' + k) > 0 || out(c, k));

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
  course,
  // The old crossing stood where they march now.
  heroSets: { 'river-center': { 'span-1': false, 'span-2': false, 'span-3': false, ramps: false } },
  objectives: [],
  setup: [
    // First, so that the men in the bed are soldiers 0 to 299. Both the hook and the stage count on it.
    ...column,
    // And then those with something else to do, for the same reason.
    ...people,
    { weather: 'storm', hour: 17.5 },
    { flood: closed },
    { setProp: 'pin', active: false },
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
    // Bare wood as thick as a leg, in the mud. It can only be worked once somebody stands there and everybody sees it.
    { id: 'pin', at: PIN, via: 'use' as const, radius: 2, work: 5, actions: [cue('pin/out')] },
    ...things,
  ],
  acts: [
    {
      id: 'rain',
      goal: 'The drum',
      region: ['lawn'],
      beacon: (c) => back(c) ?? areas.edge.center,
      quiet: true,
      arrive: [cue('film/turtle'), cue('storm/gutters')],
      population: [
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
      region: ['park', 'lawn', 'damhead'],
      beacon: (c) => back(c) ?? areas.crown.center,
      population: [
        { id: 'east', kind: 'camp', at: areas.campEast.center, count: [3, 4, 5, 6], contingent: 'guild', units: ['manAtArms', 'levy', 'engineer', 'levy'] },
        { id: 'under', kind: 'stragglers', at: areas.tablesEast.center, count: 3, contingent: 'pilgrims' },
        { id: 'picnic', kind: 'camp', at: areas.tablesWest.center, count: [4, 5, 6, 7], contingent: 'redBoar', units: ['crossbowman', 'levy', 'pavise', 'levy'] },
        // At the edge of the west bank, and with two or more players at the edge of the east one as well.
        { id: 'boltsWest', kind: 'guard', at: areas.boltsWest.center, count: 3, contingent: 'redBoar', units: ['pavise', 'crossbowman', 'crossbowman'] },
        { id: 'boltsEast', kind: 'guard', at: areas.boltsEast.center, count: [0, 3, 3, 3], contingent: 'redBoar', units: ['pavise', 'crossbowman', 'crossbowman'] },
        { id: 'west', kind: 'camp', at: areas.campWest.center, count: [5, 6, 7, 9], units: ['bearer', 'levy', 'manAtArms', 'levy', 'spearman'], contingent: 'pilgrims' },
        { id: 'horses', kind: 'horses', at: areas.univ.center, count: [2, 2, 3, 4], contingent: 'orsola' },
        { id: 'south', kind: 'guard', at: areas.lowerBridge.center, count: [2, 3, 3, 4], units: ['crossbowman', 'manAtArms'], contingent: 'redBoar' },
        { id: 'upper', kind: 'guard', at: areas.upperBridge.center, count: [1, 2, 2, 3], units: ['hookman', 'levy'], contingent: 'redBoar' },
        { id: 'courts', kind: 'camp', at: areas.courts.center, count: [6, 7, 9, 10], units: ['sergeant', 'levy', 'manAtArms', 'levy', 'spearman', 'levy'], contingent: 'pilgrims' },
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
        // Seen on the bank. A company comes up the big stairs behind its cloth, and somebody on the other side winds a crossbow.
        { id: 'cloth', when: (c) => c.elapsed > 22 && (c.seen || c.noise > 30) && !turned(c), actions: [{ send: ['bearer', 'manAtArms', 'spearman', 'levy', 'manAtArms', 'levy', 'spearman'], from: 'stairs', contingent: 'pilgrims', plan: 'cloth' }] },
        { id: 'cloth2', when: (c) => c.players.length > 3 && c.elapsed > 40 && (c.seen || c.noise > 30) && !turned(c), actions: [{ send: ['bearer', 'manAtArms', 'levy', 'spearman', 'levy'], from: 'campWest', contingent: 'guild', plan: 'cloth' }] },
        // They wake where they stand. Otherwise they would go and look what the noise was, and be on the wrong bank.
        ...(['boltsWest', 'boltsEast'] as const).map((band): Beat => ({ id: band, gap: 0, when: (c) => !!c.near(band, 56) && (c.elapsed > 9 || c.seen), actions: [{ band, plan: 'bank', goal: 'hold' }, { group: band, pose: 'join' }] })),
        { id: 'arms', gap: 2, when: (c) => c.counters.crush !== undefined, actions: [cue('bed/crush'), lines.crush] },
      ],
      nudge: () => [lines.idleBed],
      done: atDam,
    },
    {
      id: 'dam',
      goal: 'Let it go',
      // Begins at the dam, or with a wedge. Then all of it is theirs, so nobody is sent on for walking about.
      enter: 'done',
      region: ['damhead', 'lawn', 'park'],
      beacon: (c) => back(c) ?? next(c),
      population: [{ id: 'road', kind: 'patrol', at: areas.roadWest.center, count: [3, 4, 5, 6], units: ['sergeant', 'spearman', 'manAtArms'] }],
      pressure: { limit: 9, rest: [16, 26], mix: alarm },
      beats: [
        always,
        { id: 'wedges', when: (c) => c.elapsed > 1 && !both(c), actions: [lines.wedge] },
        { id: 'first', when: (c) => since(c, 'dam/first') > 1.2 && !both(c), actions: [lines.first] },
        { id: 'turned', when: (c) => since(c, 'dam/first') > 5 && !both(c), actions: [lines.turned, { send: ['cavalry', 'cavalry'], from: 'univ', contingent: 'orsola' }] },
        { id: 'braces', when: (c) => since(c, 'dam/first') > 14 && !both(c), actions: [{ send: ['engineer', 'manAtArms', 'spearman', 'engineer'], from: 'farEast', contingent: 'guild', group: 'crew', plan: 'wedge' }, lines.crew] },
        // One player has one hammer to look for. Two have one from each end of the road, three have riders between the banks as well.
        { id: 'braces2', when: (c) => c.players.length > 1 && since(c, 'dam/first') > 22 && !both(c), actions: [{ send: ['engineer', 'manAtArms', 'spearman'], from: 'univ', contingent: 'guild', group: 'crew', plan: 'wedge' }] },
        { id: 'between', when: (c) => c.players.length > 2 && since(c, 'dam/first') > 18 && !both(c), actions: [{ send: ['cavalry', 'cavalry', 'cavalry'], from: 'campEast', contingent: 'orsola', horn: true }] },
        { id: 'climbers', when: (c) => since(c, 'dam/first') > 0 && head(c) < 16 && !both(c), actions: [{ send: ['climber', 'climber', 'climber'], from: 'campWest', contingent: 'guild' }, cue('bed/near')] },
        { id: 'both', when: (c) => since(c, 'dam/first') > 34 && !both(c), actions: [{ send: ['levy', 'spearman', 'levy', 'penitent'], from: 'univ' }, { send: ['cavalry', 'cavalry'], from: 'farEast', contingent: 'orsola', horn: true }] },
      ],
      nudge: () => [lines.idleDam],
      done: (c) => c.id === 'dam' && both(c),
    },
    {
      id: 'water',
      goal: 'The last pin',
      // It begins when both ends are loose, and never by walking somewhere. Its big moment waits in the mud.
      enter: 'done',
      region: ['damhead', 'lawn', 'park'],
      beacon: (c) => (c.big === '' || c.big === 'pin' ? back(c) : null) ?? pointer(c),
      quiet: true,
      arrive: [{ person: 'ranger', to: across(BANK + 2.4, -42, 3), pace: 'run' }],
      big,
      beats: [
        always,
        { id: 'second', when: (c) => c.elapsed > 1 && c.big === '', actions: [lines.second] },
        { id: 'pin', gap: 3, when: (c) => c.big === '' && c.elapsed > 6, actions: [lines.pin] },
        { id: 'run', when: (c) => c.big === 'run', actions: [lines.run] },
        { id: 'hand', when: (c) => c.big === 'bridge' && c.players.some((p) => p.stunt?.kind === 'held'), actions: [lines.hand] },
      ],
      nudge: (c) => (c.big === '' ? [lines.idlePin] : undefined),
      done: over,
    },
    {
      id: 'after',
      // It begins when the water has gone by, wherever anybody is. Never by walking somewhere.
      enter: 'done',
      region: ['lawn', 'park'],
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
