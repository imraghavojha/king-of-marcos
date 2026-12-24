import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { areas, busYaw, CART, groups, ids, start, starts, structures } from './places.ts';
import { ahead, away, board, called, calm, coach, door, off, upstairs, downstairs, everybody, people, queued, ride, volley } from './crowd.ts';
import { aboard, bridge, course, down, edge, rolled, rolling, tower, LADDERS, WALL } from './bridge.ts';
import { mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { drive, gawk, jolt } from './home.ts';
import { life, lifeProps, lifeSetup } from './life.ts';
import { aside, turnProps, turnSetup } from './turn.ts';
import { says } from './voice.ts';

// Eighteen people, one bus, and a siege tower. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });

/** In the halls nobody sees where a bolt comes from. So nobody is sent there who shoots from far away; those who stand there have been there before. */
const inside: Encounter[] = [
  { id: 'cartmen', contingent: 'redBoar', units: ['looter', 'looter', 'levy'] },
  { id: 'hooks', contingent: 'redBoar', units: ['hookman', 'looter', 'levy'] },
  { id: 'searchers', contingent: 'pilgrims', units: ['levy', 'manAtArms', 'levy', 'spearman'] },
];
const looting: Encounter[] = [
  { id: 'cartmen', contingent: 'redBoar', units: ['looter', 'looter', 'crossbowman'] },
  { id: 'hooks', contingent: 'redBoar', units: ['hookman', 'netter', 'looter'] },
  { id: 'wet', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy', 'penitent'] },
];
const works: Encounter[] = [
  { id: 'crewmen', contingent: 'guild', units: ['engineer', 'manAtArms', 'climber'] },
  { id: 'fuses', contingent: 'guild', units: ['sapper', 'manAtArms', 'climber', 'engineer'] },
  { id: 'cover', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy'] },
  ...looting,
];
const chase: Encounter[] = [
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry', 'cavalry'] },
  { id: 'road', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy', 'manAtArms', 'levy'] },
];

/** Whoever is still inside, the nearest first. Then the bus. */
const next = (c: C) => {
  const me = c.players.find((p) => p.health > 0)?.position ?? start;
  const left = ids.filter((id) => !called(c, id)).map((id) => c.person(id)?.position ?? groups[id].way[0]);
  left.sort((a, b) => Math.hypot(a[0] - me[0], a[1] - me[1], a[2] - me[2]) - Math.hypot(b[0] - me[0], b[1] - me[1], b[2] - me[2]));
  const at = left[0] ?? coach(c)?.position ?? areas.bus.center;
  return at[1] > 23 ? upstairs(c, at) : at;
};
/** Somebody is at the wheel, it moves, somebody on foot is really there. */
const driven = (c: C) => !!coach(c)?.occupants.length, rolls = (c: C) => Math.abs(coach(c)?.speed ?? 0) > 2;
const here = (c: C, most: number) => { const bus = coach(c); return !!bus && c.players.some((p) => p.health > 0 && away(p.position, bus.position) < most); };
const towerParts = [
  alive('people', people),
  alive('volley', volley),
  alive('tower', tower),
  // It comes whatever they do, and it takes a minute and a half. Both acts have these, and each thing happens once.
  { id: 'rolls', when: (c: C) => c.elapsed > (c.id === 'queue' ? 24 : 0) && mark(c, 'rolls'), actions: [{ piece: 'roller', do: 'start' }, cue('tower/creak')] },
  { id: 'crew', when: (c: C) => c.piece('roller') > 38 && mark(c, 'crew'), actions: [{ send: ['engineer', 'manAtArms', 'manAtArms', 'sapper'], from: 'driveNorth', group: 'crew' }] },
] satisfies Beat[];

export default {
  id: '13-bus-loop',
  day: 12,
  contingent: 'guild',
  start,
  starts,
  yaw: 1.5,
  areas,
  structures,
  // The army's things on the plaza where it begins: a hitching rail, a trough, a cart, a cold cooking spot.
  heroSets: { 'west-elliott-b': { occupied: true } },
  course: { ...course, pieces: [...course.pieces!, jolt] },
  weapons: ['battleRifle', 'doubleBarrel', 'knife'],
  objectives: [],
  setup: [
    { weather: 'storm', hour: 16.3 },
    { vehicle: 'bus', at: 'bus', yaw: busYaw, tag: 'coach' },
    ...ids.map((id): Action => ({ person: id, kind: 'student', at: groups[id].way[0] })),
    { setProp: 'eye', active: false }, ...LADDERS.map(({ id }) => ({ setProp: id, active: false })),
    { reward: 'heal', at: 'desk' },
    { reward: 'ammo', at: 'georgys' },
    { reward: 'ammo', at: 'dock' },
    { reward: 'heal', at: 'games' },
    { reward: 'grenadeLauncher', at: 'launcher' },
    { reward: 'ammo', at: 'lowDeck' },
    ...lifeSetup, ...turnSetup,
  ],
  // The only iron eye that will hold the cable is on their side.
  props: [
    { id: 'eye', at: aboard(0, 13.1, 2.1), via: 'use', radius: 2.8, work: 1.3, actions: [cue('hook/on')] },
    // Whoever puts a shoulder to it is rid of that ladder, and of everybody on it.
    ...LADDERS.map(({ id, a }) => ({ id, at: edge(a, -0.6), via: 'use' as const, radius: 2, work: 0.7, actions: [cue(id + '/topple')] })),
    ...lifeProps, ...turnProps,
  ],
  acts: [
    {
      id: 'rain',
      goal: 'The bus horn',
      // Time to look. The director wakes when somebody has been seen, was loud, or has got going.
      quiet: true,
      region: ['mall', 'south', 'centre', 'under', 'back'],
      beacon: 'bus',
      arrive: [cue('film/rain'), cue('bus/horn')],
      population: [
        { id: 'fire', kind: 'camp', at: 'porch', count: [5, 6, 8, 9], units: ['levy', 'spearman', 'levy', 'priest'], contingent: 'pilgrims' },
        { id: 'mall', kind: 'patrol', at: 'mallMid', count: [3, 4, 5, 6], contingent: 'pilgrims' },
        { id: 'west', kind: 'patrol', at: 'mallWest', count: [3, 4, 4, 5], contingent: 'redBoar', units: ['sergeant', 'crossbowman', 'levy'] },
        { id: 'bows', kind: 'guard', at: 'gallery', count: [2, 2, 3, 4], units: ['crossbowman'], contingent: 'redBoar' },
        { id: 'shop', kind: 'looters', at: 'shop', count: [3, 3, 4, 5], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'market', kind: 'looters', at: 'market', count: [2, 3, 4, 4], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'kitchen', kind: 'camp', at: 'food', count: [4, 5, 6, 7], contingent: 'redBoar', units: ['levy', 'looter', 'levy', 'crossbowman'] },
        { id: 'booths', kind: 'stragglers', at: 'georgys', groups: 2, contingent: 'pilgrims' },
        { id: 'hall', kind: 'guard', at: 'desk', count: [2, 3, 3, 4], units: ['manAtArms', 'spearman'] },
        { id: 'bowlmen', kind: 'camp', at: 'bowl', count: [3, 4, 5, 6], contingent: 'pilgrims' },
        { id: 'landing', kind: 'guard', at: [-545.7, 14.27, 12], count: [2, 2, 3, 3], units: ['spearman', 'levy'] },
        { id: 'papers', kind: 'looters', at: 'offices', count: [2, 2, 3, 3], units: ['looter', 'levy'], contingent: 'redBoar' },
        { id: 'dance', kind: 'camp', at: 'grand', count: [5, 6, 7, 9], contingent: 'pilgrims' },
      ],
      pressure: { limit: 6, rest: [26, 40], mix: inside, goals: ['kill', 'cut'], mobs: false },
      beats: [
        // Not a beat that comes true: each of those tells the engine that somebody is getting on, and whoever is lost would never get his hint.
        alive('again', (c) => { const n = Math.floor((c.elapsed + 2) / 21); if (n > (c.counters.horns ?? 0)) { c.counters.horns = n; c.act(cue('bus/horn')); } }),
        says('who', (c) => c.elapsed > 14, lines.horn),
        {
          id: 'awake',
          when: (c) => c.elapsed > 16 && (c.seen || c.noise > 20 || c.elapsed > 75),
          actions: [{ director: true }],
        },
        says('candles', (c) => c.remaining('shop') > 0 && !!c.looks([CART[0], CART[1] + 0.9, CART[2]], 16), lines.looters),
        alive('people', people),
        alive('tower', tower),
        alive('life', life),
      ],
      nudge: () => [lines.idleRain, cue('bus/horn')],
      done: (c) => !!c.near('bus', 16),
    },
    {
      id: 'queue',
      goal: 'Fetch them',
      // Not the Mall: nobody has to go back there, and its people would fill up the queue's act.
      region: ['loop', 'garage', 'jackson', 'centre', 'under', 'back'],
      beacon: (c) => aside(c) ?? next(c),
      arrive: [cue('bus/lamps')],
      population: [
        { id: 'archers', kind: 'guard', at: 'driveNorth', count: [2, 3, 4, 5], units: ['crossbowman', 'pavise'], contingent: 'redBoar' },
        { id: 'ramp', kind: 'guard', at: 'rampDeck', count: [2, 3, 4, 4], units: ['manAtArms', 'crossbowman'] },
        { id: 'under', kind: 'patrol', at: 'lowDeck', count: [3, 4, 5, 5], units: ['engineer', 'manAtArms', 'levy'] },
        { id: 'deckmen', kind: 'guard', at: 'topDeck', count: [2, 2, 3, 4], units: ['climber', 'levy'] },
        { id: 'lobbymen', kind: 'looters', at: 'games', count: [3, 3, 4, 5], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'pickets', kind: 'guard', at: 'driveWest', count: [4, 5, 6, 8], units: ['manAtArms', 'levy', 'levy'] },
        { id: 'street', kind: 'patrol', at: 'matthews', count: [3, 4, 5, 6], contingent: 'pilgrims' },
      ],
      // Half of it is under the garage's roof, but nothing there has a door one could be shut in by.
      pressure: { limit: 6, rest: [26, 38], mix: works, goals: ['kill', 'hold', 'cut'], answers: ['roof', 'blast', 'far', 'still', 'run', 'officer', 'wheels'], mobs: false },
      beats: [
        ...towerParts,
        alive('life', life),
        // Both only to somebody who has just come and has found nobody yet. Otherwise the first is not true and the second is late.
        says('zero', (c) => c.elapsed < 20 && !!c.near('bus', 16) && !ids.some((id) => called(c, id)), lines.driver1),
        says('where', (c) => c.elapsed > 3 && c.elapsed < 40 && !!c.near('bus', 24) && !ids.some((id) => called(c, id)), lines.driver2),
        says('where/two', (c) => c.elapsed > 3 && !!c.near('bus', 24) && called(c, 'ballroom') && !called(c, 'jackson') && !called(c, 'deck') && c.counters['line/ballroom'] === undefined, lines.driver3),
        says('what', (c) => {
          const t = rolling(c.piece('roller'));
          return c.piece('roller') > 0 && !rolled(c) && !!c.looks([t[0], t[1] + 13, t[2]], 150);
        }, lines.tower),
      ],
      // About the tower, so only while it is still on its way, and only once.
      nudge: (c) => [...(!rolled(c) && c.piece('roller') > 0 && mark(c, 'idle/queue') ? [lines.idleQueue] : []), cue('bus/horn')],
      done: everybody,
    },
    {
      id: 'tower',
      goal: 'Up on the garage',
      region: ['deckEdge'],
      // First the lit stair at the corner, then the edge, then their side of the bridge, and back.
      beacon: (c) => (['street', 'comes', 'rams', 'falls', 'look back'].includes(c.big) ? null : c.big === 'across' ? aboard(0, 12, 1) : c.big ? 'deckEdge' : upstairs(c, WALL)),
      // Dusk. What is left of the day is a strip behind the tower.
      arrive: [{ weather: 'storm', hour: 16.9 }, { reward: 'ammo', at: 'queue' }, { reward: 'heal', at: 'queue' }, { reward: 'ammo', at: 'launcher' }, { person: 'lee', kind: 'student', at: [-617, 24.91, -36] },],
      quiet: true,
      beats: [...towerParts, alive('life', life), says('full', (c) => c.elapsed > 0.5 && c.big === '', lines.full, 5)],
      big: bridge,
      // Not to somebody who stands there already, and not for ever.
      nudge: (c) => (c.big || c.players.some((p) => p.health > 0 && p.position[1] > 24) || (c.counters.told = (c.counters.told ?? 0) + 1) > 3 ? [] : [lines.idleTower]),
      done: (c) => c.id === 'tower' && c.big === 'over',
    },
    {
      id: 'out',
      goal: 'Tower Hall',
      // The tower is down. For a moment there is only rain.
      breath: 14,
      // The loop itself is not in it: whoever walks there has not left yet.
      region: ['road'],
      beacon: (c) => {
        const bus = coach(c), aboard = off(c) && c.players.some((p) => p.vehicle !== null);
        // The bus is the goal for as long as nobody sits in it, wherever it is by then.
        return bus ? (aboard ? ahead(bus.position) : downstairs(c, door(bus))) : 'lobby';
      },
      // Whoever begins here finds the road without a tower in it.
      arrive: [cue('bus/go'), cue('bus/horn'), { piece: 'roller', do: 'remove' }, { piece: 'keep', do: 'remove' }, { reward: 'repair', at: 'queue' }, { reward: 'ammo', at: 'comanche' }, { reward: 'ammo', at: 'corner' }],
      population: [
        { id: 'carts', kind: 'camp', at: 'comanche', count: [6, 7, 9, 10], contingent: 'pilgrims' },
        { id: 'mccoymen', kind: 'patrol', at: 'mccoy', count: [4, 5, 6, 7], contingent: 'redBoar' },
        { id: 'cornermen', kind: 'guard', at: 'corner', count: [4, 5, 6, 7], units: ['spearman', 'levy', 'crossbowman'] },
        { id: 'woodsmen', kind: 'stragglers', at: 'woods', groups: 2, count: 3 },
      ],
      pressure: { limit: 10, rest: [10, 18], mix: chase },
      beats: [
        alive('ride', ride),
        alive('drive', drive),
        { id: 'gawk', when: (c) => (c.elapsed > 0.2 ? (gawk(c), true) : false), actions: [] },
        alive('life', life),
        { id: 'aboard', when: () => true, actions: [cue('bus/doors')] },
        // At the bus, where the wheel is. On the roof it would be an order nobody can follow.
        says('sit', (c) => ids.every((id) => queued(c, id)) && here(c, 14), lines.go, 10),
        says('van', (c) => c.elapsed > 1 && ids.some((id) => !queued(c, id)), lines.late, 6),
        // Which way, once it rolls. Which pedal is said in home.ts.
        says('route', (c) => { if (driven(c) && rolls(c)) mark(c, 'bus/rolls'); return since(c, 'bus/rolls') > 3; }, lines.route, 6),
        alive('gone', (c) => c.elapsed > 1.2 && board(c)),
        { id: 'horses', when: (c) => !!c.near('driveWest', 40), actions: [{ send: ['cavalry', 'cavalry'], from: 'driveNorth', contingent: 'orsola', horn: true }] },
        { id: 'more', when: (c) => !!c.near('mccoy', 40), actions: [{ send: ['cavalry', 'cavalry', 'cavalry'], from: 'comanche', contingent: 'orsola' }] },
        {
          id: 'relief',
          when: (c) => !coach(c) && c.elapsed > 1,
          actions: [{ vehicle: 'bus', at: 'relief', yaw: 1.05, tag: 'second' }, lines.spare],
        },
      ],
      nudge: (c) => (driven(c) || coach(c) === undefined ? [] : [cue('bus/horn'), ...(here(c, 25) && (c.counters['go/again'] = (c.counters['go/again'] ?? 0) + 1) < 3 ? [lines.go] : [])]),
      // The bus is home. Or there is no bus left in the world, and somebody walked.
      done: (c) => {
        const bus = coach(c);
        if (c.id !== 'out') return false;
        if (bus) return Math.hypot(bus.position[0] - -420, bus.position[2] - 221) < 24 && !!c.near(bus.position, 34);
        return c.elapsed > 4 && c.inside('lobby');
      },
    },
    {
      id: 'counted',
      // Only the end of the drive leads here. The scene belongs to the end of the mission, see ENDS in stage/film.
      enter: 'done',
      region: ['lobby'],
      beacon: () => null,
      quiet: true,
      arrive: [{ director: false }, { throttle: 'coach', enabled: false }, { throttle: 'second', enabled: false }, cue('bus/loop')],
      beats: [{ id: 'calm', when: (c) => (calm(c), true), actions: [] }],
      // The brakes, and one breath.
      done: (c) => c.id === 'counted' && c.elapsed > 1,
    },
  ],
} satisfies Mission;
