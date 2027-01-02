import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { areas, start, starts } from './places.ts';
import { nobodyOut, passes, ridden } from './passes.ts';
import { banner, drawUp, frontBar, gates, herd, job, JOBS, leaves, left, loose, opened, out, over, peace, regroup } from './works.ts';
import { mark, since } from '../06-home-court/host.ts';
import { course, ride, stands, theRide } from './ride.ts';
import { handrails, housePieces } from './stairs.ts';
import { arm, beaten, captain, frightened, laugh, mare, parting, settled, timber } from './field.ts';
import { ago, hear, remind, speak, told, word } from './words.ts';
import { life, lifeProps, TIES } from './life.ts';
import { hallProps, officers, saddles } from './blanco.ts';
import { lift, saddleUp, still, wayHome } from './home.ts';
import set from './set.json' with { type: 'json' };

// Horsemen without horses, then horses without horsemen, and once, alone on a field, both. See PLAN.md, herd.ts and works.ts.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
// After the herd has gone, the gym jobs and the doors it broke have no
// work left. Use the same list on arrival and when skipping the ride.
const closeStable: Action[] = ['saddles', 'life/broom', 'life/tread', 'board', 'alarm', 'gateFront', 'gateCourt', 'gateEast']
  .map(setProp => ({ setProp, active: false }));
const STILL = { saddles: 'stillSaddles' } as const;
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
const works: Beat[] = [alive('gates', gates), alive('lift', lift), alive('herd', herd), alive('passes', passes), alive('banner', banner), alive('regroup', regroup), alive('ride', ride), alive('laugh', laugh), alive('captain', captain), alive('parting', parting), alive('life', life)];
/** Who has spoken is known before anybody else speaks, and whoever has been waiting speaks last. */
const first = [alive('hear', hear), ...works], last = [alive('speak', speak)];
/** Where a door can be opened: the nearest one, until one stands open. Then what makes the noise. */
const next = (c: C) => {
  if (loose(c)) return null;
  if (opened(c).length) return 'alarm';
  const me = c.players.find((p) => p.health > 0)?.position ?? start;
  return (['gateFront', 'gateCourt', 'gateEast'] as const).reduce((a, b) => (Math.hypot(areas[b].center[0] - me[0], areas[b].center[2] - me[2]) < Math.hypot(areas[a].center[0] - me[0], areas[a].center[2] - me[2]) ? b : a));
};

