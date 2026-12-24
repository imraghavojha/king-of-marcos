import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { areas, DOCK, held, HERS, JUDGE, ladders, middle, READER, RETURN, SILL, start, starts, STAY, structures, VIEW } from './places.ts';
import { comeBack, flood, gather, hush, south } from './crowd.ts';
import { AWNING, go, say, stop, stopped, trial } from './trial.ts';
import { bulbs, fuse, hers, hooks, kitchen, KITCHEN, lawn, lit, opened as lookout, ram, remind } from './houses.ts';
import { door, hold, knock, opened, out, peace, read, reading, riders } from './court.ts';
import { captain } from './captain.ts';
import { KNOT, ring } from './ring.ts';
import { course, moment, passed, pointer } from './moment.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { life, props, QUARTERS, setup } from './life.ts';
import * as list from './list.ts';
import { enough, hands, listened, market, next, placed, ROOF, stalls, waits } from './market.ts';

// A trial in the snow, a crowd that is a wall and then a river, a row of bars, and one large man in a quiet hall. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });

/** The Square goes on with its evening whatever act it is. One can come to it from every side, and in every order. */
const square = [
  alive('hush', hush),
  alive('life', life),
  alive('market', market),
  alive('lookout', lookout),
  alive('door', door),
  alive('trial', trial),
  alive('crowd', flood),
  alive('list', list.houses),
  alive('fuse', fuse),
  alive('ram', ram),
  alive('bulbs', bulbs),
  alive('hers', hers),
  alive('lawn', lawn),
  alive('hooks', hooks),
  alive('kitchen', kitchen),
  alive('remind', remind),
  alive('knock', knock),
  alive('captain', captain),
  alive('riders', riders),
  alive('dome', ring),
  alive('moment', moment),
  { id: 'stay', when: (c: C) => c.used('stay') && mark(c, 'stay/down'), actions: [cue('stay/fall'), { blast: 'firstRoof', radius: 2.4, kind: 'boulder', damage: 130 }] },
  { id: 'box', when: (c: C) => c.used('phone') && mark(c, 'phone/up'), actions: [lines.phone] },
  { id: 'ring', once: false, when: (c: C) => !c.used('phone') && !!c.near(middle.root, 16) && c.tick % 180 < 60, actions: [cue('root/ring')] },
] satisfies Beat[];

