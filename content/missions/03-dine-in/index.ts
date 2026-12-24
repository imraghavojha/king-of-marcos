import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { areas, avenue, camp, campYaw, eaters, fires, ladders, looted, room, start, starts, stock } from './places.ts';
import { cook, end, free, melt, net, outdoors, over, spoons, stores, supper, truce, van } from './hall.ts';
import { keepFires } from '../02-toll-road/fires.ts';
import { mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// Supper with a man who counts. See PLAN.md, and hall.ts for the truce, the eight spoons, the cook and the net.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
const men = (unit: UnitId, at: string, count: number, group: string, pose: 'eat' | 'work' | 'talk' | 'guard' | 'sit', yaw?: number): Action => ({
  spawn: { unit, at, count, group, pose, yaw, fixed: true },
});
const send = (units: UnitId[], from: string, group = 'hunt', horn = false): Action => ({ send: units, from, group, horn, contingent: units[0] === 'cavalry' ? 'orsola' : 'redBoar' });

const house: Encounter[] = [
  { id: 'cutters', contingent: 'redBoar', units: ['looter', 'manAtArms', 'looter'] },
  { id: 'ladder', contingent: 'guild', units: ['climber', 'climber', 'levy'] },
  { id: 'hooks', contingent: 'redBoar', units: ['hookman', 'levy', 'crossbowman'] },
  { id: 'carts', contingent: 'redBoar', units: ['porter', 'levy', 'levy'] },
];
const lane: Encounter[] = [
  ...house,
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'camp', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy', 'spearman'] },
];

/** Lives in every act: nobody has to do any of it in this order. */
const always: Beat[] = [alive('truce', truce), alive('stores', stores), alive('cook', cook), alive('van', van), alive('fires', (c) => { if (c.id !== 'home') keepFires(c, fires); })];
/** Whoever arrives here without having had supper has ended it. */
const nowOver: Beat = alive('noSupper', (c) => { if (c.id !== 'among' && c.id !== 'supper' && !over(c)) end(c, true); });
const NETS = ['cook', 'kettle', 'queue'] as const;

export default {
  id: '03-dine-in',
  day: 1,
  contingent: 'redBoar',
  structures: [stock],
  start,
  starts,
  yaw: campYaw,
  areas,
  ladders,
  objectives: [],
  setup: [
    { weather: 'rain', hour: 21.4 },
    { weaponsLowered: true, allowRaise: true },
    { vehicle: 'suburban', at: 'van', yaw: -0.6, tag: 'van' },
    { throttle: 'van', enabled: false },
    { person: 'cook', kind: 'neighbour', at: 'cooler' },
    // The camp. They have been told to let you through, and most of them have never seen you this close.
    men('levy', 'kettle', 14, 'mess', 'eat'),
    men('levy', 'line', 16, 'hungry', 'guard'),
    // One in seven will not forget which side he is on. The others came for soup.
    ...avenue.map(({ at, yaw }, i): Action => ({ spawn: { unit: i % 7 === 3 ? 'spearman' : i % 11 === 5 ? 'priest' : 'levy', at, yaw, group: i % 7 === 3 ? 'pikes' : 'mess', pose: i % 5 === 0 ? 'eat' : 'spectate', fixed: true, contingent: i % 3 ? 'redBoar' : 'pilgrims' } })),
    men('engineer', 'brazier', 5, 'mess', 'work'),
    men('levy', 'awl', 1, 'tailor', 'work'),
    men('levy', 'flood', 12, 'mess', 'talk'),
    men('levy', 'fire', 9, 'mess', 'sit'),
    men('levy', 'hill', 8, 'mess', 'talk'),
    men('levy', 'station', 6, 'mess', 'sit'),
    men('manAtArms', 'canvas', 5, 'guard', 'guard'),
    men('manAtArms', 'strip', 4, 'guard', 'guard'),
    { spawn: { unit: 'crossbowman', at: 'vent', group: 'roofmen', count: 2, yaw: campYaw, pose: 'guard', fixed: true } },
    looted,
    ...[-2.6, 2.6].map((x): Action => ({ spawn: { unit: 'manAtArms', at: room(x, -11.6), group: 'door', yaw: campYaw + Math.PI, pose: 'guard', fixed: true } })),
    ...eaters.map((at, i): Action => ({ spawn: { unit: i % 3 === 1 ? 'spearman' : 'manAtArms', at, group: 'eater' + i, pose: 'eat', fixed: true } })),
    { reward: 'doubleBarrel', at: room(1.2, 2.6) },
    { reward: 'heal', at: room(-1, 3) },
    { reward: 'ammo', at: room(1.5, 6.4) },
    { reward: 'propane', at: room(3.2, 11.6) },
    { reward: 'brick', at: room(-7.6, 11) },
    { reward: 'ammo', at: { ...areas.roof }.center },
    { reward: 'heal', at: 'window' },
    { reward: 'ammo', at: 'speaker' },
  ],
  props: [
    { id: 'sole', via: 'use', at: 'cobbler', radius: 2.7, work: 3, actions: [lines.gift, cue('camp/awl')] },
    { id: 'bread', via: 'use', at: 'table', radius: 2.6, actions: [] },
    { id: 'breakerPin', via: 'use', at: 'ice', radius: 2.4, work: 13, actions: [cue('cooler/unpin')] },
    { id: 'cutBand', at: 'stack', via: 'shot', radius: 0.65, actions: [] },
    { id: 'pullChain', at: 'chain', via: 'use', radius: 2.4, actions: [] },
    { id: 'shootLatch', at: 'latch', via: 'shot', radius: 0.62, actions: [] },
  ],
  acts: [
    {
      id: 'among',
      goal: 'Supper',
      region: camp,
      beacon: 'neon',
      quiet: true,
      pace: 'walk',
      arrive: [cue('film/soup')],
      beats: [
        ...always,
        { id: 'low', when: (c) => c.elapsed > 13, actions: [lines.low] },
        { id: 'thanks', gap: 4, when: (c) => !over(c) && !!c.near('line', 11), actions: [lines.thanks] },
        { id: 'sole', gap: 4, when: (c) => !over(c) && !!c.near('cobbler', 7), actions: [lines.sole] },
        // They look up. Then they look at each other.
        { id: 'look', when: (c) => !over(c) && !!c.near('fire', 16), actions: [cue('camp/shadow'), { group: 'guard', pose: 'spectate' }] },
        { id: 'hums', gap: 4, when: (c) => !over(c) && !!c.near('neon', 15), actions: [lines.neon] },
        { id: 'door', gap: 1, when: (c) => !over(c) && !!c.near('porch', 8), actions: [lines.door, cue('guard/open')] },
        { id: 'riders', when: (c) => since(c, 'truce/end') > 6, actions: [send(['cavalry', 'cavalry', 'cavalry'], 'cook', 'hunt', true)] },
        { id: 'more', when: (c) => since(c, 'truce/end') > 22, actions: [send(['spearman', 'levy', 'levy', 'crossbowman', 'levy'], 'line')] },
      ],
      nudge: (c) => [over(c) ? lines.idleHouse : lines.idleCamp],
      done: (c) => c.inside('hall') || since(c, 'truce/end') > 2,
    },
    {
      id: 'supper',
      region: ['hall', ...camp],
      beacon: 'booth',
      quiet: true,
      beats: [
        ...always,
        alive('supper', supper),
        { id: 'knock', when: (c) => spoons(c) >= 4 && !over(c), actions: [cue('cooler/bang')] },
        { id: 'who', gap: 2, when: (c) => spoons(c) >= 4 && !over(c) && !!c.near('counter', 4), actions: [lines.knock] },
        { id: 'stay', when: (c) => !over(c) && c.counters.sat !== undefined && !!c.near('porch', 2.6) && !c.inside('hall'), actions: [lines.stay, { group: 'door', pose: 'spectate' }] },
        { id: 'leave', when: (c) => !over(c) && c.counters.sat !== undefined && outdoors(c) && !c.inside('hall') && !!mark(c, 'left'), actions: [] },
        alive('gone', (c) => { if (!over(c) && since(c, 'left') > 1.5) end(c, false); }),
      ],
      done: (c) => since(c, 'truce/end') > 0.5 && c.id === 'supper',
    },
    {
      id: 'house',
      goal: 'The cooler',
      region: ['back_rooms', 'top', ...camp],
      beacon: (c) => (free(c) ? (outdoors(c) ? 'van' : 'behind') : 'ice'),
      population: [
        { id: 'pans', kind: 'looters', at: 'prep', count: [2, 3, 3, 4], units: ['looter', 'levy'], contingent: 'redBoar' },
        { id: 'yard', kind: 'patrol', at: 'behind', count: [3, 3, 4, 5], units: ['levy', 'porter', 'levy'] },
      ],
      pressure: { limit: 9, rest: [16, 26], mix: house },
      beats: [
        nowOver,
        ...always,
        { id: 'tip', when: (c) => c.elapsed > 1.6, actions: [cue('booths/tip')] },
        // They do not queue at a door. The windows on both sides of it go first, then the long one on the lane.
        { id: 'windows', when: (c) => c.elapsed > 4, actions: [{ collapse: 1965, panels: [229, 230] }] },
        { id: 'sides', when: (c) => c.elapsed > 15, actions: [{ collapse: 1965, panels: [208, 211] }] },
        { id: 'bang', once: false, when: (c) => !free(c) && c.elapsed % 9 > 7.6, actions: [cue('cooler/bang')] },
        { id: 'cold', gap: 3, when: (c) => !free(c) && c.elapsed > 7, actions: [lines.cold] },
        { id: 'hold', when: (c) => c.work('breakerPin') > 0.12, actions: [lines.hold, send(['levy', 'manAtArms', 'levy', 'looter'], 'behind', 'hunt', true)] },
        { id: 'half', when: (c) => c.work('breakerPin') > 0.55, actions: [lines.half, send(['porter', 'levy', 'levy', 'spearman'], 'strip')] },
        { id: 'told', when: (c) => since(c, 'cook/out') > 3.5, actions: [lines.cook2] },
        { id: 'up', when: (c) => c.elapsed > 14, actions: [send(['climber', 'climber', 'climber'], 'behind')] },
        { id: 'glass', when: (c) => c.elapsed > 24 && !outdoors(c), actions: [send(['levy', 'manAtArms', 'levy', 'spearman'], 'strip', 'hunt', true), cue('kitchen/grate')] },
        { id: 'pots', when: (c) => c.inside('top') && c.elapsed > 40, actions: [send(['firePot', 'crossbowman'], 'line')] },
      ],
      nudge: (c) => [free(c) ? lines.idleOut : lines.idleHouse, cue('cooler/bang')],
      done: (c) => c.id === 'house' && ((free(c) && since(c, 'cook/out') > 2 && outdoors(c)) || (free(c) && !!c.near('van', 14))),
    },
    {
      id: 'lane',
      goal: 'Her van',
      region: ['road', ...camp],
      beacon: 'van',
      arrive: [{ director: true }, { group: 'guard', pose: 'join' }, { group: 'pikes', pose: 'join' }, cue('lane/roll')],
      population: [
        { id: 'waking', kind: 'stragglers', at: 'fire', count: [3, 4, 5, 6] },
        { id: 'pickets', kind: 'guard', at: 'station', count: [3, 4, 5, 6], units: ['spearman', 'levy'] },
      ],
      pressure: { limit: 10, rest: [14, 22], mix: lane },
      beats: [
        nowOver,
        ...always,
        { id: 'paid', when: (c) => c.used('sole') && c.elapsed > 2, actions: [lines.paid, cue('cobbler/divert'), { group: 'hunt', pose: 'flee' }] },
        { id: 'chase', when: (c) => c.elapsed > 5, actions: [send(['cavalry', 'cavalry'], 'behind', 'hunt', true)] },
        { id: 'bag', when: (c) => !!c.near('van', 7), actions: [lines.van2] },
        { id: 'roll', when: (c) => (!!c.near('van', 7) || !c.vehicle('van')?.health || c.elapsed > 70) && mark(c, 'van/go'), actions: [] },
      ],
      nudge: () => [lines.idleLane],
      done: (c) => c.id === 'lane' && since(c, 'van/go') > 4,
    },
    {
      // The camp has gone quiet, and then it is behind them as well. Mission 4 begins where this stops.
      id: 'home',
      region: ['road', ...camp],
      beacon: 'homeward',
      quiet: true,
      arrive: [{ director: false }, cue('camp/silence')],
      beats: [
        nowOver,
        alive('van', van),
        { id: 'melt', when: (c) => (c.elapsed > 0.05 ? (melt(c), true) : false), actions: [] },
        { id: 'quiet', when: (c) => c.elapsed > 2.5, actions: [lines.quiet] },
        { id: 'horn', when: (c) => c.elapsed > 5, actions: [cue('horn')] },
        { id: 'ring', when: (c) => c.elapsed > 6, actions: [
          { spawn: { unit: 'cavalry', at: 'cook', group: 'ring', count: 2, pose: 'guard', yaw: campYaw } },
          ...NETS.map((at): Action => ({ spawn: { unit: 'netter', at, group: 'nets', count: 2 } })),
        ] },
        { id: 'broke', when: (c) => c.elapsed > 9, actions: [lines.truce] },
        { id: 'nearer', when: (c) => c.elapsed > 15 && c.counters.caught === undefined, actions: [send(['netter', 'manAtArms', 'netter'], 'homeward', 'nets2')] },
        { id: 'close', when: (c) => c.elapsed > 24 && c.counters.caught === undefined, actions: [{ group: 'ring', pose: 'join' }, send(['netter', 'netter', 'netter'], 'flood', 'nets2')] },
        alive('net', net),
      ],
      done: (c) => c.id === 'home' && since(c, 'caught') > 6,
    },
  ],
} satisfies Mission;
