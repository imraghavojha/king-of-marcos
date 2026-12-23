import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { areas, busYaw, groups, ids, start, starts, structures, towerWay } from './places.ts';
import { ahead, arrived, board, called, calm, coach, down, everybody, people, place, queued, ride, tower, towerAt, volley } from './crowd.ts';
import { mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// Eighteen people, one bus, and a siege tower. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });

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
  const left = ids.filter((id) => !called(c, id)).map((id) => place(c, id));
  left.sort((a, b) => Math.hypot(a[0] - me[0], a[1] - me[1], a[2] - me[2]) - Math.hypot(b[0] - me[0], b[1] - me[1], b[2] - me[2]));
  return left[0] ?? coach(c)?.position ?? areas.bus.center;
};
const towerParts = [
  alive('people', people),
  alive('volley', volley),
  alive('tower', tower),
  // It comes whatever they do. Both acts have these, and each thing happens once.
  { id: 'rolls', when: (c: C) => !towerAt(c) && c.elapsed > (c.id === 'queue' ? 8 : 0) && mark(c, 'rolls'), actions: [{ spawn: { unit: 'siegeTower', at: towerWay[0], group: 'tower' } }, cue('tower/creak')] },
  { id: 'crew', when: (c: C) => (c.counters.rolled ?? 0) > 60 && mark(c, 'crew'), actions: [{ send: ['engineer', 'manAtArms', 'manAtArms', 'sapper'], from: 'driveNorth', group: 'crew' }] },
  { id: 'wet', when: (c: C) => (c.counters['tower/shots'] ?? 0) > 6 && !down(c) && mark(c, 'said/wet'), actions: [lines.wet] },
  { id: 'bridge', when: (c: C) => arrived(c) && !down(c) && mark(c, 'said/bridge'), actions: [lines.bridge] },
  { id: 'cable', when: (c: C) => since(c, 'said/bridge') > 3 && !down(c) && !c.used('hook') && !!c.near('hook', 30) && mark(c, 'said/cable'), actions: [lines.hook] },
  // Timber lands where the road was, a moment after it has begun to lean.
  { id: 'lands', when: (c: C) => since(c, 'tower/down') > 1.7 && mark(c, 'lands'), actions: [{ blast: 'fall', radius: 5, damage: 45 }, cue('tower/lands')] },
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
  weapons: ['battleRifle', 'doubleBarrel', 'knife'],
  objectives: [],
  setup: [
    { weather: 'storm', hour: 15.3 },
    { vehicle: 'bus', at: 'bus', yaw: busYaw, tag: 'coach' },
    ...ids.map((id): Action => ({ person: id, kind: 'student', at: groups[id].way[0] })),
    { setProp: 'pin', active: false },
    { setProp: 'leg', active: false },
    { reward: 'heal', at: 'desk' },
    { reward: 'ammo', at: 'georgys' },
    { reward: 'ammo', at: 'dock' },
    { reward: 'heal', at: 'games' },
    { reward: 'grenadeLauncher', at: 'launcher' },
    { reward: 'ammo', at: 'lowDeck' },
  ],
  props: [
    { id: 'hook', at: 'hook', via: 'use', radius: 2.2, actions: [cue('hook/taken')] },
    { id: 'leg', at: 'leg', via: 'use', radius: 3.6, work: 2, actions: [cue('hook/on')] },
    { id: 'pin', at: 'pin', via: 'shot', radius: 0.8, actions: [cue('pin/out')] },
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
      pressure: { limit: 8, rest: [25, 40], mix: looting },
      beats: [
        { id: 'again', once: false, when: (c) => c.elapsed % 21 > 19, actions: [cue('bus/horn')] },
        { id: 'who', when: (c) => c.elapsed > 14, actions: [lines.horn] },
        {
          id: 'awake',
          when: (c) => c.elapsed > 16 && (c.seen || c.noise > 20 || c.elapsed > 75 || !c.near(start, 45)),
          actions: [{ director: true }],
        },
        { id: 'candles', gap: 4, when: (c) => !!c.near('shop', 14) || !!c.near('market', 12), actions: [lines.looters] },
        alive('people', people),
      ],
      nudge: () => [lines.idleRain, cue('bus/horn')],
      done: (c) => !!c.near('bus', 16),
    },
    {
      id: 'queue',
      goal: 'Fetch them',
      region: ['loop', 'garage', 'jackson', 'centre', 'under', 'back', 'mall', 'south'],
      beacon: next,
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
      pressure: { limit: 9, rest: [22, 34], mix: works },
      beats: [
        ...towerParts,
        { id: 'count', when: (c) => !!c.near('bus', 14), actions: [lines.driver1] },
        { id: 'where', gap: 3.5, when: (c) => c.elapsed > 4 && !!c.near('bus', 24), actions: [lines.driver2] },
        {
          id: 'what',
          gap: 3,
          when: (c) => {
            const t = towerAt(c);
            return !!t && !!c.looks([t[0], t[1] + 9, t[2]], 130);
          },
          actions: [lines.tower],
        },
      ],
      nudge: () => [lines.idleQueue, cue('bus/horn')],
      done: everybody,
    },
    {
      id: 'tower',
      goal: 'Bring it down',
      // Only its foot, so that nobody walks into this act past the one before.
      region: ['towerFoot'],
      beacon: (c) => towerAt(c) ?? areas.towerFoot.center,
      arrive: [{ reward: 'ammo', at: 'queue' }, { reward: 'heal', at: 'queue' }],
      pressure: { limit: 9, rest: [14, 24], mix: works },
      beats: [...towerParts, { id: 'full', when: (c) => c.elapsed > 0.5 && !down(c), actions: [lines.full] }],
      nudge: () => [lines.idleTower],
      done: (c) => everybody(c) && since(c, 'tower/down') > 5,
    },
    {
      id: 'out',
      goal: 'Tower Hall',
      // The tower is down. For a moment there is only rain.
      breath: 14,
      // The loop itself is not in it: whoever walks there has not left yet.
      region: ['road'],
      beacon: (c) => {
        const bus = coach(c), aboard = c.players.some((p) => p.vehicle !== null);
        if (bus && aboard) return ahead(bus.position);
        return bus && c.elapsed < 40 ? bus.position : c.counters['bus/home'] !== undefined || bus ? 'drive' : 'lobby';
      },
      arrive: [cue('bus/go'), { reward: 'repair', at: 'queue' }, { reward: 'ammo', at: 'comanche' }, { reward: 'ammo', at: 'corner' }],
      population: [
        { id: 'carts', kind: 'camp', at: 'comanche', count: [6, 7, 9, 10], contingent: 'pilgrims' },
        { id: 'mccoymen', kind: 'patrol', at: 'mccoy', count: [4, 5, 6, 7], contingent: 'redBoar' },
        { id: 'cornermen', kind: 'guard', at: 'corner', count: [4, 5, 6, 7], units: ['spearman', 'levy', 'crossbowman'] },
        { id: 'woodsmen', kind: 'stragglers', at: 'woods', groups: 2, count: 3 },
      ],
      pressure: { limit: 10, rest: [10, 18], mix: chase },
      beats: [
        alive('ride', ride),
        { id: 'aboard', when: () => true, actions: [cue('bus/doors')] },
        { id: 'sit', when: (c) => c.elapsed > 1 && ids.every((id) => queued(c, id)), actions: [lines.go] },
        { id: 'van', when: (c) => c.elapsed > 1 && ids.some((id) => !queued(c, id)), actions: [lines.late] },
        { id: 'gone', when: (c) => (c.elapsed > 1.2 ? (board(c), true) : false), actions: [] },
        { id: 'horses', when: (c) => !!c.near('driveWest', 40), actions: [{ send: ['cavalry', 'cavalry'], from: 'driveNorth', contingent: 'orsola', horn: true }] },
        { id: 'more', when: (c) => !!c.near('mccoy', 40), actions: [{ send: ['cavalry', 'cavalry', 'cavalry'], from: 'comanche', contingent: 'orsola' }] },
        {
          id: 'relief',
          when: (c) => !coach(c) && c.elapsed > 1,
          actions: [{ vehicle: 'bus', at: 'relief', yaw: 1.05, tag: 'second' }, lines.spare],
        },
      ],
      nudge: () => [lines.idleOut, cue('bus/horn')],
      // The bus is home. Or there is no bus left in the world, and somebody walked.
      done: (c) => {
        const bus = coach(c);
        if (c.id !== 'out') return false;
        if (bus) return Math.hypot(bus.position[0] - -420, bus.position[2] - 221) < 24 && !!c.near(bus.position, 26);
        return c.elapsed > 4 && c.inside('lobby');
      },
    },
    {
      id: 'counted',
      region: ['lobby'],
      beacon: () => null,
      quiet: true,
      arrive: [
        { director: false },
        { throttle: 'coach', enabled: false },
        { throttle: 'second', enabled: false },
        cue('bus/loop'),
        cue('film/counted'),
      ],
      beats: [
        { id: 'calm', when: (c) => (c.elapsed > 0.1 ? (calm(c), true) : false), actions: [] },
        { id: 'numbers', when: (c) => c.elapsed > 5, actions: [lines.last] },
        { id: 'asleep', when: (c) => c.elapsed > 9.5, actions: [lines.one] },
      ],
      done: (c) => c.id === 'counted' && c.elapsed > 19,
    },
  ],
} satisfies Mission;
