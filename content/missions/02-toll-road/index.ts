import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { areas, barrier, closed, deck, fires, HOOK, motelDoors, NORTH, queue, ranks, SOUTH, starts, tollGate, truckAt } from './places.ts';
import { aboard, along, caltrops, tough, calm, convoy, convoyAt, dismiss, free, freed, gate, gateFalls, onDeck, open, riding, settled, truck } from './road.ts';
import { keepFires } from './fires.ts';
import { mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// One pickup, one wall, one gate, eleven people. See PLAN.md, and road.ts for everything that moves by itself.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
const standing = (c: C) => c.players.filter((p) => p.health > 0);

const road: Encounter[] = [
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry', 'cavalry'] },
  { id: 'column', contingent: 'pilgrims', units: ['sergeant', 'levy', 'spearman', 'levy', 'levy'] },
  { id: 'hounds', contingent: 'orsola', units: ['dog', 'dog', 'cavalry'] },
];
const strip: Encounter[] = [
  { id: 'bolts', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy'] },
  { id: 'takers', contingent: 'redBoar', units: ['looter', 'looter', 'hookman'] },
  { id: 'wet', contingent: 'pilgrims', units: ['levy', 'levy', 'spearman', 'manAtArms'] },
  ...road,
];
const push: Encounter[] = [
  ...strip,
  { id: 'bridgemen', contingent: 'household', units: ['manAtArms', 'manAtArms', 'spearman', 'crossbowman', 'levy'] },
];

/** The wall in four pieces, so that a hole in it is a hole and the rest can make up its mind. */
const piece = (at: readonly number[]) => {
  const side = 0.786 * (at[0] - 2575.7) + 0.619 * (at[2] + 424);
  return side < -12 ? 'wallWest' : side < -2.6 ? 'wallLeft' : side > 2.6 ? 'wallRight' : 'wallMiddle';
};
const PIECES = ['wallWest', 'wallLeft', 'wallMiddle', 'wallRight'] as const;
const FULL = Object.fromEntries(PIECES.map((p) => [p, ranks.filter((at) => piece(at) === p).length]));
const wallHurt = (c: C) => PIECES.some((p) => c.alive(p) < FULL[p]);
const send = (units: UnitId[], from: string, group: string, horn = false): Action => ({
  send: units, from, group, horn, contingent: units[0] === 'cavalry' || units[0] === 'dog' ? 'orsola' : 'household',
});
/** The host on the interstate, far enough back to be a colour and not yet men. */
const host = (side: number, back: number, count: number): Action => ({
  spawn: { unit: 'levy', at: deck(side, back, -28.2), count, group: 'host', yaw: SOUTH, pose: 'guard', fixed: true },
});
const highway = ['highway', 'eastBank', 'westBank'];
const everywhere = [...highway, 'west', 'under'];

/** What the burger place looks like from outside: men with lists, cars in rows, people behind glass. */
const people: Action[] = [
  { person: 'walt', kind: 'neighbour', at: [2378.6, -28.1, -362.4] },
  { person: 'rosa', kind: 'neighbour', at: [2374.4, -28.1, -363] },
  { person: 'teo', kind: 'student', at: [2380.6, -28.1, -365.2] },
];
/** Where something can be done about the gate: at the chain with a truck, otherwise at their winch behind it. */
const gateBeacon = (c: C) => {
  if (!freed(c)) return 'bar';
  if (c.counters.towing !== undefined) return 'gate';
  return c.prop('hook')?.active || c.players.some((p) => p.vehicle !== null) ? 'hook' : 'windlass';
};
/** Whoever is far ahead of the others is caught up with. */
const catchUp = alive('catchUp', (c) => {
  if ((c.id !== 'out' && c.id !== 'motel') || c.elapsed < 8) return;
  free(c);
  if (!open(c)) gateFalls(c);
});
const inPlace = (c: C) => c.inside('dining') || c.used('bar');

/** Lives in every act from the start: the gate can be opened and the people let out in any order. */
const always: Beat[] = [
  alive('gate', gate),
  alive('caltrops', caltrops),
  alive('fires', (c) => { if (c.id === 'line') keepFires(c, fires.line); if (c.id !== 'motel') keepFires(c, fires.strip); if (open(c)) keepFires(c, fires.east); }),
  alive('doors', (c) => { if (!freed(c) && inPlace(c)) free(c); }),
  alive('convoy', convoy),
  { id: 'met', when: (c) => since(c, 'freed') > 0.4 && mark(c, 'said/walt1'), actions: [lines.walt1] },
  { id: 'told', when: (c) => since(c, 'freed') > 4.4 && !open(c) && mark(c, 'said/walt2'), actions: [lines.walt2] },
  { id: 'sister', when: (c) => since(c, 'freed') > 9 && mark(c, 'said/rosa'), actions: [lines.rosa] },
  { id: 'timber', when: (c) => since(c, 'gate/down') > 0.2 && freed(c) && mark(c, 'said/falls'), actions: [lines.falls] },
  // Turning their own winch or hanging the chain on is heard on the whole bridge.
  { id: 'heard', when: (c) => (c.counters.hooked !== undefined || c.work('windlass') > 0.25) && mark(c, 'heard'), actions: [
    { group: 'fires', pose: 'join' },
    send(['levy', 'levy', 'manAtArms', 'spearman', 'levy', 'levy'], 'innLot', 'rush', true),
  ] },
  { id: 'heard2', when: (c) => since(c, 'heard') > 9 && !open(c) && mark(c, 'heard2'), actions: [
    { group: 'sleepers', pose: 'join' }, send(['cavalry', 'cavalry', 'cavalry'], 'lot', 'rush'),
  ] },
  { id: 'heard3', when: (c) => since(c, 'heard') > 24 && !open(c) && mark(c, 'heard3'), actions: [
    send(['manAtArms', 'manAtArms', 'levy', 'levy', 'crossbowman', 'levy'], 'frontage', 'rush'),
  ] },
  { id: 'pumps', when: (c) => c.used('pumps') && mark(c, 'pumps'), actions: [
    { blast: 'pumps', radius: 11, kind: 'propane', damage: 260 }, { group: 'stores', pose: 'flee' }, cue('pumps/burn'),
  ] },
];

export default {
  id: '02-toll-road',
  day: 1,
  contingent: 'household',
  start: starts[0],
  starts,
  yaw: SOUTH,
  areas,
  structures: [barrier, closed, queue],
  objectives: [],
  setup: [
    { weather: 'rain', hour: 17.78 },
    { vehicle: 'pickup', at: truckAt, yaw: SOUTH, tag: 'truck' },
    // What was taken as toll. The keys are in the dining room, but these two belong to people who are there.
    { vehicle: 'suburban', at: [2411, -29.1, -386], yaw: -1.9, tag: 'one' },
    { vehicle: 'sedan', at: [2403.5, -28.9, -386.5], yaw: -1.9, tag: 'two' },
    { vehicle: 'sedan', at: deck(3.2, 128, -26.4), yaw: SOUTH + 0.7 },
    { vehicle: 'sedan', at: deck(-4.4, 104, -26.1), yaw: SOUTH - 0.5 },
    motelDoors,
    ...people,
    ...ranks.map((at): Action => ({ spawn: { unit: 'manAtArms', at, group: piece(at), yaw: NORTH, pose: 'guard', fixed: true } })),
    { spawn: { unit: 'bearer', at: deck(-3.4, 24), group: 'wallLeft', yaw: NORTH, pose: 'guard', fixed: true } },
    { spawn: { unit: 'bearer', at: deck(3.4, 24), group: 'wallRight', yaw: NORTH, pose: 'guard', fixed: true } },
    host(-6, 338, 90), host(6, 338, 90), host(0, 352, 90),
    { setProp: 'hook', active: false },
    { reward: 'brick', at: deck(6.4, 82, -26) },
    { reward: 'propane', at: deck(5.6, 80, -26) },
    { reward: 'heal', at: 'median' },
    { reward: 'ammo', at: 'toll' },
    { reward: 'leverAction', at: [2380.4, -28.1, -360.4] },
    { reward: 'heal', at: [2374.6, -28.1, -365.6] },
    { reward: 'ammo', at: [2381.6, -28.1, -363.4] },
    { reward: 'brick', at: [2390.4, -28.2, -352] },
    { reward: 'propane', at: [2391.4, -28.2, -351] },
    { reward: 'propane', at: [2392.6, -28.2, -352.2] },
    { reward: 'brick', at: [2512, -31.1, -417] },
    { reward: 'ammo', at: 'mouth' },
    { reward: 'heal', at: [2572, -31.7, -404.5] },
    { reward: 'ammo', at: 'store' },
    { reward: 'heal', at: [2728, -31.4, -347] },
  ],
  props: [
    { id: 'bar', at: 'bar', via: 'use', radius: 2.4, work: 1.2, actions: [cue('bar/off')] },
    { id: 'hook', at: HOOK, via: 'use', radius: 2.4, actions: [] },
    { id: 'windlass', at: [2554.6, -30.6, -411], via: 'use', radius: 2.4, work: 6, actions: [cue('windlass/turned')] },
    { id: 'pumps', at: [2708.6, -30.6, -373.1], via: 'shot', radius: 1.3, actions: [] },
  ],
  acts: [
    {
      id: 'line',
      goal: 'Past the bridge',
      region: everywhere,
      beacon: 'toll',
      // The first seconds belong to the picture. Whoever drives, shoots or is seen ends them.
      quiet: true,
      arrive: [cue('film/hazard')],
      settle: [...PIECES.map((group): Action => ({ group, pose: 'flee' })), tollGate],
      population: [
        { id: 'tent', kind: 'camp', at: 'tents', count: [5, 6, 8, 9], units: ['levy', 'spearman', 'priest', 'levy'] },
        { id: 'west', kind: 'guard', at: [2606, -29.4, -520], count: [3, 4, 5, 6], units: ['spearman', 'levy', 'spearman'] },
        // Close on both sides of the first two hundred metres. They have never seen one of these drive at them.
        { id: 'first', kind: 'looters', at: deck(-10.4, 206, -27.2), count: [3, 3, 4, 4], units: ['levy', 'looter', 'levy'] },
        { id: 'second', kind: 'guard', at: deck(10.2, 176, -27), count: [4, 4, 5, 6], units: ['levy', 'spearman', 'levy', 'priest'] },
        { id: 'third', kind: 'camp', at: deck(-11, 112, -26.3), count: [5, 5, 6, 7], units: ['levy', 'levy', 'manAtArms'] },
        { id: 'jam', kind: 'looters', at: 'jam', count: [3, 3, 4, 5], units: ['looter', 'looter', 'levy'], contingent: 'redBoar' },
        { id: 'bank', kind: 'patrol', at: [2672, -31.5, -470], count: [3, 4, 5, 5] },
      ],
      pressure: { limit: 9, rest: [16, 28], mix: road },
      beats: [
        alive('aboard', aboard),
        alive('truck', tough),
        ...always,
        { id: 'seen', when: (c) => c.elapsed > 9, actions: [lines.look] },
        { id: 'go', when: (c) => c.seen || c.noise > 30 || c.elapsed > 26 || standing(c).some((p) => along(p.position) < 244), actions: [{ director: true }] },
        { id: 'back', gap: 2, when: (c) => c.elapsed > 17, actions: [send(['cavalry', 'cavalry', 'cavalry'], 'behind', 'chase', true), lines.behind] },
        // Nobody stays on this road. The host walks, and it does not stop.
        { id: 'march', when: (c) => c.elapsed > 75, actions: [send(['levy', 'spearman', 'levy', 'levy', 'manAtArms', 'levy', 'levy', 'levy'], 'behind', 'chase', true)] },
        { id: 'march2', when: (c) => c.elapsed > 125, actions: [send(['penitent', 'levy', 'penitent', 'levy', 'levy', 'spearman', 'levy', 'levy'], 'behind', 'chase')] },
        { id: 'brace', when: (c) => riding(c) && !!c.near('wall', 62), actions: [lines.hold, cue('wall/brace')] },
        {
          // A truck in it, or enough of them down. The middle is gone, the sides run or come.
          id: 'broken',
          when: (c) => c.alive('wallMiddle') < FULL.wallMiddle - 2 || PIECES.some((p) => c.alive(p) < FULL[p] * 0.6),
          actions: [cue('wall/broken'), { group: 'wallMiddle', pose: 'flee' }, { group: 'wallRight', pose: 'flee' }, { group: 'tent', pose: 'join' }],
        },
        { id: 'left', when: (c) => c.used('nobody') || (wallHurt(c) && (c.counters.hurtAt = (c.counters.hurtAt ?? 0) + 1) > 60), actions: [{ group: 'wallLeft', pose: 'join' }] },
        // Shot at from far away they do not wait to be shot.
        { id: 'answer', when: (c) => (c.counters.hurtAt ?? 0) > 180 && !!c.near('wall', 160), actions: [send(['cavalry', 'cavalry', 'cavalry'], 'wallWest', 'chase', true)] },
        { id: 'beam', when: (c) => riding(c) && c.inside('toll'), actions: [tollGate, cue('toll/broken')] },
        { id: 'through', when: (c) => riding(c) && standing(c).some((p) => onDeck(p.position) && along(p.position) < -6), actions: [lines.over] },
      ],
      nudge: () => [lines.idleLine, send(['cavalry', 'cavalry'], 'behind', 'chase', true)],
      done: (c) => standing(c).some((p) => onDeck(p.position) && along(p.position) < -18) || c.inside('west') || c.inside('under'),
    },
    {
      id: 'strip',
      goal: 'The burger place',
      region: everywhere,
      // From far away the sign, close up the door under it.
      beacon: (c) => (c.near('bar', 45) ? 'bar' : 'sign'),
      arrive: [{ director: true }, { weather: 'rain', hour: 17.84 }, cue('sign/horn'), { group: 'wallWest', pose: 'flee' }],
      population: [
        { id: 'clerk', kind: 'guard', at: 'clerk', count: [4, 5, 6, 8], units: ['manAtArms', 'levy', 'spearman', 'crossbowman'] },
        { id: 'lot', kind: 'camp', at: 'lot', count: [4, 5, 7, 8], units: ['levy', 'looter', 'levy', 'spearman'] },
        { id: 'penned', kind: 'looters', at: 'penned', count: [3, 3, 4, 5], units: ['looter', 'looter', 'porter'], contingent: 'redBoar' },
        { id: 'washer', kind: 'looters', at: 'washer', count: [2, 3, 3, 4], units: ['looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'inn', kind: 'patrol', at: 'innLot', count: [4, 5, 6, 7] },
        { id: 'corner', kind: 'guard', at: 'frontage', count: [3, 4, 5, 5], units: ['pavise', 'crossbowman', 'levy'], contingent: 'redBoar' },
        { id: 'fires', kind: 'camp', at: 'fires', count: [6, 7, 9, 10], units: ['levy', 'spearman', 'levy', 'manAtArms'] },
        { id: 'sleepers', kind: 'stragglers', at: 'sleepers', count: [4, 5, 6, 7] },
        { id: 'gap', kind: 'guard', at: 'gap', count: [2, 2, 3, 3], units: ['spearman', 'levy'] },
      ],
      pressure: { limit: 10, rest: [22, 36], mix: strip },
      beats: [
        ...always,
        { id: 'again', once: false, when: (c) => c.elapsed % 17 > 15, actions: [cue('sign/horn')] },
        // The host stays on its road, out of sight.
        { id: 'host', when: (c) => c.elapsed > 12 && (dismiss(c, 150, 'host'), true), actions: [] },
        { id: 'whose', gap: 3, when: (c) => c.elapsed > 6, actions: [lines.horn] },
        { id: 'afoot', gap: 3, when: (c) => !truck(c), actions: [lines.walked] },
        { id: 'list', gap: 2, when: (c) => !!c.near('clerk', 26) && !c.seen, actions: [lines.clerk] },
      ],
      nudge: () => [lines.idleStrip, cue('sign/horn')],
      done: inPlace,
    },
    {
      id: 'gate',
      goal: 'Open the gate',
      region: everywhere,
      beacon: gateBeacon,
      arrive: [{ director: true }, { weather: 'rain', hour: 17.88 }, { reward: 'repair', at: [2394, -28.6, -372] }, cue('gate/fires')],
      pressure: { limit: 11, rest: [18, 28], mix: push },
      beats: [
        ...always,
        { id: 'chain', gap: 2, when: (c) => !!c.near('hook', 16) && c.counters.towing === undefined, actions: [lines.chain] },
        { id: 'riders', when: (c) => c.elapsed > 20, actions: [send(['cavalry', 'cavalry'], 'innLot', 'rush', true)] },
      ],
      nudge: (c) => [freed(c) ? lines.idleGate : lines.idleStrip],
      done: (c) => since(c, 'gate/down') > 3 && freed(c),
    },
    {
      id: 'out',
      goal: 'Bring them in',
      // Only what lies beyond the frontage road. The rest belongs to the acts before.
      region: ['east'],
      beacon: (c) => {
        const at = convoyAt(c);
        return at && !c.near(at, 60) ? at : 'court';
      },
      arrive: [{ director: true }, { weather: 'rain', hour: 17.94 }, { reward: 'ammo', at: 'corner' }],
      population: [
        { id: 'cornermen', kind: 'guard', at: 'corner', count: [4, 5, 6, 7], units: ['spearman', 'levy', 'manAtArms'] },
        { id: 'stores', kind: 'camp', at: 'pumps', count: [6, 7, 8, 10], units: ['levy', 'levy', 'looter', 'spearman'] },
        { id: 'shop', kind: 'looters', at: 'store', count: [3, 3, 4, 5], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'drive', kind: 'patrol', at: 'drive', count: [3, 4, 5, 6] },
        { id: 'stables', kind: 'horses', at: 'stores', count: [2, 2, 3, 4], contingent: 'orsola' },
      ],
      pressure: { limit: 11, rest: [16, 26], mix: push },
      beats: [
        ...always,
        // Whoever came here first is followed: they have opened it from inside.
        { id: 'late', when: (c) => c.elapsed > 7 && (!open(c) || !freed(c)), actions: [lines.late] },
        catchUp,
        { id: 'please', gap: 3, when: (c) => since(c, 'convoy') > 5, actions: [lines.follow] },
        { id: 'chasers', when: (c) => since(c, 'convoy') > 7, actions: [send(['cavalry', 'cavalry', 'cavalry'], 'eastMouth', 'chase', true)] },
        { id: 'side', gap: 8, when: (c) => !!c.near('turn', 40), actions: [send(['cavalry', 'cavalry', 'cavalry'], 'store', 'chase')] },
        { id: 'last', when: (c) => c.elapsed > 6 && !!c.near('drive', 34), actions: [send(['levy', 'penitent', 'levy', 'manAtArms', 'levy', 'levy'], 'turn', 'chase', true)] },
      ],
      nudge: () => [lines.idleOut],
      done: (c) => c.id === 'out' && settled(c) && !!c.near('court', 24),
    },
    {
      id: 'motel',
      region: ['lounge'],
      beacon: 'court',
      // Quiet as soon as the cars are in. Somebody who hides here before that has them brought to him.
      beats: [
        ...always,
        catchUp,
        { id: 'scene', when: (c) => settled(c) && mark(c, 'scene'), actions: [{ director: false }, { weather: 'rain', hour: 18.12 }, cue('film/tray')] },
        { id: 'calm', when: (c) => since(c, 'scene') > 0.1 && (calm(c), true), actions: [] },
        { id: 'count', when: (c) => since(c, 'scene') > 2.5, actions: [lines.count] },
        { id: 'who', when: (c) => since(c, 'scene') > 7, actions: [lines.outside] },
        { id: 'asks', when: (c) => since(c, 'scene') > 11.5, actions: [lines.tray] },
      ],
      done: (c) => c.id === 'motel' && since(c, 'scene') > 17,
    },
  ],
} satisfies Mission;