const files: Encounter[] = [
  { id: 'rank', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy', 'manAtArms'] },
  { id: 'zeal', contingent: 'pilgrims', units: ['penitent', 'penitent', 'levy'] },
  { id: 'cover', contingent: 'pilgrims', units: ['pavise', 'crossbowman', 'levy'] },
  { id: 'chapter', contingent: 'pilgrims', units: ['sergeant', 'spearman', 'spearman', 'censer'] },
];

export default {
  id: '10-epiphany',
  day: 8,
  contingent: 'pilgrims',
  // They have collected every telephone in town. The only one that rings tonight lies in Root Collar.
  phone: false,
  start,
  starts,
  yaw: 3.4,
  areas,
  ladders,
  structures,
  course,
  objectives: [],
  setup: [
    { weather: 'lightSnow', hour: 17.7 },
    ...gather.map((spawn): Action => ({ spawn })),
    { spawn: { at: JUDGE, unit: 'boss', boss: 'pilgrimCaptain', pose: 'sit', group: 'judge', yaw: 0.6 } },
    { spawn: { at: READER, unit: 'priest', pose: 'spectate', group: 'reader', fixed: true, yaw: 0.2 } },
    ...([[-189.3, 698.2], [-185.6, 698.1], [-189.9, 701.6], [-185.5, 701.4]] as const).map(([x, z]): Action => ({ spawn: { at: [x, -25, z], unit: 'manAtArms', pose: 'guard', group: 'guards', fixed: true, yaw: 0 } })),
    ...[0, 1, 2].map((i): Action => ({ spawn: { at: [-67.5 + i * 1.6, -28.93, 760 + (i % 2) * 1.5], unit: 'engineer', contingent: 'guild', pose: 'work', group: 'smiths', fixed: true, yaw: i } })),
    { person: 'okafor', kind: 'neighbour', at: DOCK },
    ...held.map((at, i): Action => ({ person: 'held' + i, kind: 'prisoner', at, hideAt: at })),
    ...KITCHEN.map((person, i): Action => ({ person, kind: 'neighbour', at: [middle.barfish[0] + (i % 2) * 1.6 - 0.8, middle.barfish[1], middle.barfish[2] - 5 - i * 1.1] })),
    ...setup,
    ...stalls,
    ...list.off0,
    { vehicle: 'horse', at: [-189.6, -24.3, 652], yaw: 0.2 },
    { vehicle: 'horse', at: [-188.6, -24.3, 646], yaw: 2.9 },
    { reward: 'heal', at: 'midRoof' }, { reward: 'ammo', at: 'view' }, { reward: 'ammo', at: 'saloon' }, { reward: 'heal', at: 'taproom' },
    { reward: 'ammo', at: 'harvers' }, { reward: 'heal', at: 'root' }, { reward: 'ammo', at: 'eastRoof' }, { reward: 'heal', at: 'hall' }, { reward: 'ammo', at: 'hall' },
  ],
  props: [
    ...props,
    ...hands,
    ...list.props,
    { id: 'stay', at: [-209.6, -13.1, 652.2], via: 'shot', radius: 0.55, actions: [] },
    { id: 'awning', at: STAY, via: 'shot', radius: 1.1, actions: [] },
    { id: 'charge', at: [-187.4, -23.2, 654.5], via: 'use', radius: 2.6, actions: [] },
    { id: 'jukebox', at: [-184.6, -23.6, 648.5], via: 'shot', radius: 0.8, repeat: true, actions: [cue('saloon/plays')] },
    { id: 'phone', at: [-139.6, -25.2, 648.5], via: 'use', radius: 2.4, actions: [cue('root/up')] },
    { id: 'waiting', at: [-169.95, -24.2, 718.02], via: 'use', radius: 2.4, work: 6, actions: [] },
    { id: 'chain', at: KNOT, via: 'shot', radius: 0.5, actions: [] },
    { id: 'knot', at: KNOT, via: 'use', radius: 2, actions: [] },
    { id: 'page', at: [-184.6, -24.1, 702.2], via: 'use', radius: 3, actions: [cue('names/page')] },
  ],
  acts: [
    {
      id: 'market',
      goal: 'Hear what they say',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      // From one pair of people who are talking to the next.
      beacon: next,
      arrive: [cue('film/epiphany'), { setProp: 'page', active: false }, { setProp: 'waiting', active: false }, { weaponsLowered: true, allowRaise: true }],
      population: [
        // More interested in the trial than in the roof they are on.
        { id: 'first', kind: 'guard', at: 'firstRoof', count: [2, 2, 2, 3], units: ['levy'], pose: 'sit' },
        { id: 'middle', kind: 'guard', at: 'midRoof', count: [2, 2, 3, 3], units: ['crossbowman', 'levy'], yaw: 3.1 },
        { id: 'east', kind: 'guard', at: 'eastRoof', count: [2, 2, 3, 3], units: ['crossbowman'], yaw: 3.1 },
        { id: 'top', kind: 'guard', at: 'deck', count: [2, 2, 2, 3], units: ['longbowman', 'levy'], yaw: 3.1 },
        { id: 'supper', kind: 'camp', at: 'yard', count: [2, 2, 3, 4], units: ['levy'] },
        { id: 'store', kind: 'looters', at: 'root', count: QUARTERS[4], units: ['looter', 'levy'] },
      ],
      beats: [
        ...square,
        { id: 'hood', when: (c) => c.elapsed > 4, actions: [lines.hood] },
        { id: 'voice', when: (c) => c.elapsed > 11, actions: [lines.voice] },
        { id: 'small', gap: 3, when: (c) => !c.used('stay') && !!c.looks([-211, -13.4, 652.5], 16), actions: [lines.small] },
        { id: 'powder', gap: 3, when: (c) => !c.used('charge') && !!c.near('alley', 7), actions: [lines.charge] },
      ],
      nudge: () => [lines.idleMarket],
      done: (c) => c.id === 'market' && c.elapsed > 1 && (listened(c) || placed(c) === ROOF || stopped(c)),
    },
    {
      id: 'reader',
      goal: 'Find out who reads',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      beacon: next,
      beats: [
        ...square,
        { id: 'small', gap: 3, when: (c) => !c.used('stay') && !!c.looks([-211, -13.4, 652.5], 16), actions: [lines.small] },
      ],
      nudge: () => [lines.idleMarket],
      done: (c) => c.id === 'reader' && c.elapsed > 0.5 && (enough(c) || placed(c) === ROOF || stopped(c)),
    },
    {
      id: 'place',
      goal: 'Choose your place',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      // Up there somebody has pulled the parapet down. It is one of three, and the best.
      beacon: (c) => (c.near(VIEW, 5) ? READER : VIEW),
      // Going in by the back and letting the others out is a fourth. Until he has gone in there himself, and has sat down in front of it.
      arrive: [{ setProp: 'waiting', active: true }],
      beats: [
        ...square,
        { id: 'choose', when: (c) => c.elapsed > 1 && !placed(c), actions: [lines.choose] },
        { id: 'early', when: (c) => host(c).s.weaponsLowered && !!c.near('midRoof', 7), actions: [lines.early] },
        { id: 'small', gap: 3, when: (c) => !c.used('stay') && !!c.looks([-211, -13.4, 652.5], 16), actions: [lines.small] },
      ],
      nudge: () => [lines.idlePlace],
      done: (c) => c.id === 'place' && c.elapsed > 0.5 && ((c.counters.place = placed(c)) > 0 || stopped(c)),
    },
    {
      id: 'shot',
      goal: 'Stop the trial',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      // Everybody has a place, and what there is to see is in front of them. When he has her taken away, it is her.
      beacon: (c) => (c.counters['hear/taken'] !== undefined || stopped(c) ? DOCK : waits(c.counters.place)),
      arrive: [cue('trial/seen')],
      beats: [
        ...square,
        { id: 'her', when: (c) => c.elapsed > 1.5 && !!c.looks(DOCK, 120), actions: [lines.her] },
        { id: 'quiet', gap: 6, when: (c) => c.elapsed > 24 && !stopped(c), actions: [lines.quiet] },
        { id: 'rope', gap: 6, when: (c) => c.elapsed > 30 && !stopped(c) && c.players.some((p) => p.position[1] > -20), actions: [lines.rope] },
      ],
      nudge: () => [lines.idleTrial],
      done: (c) => c.id === 'shot' && stopped(c),
    },
    {
      id: 'houses',
      goal: 'The lit window',
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      enter: 'done',
      // Before anything has happened it is where this ends: whoever is set down in the next act begins there.
      beacon: (c) => (lit(c) || !stopped(c) ? HERS : c.person('okafor')?.position ?? HERS),
      arrive: [cue('square/dark'), { setProp: 'waiting', active: false }],
      settle: [cue('square/dark')],
      population: [
        { id: 'saloonmen', kind: 'guard', at: 'saloon', count: QUARTERS[0], units: ['levy', 'spearman'] },
        { id: 'stage', kind: 'guard', at: 'harvers', count: QUARTERS[2], units: ['manAtArms', 'levy', 'penitent'] },
        { id: 'barmen', kind: 'looters', at: 'barfish', count: QUARTERS[3], units: ['levy', 'porter'] },
      ],
      pressure: { limit: 9, rest: [16, 28], every: [12, 22], mix: files, mobs: false },
      beats: [
        ...square,
        { id: 'went', when: (c) => since(c, 'hers/runs') > 2.5 && !lit(c), actions: [lines.went] },
        { id: 'powder', gap: 3, when: (c) => !c.used('charge') && !!c.near('alley', 7), actions: [lines.charge] },
      ],
      nudge: (c) => (c.near(HERS, 14) ? undefined : [lines.idleHouses]),
      done: (c) => c.id === 'houses' && lit(c) && !!c.near(HERS, 3.4),
    },
    {
      id: 'list',
      goal: 'Three from the list',
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      enter: 'done',
      beacon: list.goal,
      // Nobody new comes. Most of them have run, and the rest look for whoever did it somewhere else.
      quiet: true,
      beats: [
        ...square,
        alive('before', (c) => before(c, 0)),
        alive('met', met),
      ],
      nudge: () => [lines.idleList],
      done: (c) => c.id === 'list' && list.count(c) >= list.NEEDED && !!c.near(HERS, 4),
    },
    {
      id: 'wire',
      goal: 'Keep the stairs clear',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      enter: 'done',
      beacon: () => HERS,
      beats: [
        ...square,
        alive('before', (c) => before(c, 1)),
        alive('wire', list.wire),
      ],
      done: (c) => c.id === 'wire' && list.wired(c) >= list.wires(c),
    },
    {
      id: 'star',
      goal: 'Follow the star',
      // The hall is part of it: whoever walks in from the street sees the other end of the same thing. See moment.ts.
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east', 'court', 'over'],
      enter: 'done',
      beacon: pointer,
      arrive: [cue('star/on'), { setProp: 'waiting', active: true }],
      settle: [cue('star/on')],
      pressure: { limit: 7, rest: [18, 28], every: [14, 24], mix: files, mobs: false },
      beats: [
        ...square,
        alive('hold', (c) => { if (c.inside('court')) hold(c); }),
        alive('before', (c) => before(c, 1)),
        alive('told', told),
        { id: 'kyle', when: (c) => c.elapsed > 11 && c.counters['mo/go'] === undefined, actions: [lines.whoLit] },
      ],
      nudge: (c) => (c.counters['mo/go'] === undefined ? [lines.idleStar] : undefined),
      done: (c) => c.id === 'star' && passed(c),
    },
    {
      id: 'court',
      goal: 'Open the waiting room',
      quiet: true,
      // The hall is quiet, and empty but for him, for whoever looks in earlier. Nothing ends here before the star has come down.
      enter: 'done',
      region: ['court'],
      // The door is open, but nobody comes out of it past a man with a sword.
      beacon: (c) => (opened(c) || (c.counters['mo/go'] !== undefined && !passed(c)) ? pointer(c) : SILL),
      arrive: [cue('court/still')],
      beats: [
        ...square,
        alive('hold', hold),
        // The string is mended, and nobody is shooting any more.
        alive('comes', (c) => { if (c.elapsed > 14 && !c.near(HERS, 9)) comes(c); }),
        { id: 'legs', when: (c) => passed(c) && since(c, 'ring/down') < 9, actions: [lines.legs] },
        { id: 'wood', gap: 4, when: (c) => !opened(c) && !!c.near(SILL, 6) && c.elapsed > 2, actions: [lines.wood] },
      ],
      nudge: () => [lines.idleCourt, cue('court/knock')],
      done: (c) => opened(c) && passed(c),
    },
    {
      id: 'names',
      // Only the open door leads here. The list itself is read at the end of the mission, see ENDS in stage/film.
      enter: 'done',
      quiet: true,
      pace: 'walk',
      region: ['court'],
      beacon: () => RETURN[RETURN.length - 1],
      arrive: [{ director: false }, cue('names/begin'), { setProp: 'page', active: true }, { heroSets: { courthouse: { banners: false } } }],
      beats: [
        ...square,
        alive('out', out),
        alive('peace', peace),
        alive('reading', reading),
        alive('comes', comes),
        alive('back', (c) => { if (c.elapsed > 1) comeBack(c); }),
        { id: 'purse', gap: 4, when: (c) => c.elapsed > 6 && c.counters.asks === undefined, actions: [lines.purse] },
        { id: 'mumble', gap: 3, when: (c) => c.counters.asks === undefined && c.alive('reader') > 0 && !!c.near(READER, 7), actions: [lines.mumble] },
      ],
      // All of them have been called, and it is light.
      done: (c) => c.id === 'names' && read(c),
    },
  ],
} satisfies Mission;
/** Whoever is set down right here, by the menu or the lab, finds it as if they had come the whole way. */
function before(c: C, five: number) {
  if (!lit(c)) {
    if (!stopped(c)) stop(c, AWNING, DOCK);
    for (const key of ['canvas', 'hers/runs', 'hers/there', 'hers/lit']) mark(c, key);
    const h = c.person('okafor');
    if (h) h.position = [...HERS];
    c.act({ signal: 'bulb/hers' });
  }
  if (five && list.count(c) < list.NEEDED) list.already(c);
}
/** She only says it to somebody who has come up to her. */
function met(c: C) {
  if (!c.near(HERS, 5) && c.elapsed < 9) return;
  say(c, 'met', lines.met[c.counters.how ?? AWNING]);
  if (c.elapsed > 3) { say(c, 'south', lines.told); south(c); }
  if (c.elapsed > 7) say(c, 'five39', lines.five39);
  if (c.elapsed > 12.5) say(c, 'need', lines.need);
}
function told(c: C) {
  if (!c.near(HERS, 6)) return;
  if (c.elapsed > 1) say(c, 'star', lines.star);
  if (c.elapsed > 6.5) say(c, 'forty', lines.forty);
}
/** From her window, or from wherever she had got to. If she never left the dock she is there already. */
function comes(c: C) {
  if (c.counters['hers/there'] !== undefined) go(c, 'okafor', 'hers/back', RETURN, 4.6);
  else if (opened(c) && c.elapsed < 1.1 && c.tick % 15 === 0) c.act({ person: 'okafor', to: RETURN[RETURN.length - 1], pace: 'run' });
}