export default {
  // Trees of the town that grew through a stair or a floor here (tools/lab/trunks.ts).
  felled: [[-1039.01, 62.76], [-986.23, 49.65], [-1363.24, 191.09], [-1353.58, 211.37], [-1356.36, 206.03], [-1326.08, 243.12], [-1339.36, 233.61], [-1305.96, 257.16], [-1297.28, 263.33], [-1285.37, 271.53]],
  id: '15-open-gym', supplies: 'army',
  // Horses keep out of walls and columns with head and croup, and never squeeze through. See horse.ts.
  firmHorses: true,
  day: 14,
  contingent: 'orsola',
  start,
  starts,
  yaw: 3.01,
  areas,
  heroSets: { 'landmark-rec': { cavalry: true }, 'landmark-blanco': { occupied: true }, 'landmark-blanco-deck': { occupied: true } },
  weapons: ['leverAction', 'autoShotgun', 'knife'],
  objectives: [],
  course: { ...course, pieces: [...course.pieces!, ...housePieces, ...leaves] }, set: set as unknown as Mission['set'], structures: [...timber, handrails, frontBar],
  setup: [
    { weather: 'clear', hour: 16.55 },
    { reward: 'heal', at: 'desk' },
    { reward: 'ammo', at: 'lounge' },
    // On the gym floor before mounting. Leaving a horse to get to it costs time.
    { reward: 'ammo', at: [-1127, 21.09, 72] },
    // Nobody cuts the banner down before its time (blanco.ts).
    { setProp: 'rope', active: false },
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
    // The cart looks across the field. The spare horses wait inside.
    { vehicle: 'golfCart', at: [-1190, 21.4, -4], yaw: 1.95, tag: 'cart' },
    ...TIES.map(({ tag, at, yaw }): Action => ({ vehicle: 'horse', at, yaw, tag })),
    // In the same pens from the first look across the court, even during the stampede.
    ...stands.map(({ at, yaw }, k): Action => ({ vehicle: 'horse', at, yaw, tag: 'ride' + k })),
  ],
  props: [
    // Each on its bar: whoever holds the key walks up to this place, and his hands reach 60 cm.
    { id: 'gateFront', at: [-1109.9, 22.1, 43.65], via: 'use', radius: 2.4, work: 0.8, says: 'Lift the bar', actions: [] },
    { id: 'gateCourt', at: [-1087.74, 22.1, 70.74], via: 'use', radius: 3, work: 0.8, says: 'Open the doors', actions: [] },
    { id: 'gateEast', at: [-1059.51, 22.1, 122.78], via: 'use', radius: 3, work: 0.8, says: 'Open the doors', actions: [] },
    { id: 'alarm', at: [areas.alarm.center[0], 22.3, areas.alarm.center[2]], via: 'use', radius: 2.6, work: 0.4, says: 'Pull the fire alarm', actions: [] },
    { id: 'saddles', at: [-1140, 21, 45.5], via: 'use', radius: 2.6, work: 1.5, says: 'Take the saddles', actions: [cue('job/saddles')] },
    { id: 'winch', says: 'Let the ramp down', at: [-1183.46, 21.85, 76.85], via: 'use', radius: 3, work: 2.8, actions: [cue('job/ramp')] },
    { id: 'horn', at: [-1119.2, 25.9, 37], via: 'use', radius: 2.4, work: 0.8, says: 'Take their horn', actions: [cue('job/horn')] },
    { id: 'board', at: 'board', via: 'shot', radius: 1.3, actions: [] },
    { id: 'rope', at: [-1326.6, 33.2, 212.6], via: 'use', radius: 2.6, work: 3.5, says: 'Cut the banner down', actions: [cue('rope/cut')] },
    ...lifeProps,
    ...hallProps,
  ],
  acts: [
    {
      id: 'stable',
      goal: 'Follow the hooves',
      // Grooms, not soldiers. They look up when somebody is loud.
      quiet: true,
      region: ['front', 'back', 'gym', 'heights'],
      beacon: 'middle',
      arrive: [cue('film/broom')],
      population: [
        { id: 'smokers', kind: 'camp', at: 'plaza', count: [4, 5, 6, 7], units: ['levy', 'spearman', 'levy', 'priest'] },
        { id: 'porters', kind: 'patrol', pastime: true, at: 'arcade', count: [3, 4, 4, 5], units: ['levy', 'levy', 'manAtArms'], route: ['arcade', 'corner', 'street', 'plaza'] },
        { id: 'eastmen', kind: 'guard', pastime: true, at: 'corner', count: [2, 2, 3, 3], units: ['spearman', 'crossbowman'] },
        { id: 'desk', kind: 'guard', pastime: true, at: 'desk', count: [2, 3, 3, 4], units: ['manAtArms', 'levy'] },
        { id: 'grooms', kind: 'camp', at: 'middle', count: [3, 4, 5, 7], units: ['levy'], pose: 'work', calm: true },
        { id: 'trackmen', kind: 'guard', pastime: true, at: 'track', count: [2, 3, 3, 4], units: ['crossbowman', 'levy'] },
        { id: 'smiths', kind: 'camp', pastime: true, at: 'weights', count: [4, 5, 6, 7], units: ['engineer', 'levy', 'levy'], pose: 'work' },
        { id: 'chapel', kind: 'stragglers', pastime: true, at: 'chapel', count: 4 },
        { id: 'washers', kind: 'stragglers', at: 'pool', count: 3 },
        { id: 'sleepers', kind: 'camp', at: 'upper', count: [4, 5, 6, 7], units: ['knight', 'levy', 'knight'], pose: 'sit' },
        { id: 'breakfast', kind: 'camp', at: 'harris', count: [4, 5, 6, 8], units: ['knight', 'levy', 'manAtArms', 'levy'], pose: 'eat' },
        { id: 'trailmen', kind: 'patrol', pastime: true, at: 'trail', count: [3, 4, 5, 6], units: ['spearman', 'levy', 'dog'] },
      ],
      pressure: { limit: 8, rest: [25, 38], mix: grooms },
      beats: [
        ...first,
        // Before the door, or as soon as the man with the broom has been seen.
        // The goal says hooves, and there was not one to be heard until one stood among them.
        { id: 'hooves', once: false, when: (c) => { if (c.tick % 270 === 45 && !loose(c)) c.act({ signal: 'stable/hooves' }); return false; }, actions: [] },
        word('idleStreet', (c) => c.elapsed > 24 && !!c.near(start, 8)),
        word('smell', (c) => c.elapsed > 14 || (c.elapsed > 1 && !!c.near('plaza', 14)), 60),
        { id: 'awake', when: (c) => c.elapsed > 15 && (c.seen || c.noise > 26 || c.elapsed > 110), actions: [{ director: true }] },
        ...last,
      ],
      nudge: (c) => remind(c, 'idleStreet'),
      done: (c) => c.inside('courts') || loose(c),
    },
    {
      id: 'ready',
      goal: 'Get the saddles',
      enter: 'done',
      region: ['courts', 'gym', 'front', 'back'],
      beacon: job,
      // The grooms do not fight. They want their animals quiet, and that is all they want.
      quiet: true,
      population: [
        { id: 'waterers', kind: 'camp', at: 'pool', count: [4, 5, 6, 7], units: ['levy'], pose: 'work', calm: true },
        { id: 'poolmen', kind: 'guard', at: 'ramp', count: [2, 2, 3, 4], units: ['spearman', 'levy'] },
        { id: 'hornman', kind: 'guard', at: 'ledge', count: [1, 1, 2, 2], units: ['crossbowman'] },
        { id: 'tackmen', kind: 'patrol', pastime: true, at: 'lobby', count: [2, 3, 3, 4], units: ['levy', 'manAtArms'], route: ['tack', 'lobby', 'tack'] },
      ],
      pressure: { limit: 6, rest: [30, 45], mix: grooms },
      beats: [
        ...first,
        // Four seconds of the hall for whoever sees it for the first time, and nobody speaks. Then the sentence everybody thinks, and then the work.
        word('many', (c) => c.elapsed > 4 && !loose(c) && left(c).length === JOBS.length, 12),
        word('jobs', (c) => told(c, 'many') && ago(c, 'many') > 4.5 && !loose(c) && left(c).length === JOBS.length, 25),
        // The one who begs, and then the one who offers. In this order, or it is a different person.
        word('groom', (c) => c.alive('grooms') > 0 && c.elapsed > 9 && !!c.near('middle', 18) && c.noise < 30, 20),
        word('groom2', (c) => c.alive('grooms') > 0 && ago(c, 'groom') > 6 && (!!c.near('middle', 22) || !!c.near('pool', 12)), 30),
        word('sunset', (c) => !!c.near('ramp', 9), 5),
        // Somebody has been loud after all.
        { id: 'early', when: (c) => loose(c), actions: [{ goto: 'stampede' }] },
        ...last,
      ],
      nudge: (c) => remind(c, ...left(c).map((id) => STILL[id])),
      done: (c) => c.id === 'ready' && !left(c).length,
    },
    {
      id: 'stampede',
      goal: 'Open the court doors',
      enter: 'done',
      region: ['courts', 'gym', 'front', 'back', 'heights'],
      beacon: next,
      arrive: [{ setProp: 'saddles', active: false }],
      pressure: { limit: 7, rest: [25, 36], mix: grooms },
      beats: [
        ...first,
        // Whoever has a door open already is not told to open one.
        word('idea', (c) => c.elapsed > 0.5 && !loose(c) && !opened(c).length, 12),
        word('board', (c) => c.elapsed > 0.5 && !loose(c) && opened(c).length > 0, 12),
        ...last,
      ],
      nudge: (c) => (loose(c) || !opened(c).length ? [] : remind(c, 'idleCourts')),
      done: (c) => c.id === 'stampede' && out(c),
    },
    {
      id: 'ride',
      goal: 'Mount a saddled horse',
      region: ['courts', 'gym', 'front', 'back'],
      enter: 'done',
      beacon: (c) => (c.big === '' || c.big === 'saddles' ? stands[Math.min(3, c.players.length - 1)].at : null),
      quiet: true,
      big: theRide,
      arrive: closeStable,
      settle: closeStable,
      beats: [...first, alive('line', drawUp), alive('spares', saddles),
        // Whoever has fetched the saddles knows whose they are.
        word('ours', (c) => c.big === 'saddles' && c.used('saddles'), 8), word('saddles', (c) => c.big === 'saddles' && !c.used('saddles'), 8),
        ...last],
      // The four wait, for as long as it takes. The field waits too: whoever is out there on foot already is told what stands in the hall.
      nudge: (c) => (c.big === '' ? remind(c, c.used('saddles') ? 'ours' : 'saddles') : []),
      done: (c) => c.id === 'ride' && c.big === 'over',
    },
    {
      id: 'field',
      settle: [{ setProp: 'horn', active: false }],
      goal: 'Break their cavalry charge',
      // Out here they are after the ride, or on foot if they would not get on. Nobody strolls past the stable by accident.
      enter: 'done',
      region: ['field', 'west', 'heights'],
      // Whoever is still in the house is shown the grass. Out there is nothing to go to: what there is comes to them.
      beacon: (c) => (c.id === 'field' && c.counters['pass/forms'] === undefined && nobodyOut(c) ? 'centre' : null),
      breath: 16,
      population: [
        { id: 'grounds', kind: 'stragglers', pastime: true, at: 'shed', count: 3 },
        { id: 'touchmen', kind: 'patrol', pastime: true, at: 'touch', count: [3, 4, 5, 5], units: ['spearman', 'levy', 'crossbowman'] },
      ],
      // A charge, and nothing else beside it: no waves (passes.ts).
      quiet: true,
      beats: [
        ...first,
        alive('line', drawUp),
        word('line', (c) => since(c, 'pass/forms') > 1.6 && since(c, 'pass/one') < 0, 6),
        word('loose', (c) => c.elapsed > 1 && over(c), 10),
        word('horses', (c) => c.near([-1186, 21.3, -10], 9)?.vehicle === null, 5),
        ...last,
      ],
      nudge: () => [],
      done: (c) => c.id === 'field' && (ridden(c) > 0.6 || c.elapsed > 130),
    },
    {
      id: 'duel',
      goal: 'Unhorse their captain',
      enter: 'done',
      // He follows them into the hall, and only there she slows down.
      region: ['field', 'west', 'gym', 'courts', 'front', 'back'],
      // The horse, once he is off her. Whoever takes her has won.
      beacon: mare,
      quiet: true,
      breath: 4,
      // The box at the near end may still be there. Keep this share out
      // in the field where a friend can dismount during the duel.
      arrive: [{ reward: 'ammo', at: 'centre' }, { reward: 'ammo', at: 'far' }, { reward: 'ammo', at: [-1256, 21.79, 4] }, { reward: 'heal', at: 'shed' }],
      beats: [
        ...first,
        alive('arm', arm),
        word('captain', (c) => since(c, 'captain/in') > 3, 6),
        // When one can see it: she rears, and nobody has touched either of them.
        word('shy', (c) => since(c, 'boss/rider/showed') >= 0 && !beaten(c), 6),
        word('throwIt', (c) => since(c, 'boss/rider/showed') > 20 && !frightened(c) && !beaten(c), 20),
        ...last,
      ],
      nudge: () => [],
      done: (c) => c.id === 'duel' && settled(c),
    },
    officers(first, last),
    {
      id: 'ridge',
      goal: 'Get up to Holland',
      // Every act may use these roads. Only the banner makes them the way home. Nobody fights any more: a ride of half a minute, and the view.
      enter: 'done',
      region: ['heights', 'blanco'],
      beacon: wayHome,
      quiet: true,
      arrive: [{ weather: 'clear', hour: 16.85 }, { reward: 'heal', at: 'freedom' }],
      population: [
        { id: 'roadmen', kind: 'stragglers', pastime: true, at: 'road', groups: 2, count: 3 },
        { id: 'camp', kind: 'camp', at: 'freedom', count: [5, 6, 7, 8], units: ['levy', 'priest', 'levy', 'spearman'], contingent: 'pilgrims', pose: 'eat', calm: true },
      ],
      beats: [
        ...first,
        alive('home', saddleUp), alive('still', still),
        word('up', (c) => c.elapsed > 2.5, 20),
        ...last,
      ],
      nudge: (c) => remind(c, 'idleRidge'),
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
