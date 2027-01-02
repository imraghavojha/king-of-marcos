import type { Act, Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { dazzled } from './dark.ts';
import { areas, barAt, CLERK, DOCK, held, HERS, JUDGE, ladders, middle, READER, RETURN, SILL, start, starts, STAY, structures, VIEW, waitingLeaf } from './places.ts';
import { climbed } from './stairs.ts';
import { comeBack, flood, gather, hush, south, thin } from './crowd.ts';
import { AWNING, go, say, stop, stopped, trial } from './trial.ts';
import { bulbs, down, fuse, hers, hooks, kitchen, KITCHEN, lawn, lit, opened as lookout, ram, remind, stray, toHers, withHer, points } from './houses.ts';
import { door, hold, knock, opened, out, peace, read, reading, riders } from './court.ts';
import { captain, key, who } from './captain.ts';
import { KNOT, ring } from './ring.ts';
import { big, course, moment, passed, pointer } from './moment.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines, voices } from './lines.ts';
import { life, props, QUARTERS, setup } from './life.ts';
import * as list from './list.ts';
import { market4, props as stands, setup as four } from './stalls.ts';
import { hands, listened, market, middleOf, next, placed, ROOF, roofWay, stalls, TALKS, waits } from './market.ts';
import set from './set.json' with { type: 'json' };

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
  alive('stalls', market4),
  alive('lookout', lookout),
  alive('door', door),
  alive('trial', trial),
  alive('crowd', flood),
  alive('thin', thin),
  alive('list', list.houses),
  alive('fuse', fuse),
  alive('ram', ram),
  alive('bulbs', bulbs),
  alive('hers', hers),
  alive('lawn', lawn),
  alive('hooks', hooks),
  alive('kitchen', kitchen),
  alive('remind', remind),
  alive('stray', stray),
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

/** One after the other, in any order. Each one is a small end of its own, and a place to come back to. */
const three = (['Free three of five', 'Free two more', 'Free one more']).map((goal, n): Act => ({
  id: ['list', 'two', 'one'][n],
  goal,
  region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
  enter: 'done',
  beacon: (c) => down(c, list.goal(c)),
  // Nobody new comes. Most of them have run, and the rest look for whoever did it somewhere else.
  quiet: true,
  beats: [
    ...square,
    alive('before', (c) => before(c, n)),
    alive('met', (c) => { if (!n) met(c); else south(c); }),
  ],
  nudge: (c) => c.players.some(p => p.health > 0 && barAt(p.position) >= 0) ? [] : [lines.idleList],
  done: (c) => list.listing(c) && list.count(c) > n,
}));

/** Round the pillars and out by the open door, and only then the page. It lies right behind the wall of the waiting room, and four of them stood there and pressed against it. */
const outOfDoors = (c: MissionContext): Vec3 => {
  const page = RETURN[RETURN.length - 1], flat = (p: Vec3) => Math.hypot(p[0] - page[0], p[2] - page[2]), at = c.players.filter((p) => p.health > 0).map((p) => p.position as Vec3).sort((a, b) => flat(a) - flat(b))[0];
  if (!at) return page;
  // 0 behind the pillars, 1 at the door, 2 outside. Back only when they have really gone back.
  const n = c.counters, was = n['way/out'] ?? 0, k = at[2] < 710.5 ? 2 : at[2] > 720 || (at[0] > -176 && at[2] > 711) ? 0 : at[0] < -179.2 ? Math.max(was, 1) : was;
  n['way/out'] = k;
  return k === 2 ? page : k ? [-181.3, -25.35, 708.6] : [-180.4, -25.34, 718.6];
};

export default {
  // Trees of the town that grew through a stair or a floor here (tools/lab/trunks.ts).
  felled: [[-211.7, 840.78]],
  id: '10-epiphany', supplies: 'army', voices,
  // The shot already sets this whole group running. A second startle
  // can stop a runner at his previous position as he changes pace.
  unmoved: ['crowd'],
  day: 8,
  contingent: 'pilgrims',
  // They have collected every telephone in town. The only one that rings tonight lies in Root Collar.
  phone: false,
  start,
  starts,
  yaw: 3.4,
  approach(act, [x, y, z], player, snapshot) {
    if (act !== 'market' || !snapshot.weaponsLowered || player.aiming || Math.hypot(player.velocity[0], player.velocity[2]) > 0.01) return null;
    // A visitor has priority over the conversation, including after a checkpoint.
    const came = snapshot.told?.find((s) => s.id === 'hoods/comes')?.at;
    if (came !== undefined && came > (snapshot.told?.find((s) => s.id === 'hoods/goes')?.at ?? -1)) return null;
    for (const pair of TALKS) {
      const [a, b, c] = pair.near;
      if (Math.abs(y - b) > 2.5 || Math.hypot(x - a, z - c) >= 2.2 || !snapshot.props?.some((p) => p.id === pair.id && p.active)) continue;
      const at = middleOf(pair);
      at[1] += 1.28;
      return { at, pull: 0.56, wider: 5, back: 0.18 };
    }
    return null;
  },
  areas,
  ladders,
  set: set as unknown as Mission['set'],
  structures,
  course,
  objectives: [],
  setup: [
    { weather: 'lightSnow', hour: 17.7 },
    ...gather.map((spawn): Action => ({ spawn })),
    { spawn: { at: JUDGE, unit: 'boss', boss: 'pilgrimCaptain', pose: 'sit', group: 'judge', yaw: 0.6 } },
    { spawn: { at: READER, unit: 'priest', pose: 'spectate', group: 'reader', fixed: true, yaw: 0.2 } },
    ...([[-189.3, 698.2], [-185.6, 698.1], [-189.9, 701.6], [-185.5, 701.4]] as const).map(([x, z]): Action => ({ spawn: { at: [x, -25, z], unit: 'manAtArms', pose: 'guard', group: 'guards', fixed: true, yaw: 0 } })),
    ...[0, 1, 2].map((i): Action => ({ spawn: { at: [[-67.5, -65.9, -62.4][i], -28.93, 760 + (i % 2) * 1.5], unit: 'engineer', contingent: 'guild', pose: 'work', group: 'smiths', fixed: true, yaw: i } })),
    { person: 'okafor', kind: 'neighbour', at: DOCK },
    ...held.map((at, i): Action => ({ person: 'held' + i, kind: 'prisoner', at, hideAt: at })),
    ...KITCHEN.map((person, i): Action => ({ person, kind: 'neighbour', at: [middle.barfish[0] + (i % 2) * 1.6 - 0.8, middle.barfish[1], middle.barfish[2] - 5 - i * 1.1] })),
    ...setup,
    ...four,
    ...stalls,
    ...list.off0,
    // One behind the saloon, one behind the whole row. Not both in the alley: there is a ladder everybody has to get to.
    { vehicle: 'horse', at: [-188.6, -24.3, 646], yaw: 2.9 },
    { vehicle: 'horse', at: [-172, -26, 618], yaw: 1.4 },
    { reward: 'heal', at: 'midRoof' }, { reward: 'ammo', at: 'view' }, { reward: 'ammo', at: 'saloon' }, { reward: 'heal', at: 'taproom' },
    { reward: 'ammo', at: 'harvers' }, { reward: 'heal', at: 'root' }, { reward: 'ammo', at: 'eastRoof' }, { reward: 'heal', at: 'hall' }, { reward: 'ammo', at: 'hall' },
  ],
  props: [
    ...props,
    ...hands,
    ...stands,
    ...list.props,
    { id: 'stay', at: [-209.6, -13.1, 652.2], via: 'shot', radius: 0.55, actions: [] },
    { id: 'awning', at: STAY, via: 'shot', radius: 1.1, actions: [] },
    { id: 'charge', at: [-187.4, -23.2, 654.5], via: 'use', radius: 2.6, says: 'Light the fuse', actions: [] },
    { id: 'jukebox', at: [-184.6, -23.6, 648.5], via: 'shot', radius: 0.8, repeat: true, actions: [cue('saloon/plays')] },
    { id: 'phone', at: [-139.6, -25.2, 648.5], via: 'use', radius: 2.4, says: 'Pick up', actions: [cue('root/up')] },
    { id: 'waiting', at: [-169.95, -24.2, 718.02], via: 'use', radius: 2.4, says: 'Hold: open the door', work: 1.5, actions: [] },
    // Nothing anybody can use: as long as it is active the door of the waiting room is shut (sim/structures.ts).
    { id: 'waitingShut', at: [-169.95, -24.2, 718.02], via: 'shot', radius: 0.01, actions: [] },
    // Goes wherever he goes. See captain.ts.
    { id: 'belt', at: DOCK, via: 'use', radius: 2.6, says: 'Hold: take his key', work: 0.9, actions: [] },
    { id: 'chain', at: KNOT, via: 'shot', radius: 0.5, actions: [] },
    { id: 'knot', at: KNOT, via: 'use', radius: 2, says: 'Let the ring down', actions: [] },
    { id: 'page', at: [-184.6, -24.1, 702.2], via: 'use', radius: 3, says: 'Take the list', actions: [cue('names/page')] },
  ],
  acts: [
    {
      id: 'market',
      goal: 'Listen to those two',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      // One conversation is enough. Three of them and then one about who reads took two minutes in which nobody knew what they were for.
      beacon: next,
      arrive: [cue('film/epiphany'), { setProp: 'page', active: false }, { setProp: 'waiting', active: false }, { setProp: 'belt', active: false }, { weaponsLowered: true, allowRaise: true }],
      population: [
        // More interested in the trial than in the roof they are on.
        { id: 'first', kind: 'guard', at: 'firstRoof', count: [2, 2, 2, 3], units: ['levy'], pose: 'sit' },
        { id: 'middle', kind: 'guard', at: 'midRoof', count: [2, 2, 3, 3], units: ['crossbowman', 'levy'], yaw: 3.1 },
        { id: 'east', kind: 'guard', at: 'eastRoof', count: [2, 2, 3, 3], units: ['crossbowman'], yaw: 3.1 },
        { id: 'top', kind: 'guard', at: 'deck', count: [2, 2, 2, 3], units: ['longbowman', 'levy'], yaw: 3.1 },
        { id: 'supper', kind: 'camp', pastime: true, at: 'yard', count: [2, 2, 3, 4], units: ['levy'] },
        { id: 'store', kind: 'looters', pastime: true, at: 'root', count: QUARTERS[4], units: ['looter', 'levy'] },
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
      id: 'place',
      goal: 'Get onto the roof',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      // Up there somebody has pulled the parapet down. It is one of three, and the best.
      beacon: (c) => (c.near(VIEW, 5) ? READER : roofWay(c)),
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
      beacon: (c) => (c.counters.chair !== undefined && !stopped(c) ? CLERK : c.counters['hear/taken'] !== undefined || stopped(c) ? DOCK : waits(c.counters.place)),
      arrive: [cue('trial/seen')],
      beats: [
        ...square,
        { id: 'her', when: (c) => c.elapsed > 1.5 && !!c.looks(DOCK, 120), actions: [lines.her] },
        { id: 'quiet', gap: 6, when: (c) => c.elapsed > 24 && !stopped(c), actions: [lines.quiet] },
        { id: 'rope', gap: 6, when: (c) => c.elapsed > 9 && c.counters.chair === undefined && !stopped(c) && c.players.some(p => p.health > 0 && p.position[1] > -20) && !!c.sees(STAY, 45), actions: [lines.rope] },
      ],
      nudge: (c) => {
        if (c.counters.chair !== undefined || stopped(c) || c.counters['hear/taken'] !== undefined) return [];
        return c.players.some(p => p.health > 0 && p.position[1] > -20) ? [] : [lines.idleTrial];
      },
      done: (c) => c.id === 'shot' && stopped(c),
    },
    {
      id: 'houses',
      goal: 'Reach the lit window',
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      enter: 'done',
      // Before anything has happened it is where this ends: whoever is set down in the next act begins there.
      beacon: (c) => (lit(c) ? toHers(c) : !stopped(c) ? HERS : c.person('okafor')?.position ?? HERS),
      arrive: [cue('square/dark'), { setProp: 'waiting', active: false }],
      settle: [cue('square/dark')],
      population: [
        { id: 'saloonmen', kind: 'guard', pastime: true, at: 'saloon', count: QUARTERS[0], units: ['levy', 'spearman'] },
        { id: 'stage', kind: 'guard', pastime: true, at: 'harvers', count: QUARTERS[2], units: ['manAtArms', 'levy', 'penitent'] },
        { id: 'barmen', kind: 'looters', pastime: true, at: 'barfish', count: QUARTERS[3], units: ['levy', 'porter'] },
      ],
      pressure: { limit: 5, rest: [22, 34], every: [16, 26], mix: files, mobs: false },
      beats: [
        ...square,
        // Her light, and then her voice. What is left of them in the street goes where she sends it.
        alive('calls', (c) => { if (lit(c) && since(c, 'hers/lit') > 2.4 && mark(c, 'calls/south')) { c.act({ director: false }); south(c); c.act({ checkpoint: true }); } }),
        alive('points', points),
        // They begin to run a second or two after her cry. Before that thirty men stood there and one heard that they had run.
        { id: 'shouts', gap: 3, when: (c) => since(c, 'calls/south') > 2.2 && since(c, 'say/light') > 3, actions: [lines.shouts] },
        { id: 'went', when: (c) => since(c, 'hers/runs') > 2.5 && !lit(c), actions: [lines.went] },
        { id: 'powder', gap: 3, when: (c) => !c.used('charge') && !!c.near('alley', 7), actions: [lines.charge] },
      ],
      nudge: (c) => (c.near(HERS, 14) ? undefined : [lines.idleHouses]),
      done: (c) => c.id === 'houses' && lit(c) && withHer(c, 3.4),
    },
    ...three,
    {
      id: 'wire',
      // Her stairs mean nothing to somebody who still stands three doors away. Until he is with her it is the way back to her, and nobody comes before that.
      goal: 'Return to lit window',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      enter: 'done',
      beacon: (c) => down(c, list.goal(c)),
      beats: [
        ...square,
        alive('before', (c) => before(c, 3)),
        // It begins when somebody is with her.
        alive('wire', (c) => {
          if (c.counters.wire === undefined && !withHer(c, 5)) return;
          list.wire(c);
          const { objective } = host(c).s;
          if (objective?.id === 'wire') objective.goal = 'Keep the stairs clear';
        }),
      ],
      nudge: (c) => c.counters.wire === undefined && !withHer(c, 5) && list.count(c) >= list.NEEDED ? [lines.light] : [],
      done: (c) => c.id === 'wire' && list.wired(c) >= list.wires(c),
    },
    {
      id: 'drag',
      goal: 'Drag generator to cable',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      enter: 'done',
      beacon: (c) => down(c, list.haulTo(c)),
      beats: [
        ...square,
        alive('before', (c) => before(c, 3)),
        alive('drag', list.drag),
        { id: 'gen', when: (c) => c.elapsed > 0.6, actions: [lines.gen] },
        { id: 'cable', when: (c) => c.elapsed > 6, actions: [lines.cable] },
      ],
      nudge: () => [lines.idleDrag],
      done: (c) => c.id === 'drag' && list.isOut(c),
    },
    {
      id: 'power',
      goal: 'Pull the generator cord',
      quiet: true,
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east'],
      enter: 'done',
      beacon: (c) => down(c, list.cordAt(c)),
      beats: [
        ...square,
        alive('before', (c) => before(c, 3)),
        alive('power', list.power),
      ],
      nudge: () => [lines.idlePower],
      done: (c) => c.id === 'power' && list.caught(c),
    },
    {
      id: 'star',
      // Beside the generator: where the act before ends is the middle of it, and it has a body.
      resumeAt: [-170.4, -25.4, 667],
      goal: 'Follow star to roof',
      // The hall is part of it: whoever walks in from the street sees the other end of the same thing. See moment.ts.
      region: ['row', 'street', 'lawnWest', 'lawnEast', 'south', 'west', 'north', 'down', 'east', 'court', 'over'],
      enter: 'done',
      beacon: pointer,
      // Whoever has not been in there finds it locked from now on.
      arrive: [cue('star/on'), { setProp: 'waiting', active: false }],
      settle: [cue('star/on')],
      // They have had their fight on the stairs. From here on there is only the star.
      quiet: true,
      big,
      beats: [
        ...square,
        alive('hold', (c) => { if (c.inside('court')) hold(c); }),
        alive('before', (c) => before(c, 3)),
        alive('dazzled', (c) => dazzled(c, [-181.4, -9, 661])),
        alive('told', told),
        { id: 'kyle', when: (c) => c.elapsed > 11 && c.counters['mo/go'] === undefined, actions: [lines.whoLit] },
      ],
      nudge: (c) => (c.counters['mo/go'] === undefined ? [lines.idleStar] : undefined),
      done: (c) => c.id === 'star' && passed(c),
    },
    {
      id: 'court',
      goal: 'Take his key',
      quiet: true,
      // The hall is quiet, and empty but for him, for whoever looks in earlier. Nothing ends here before the star has come down.
      enter: 'done',
      region: ['court'],
      // The door is open, but nobody comes out of it past a man with a sword.
      beacon: (c) => (!passed(c) ? pointer(c) : key(c) ? SILL : (his(c) ?? SILL)),
      arrive: [cue('court/still'), { setProp: 'waiting', active: false }],
      beats: [
        ...square,
        alive('before', (c) => { if (!passed(c)) before(c, 3); }),
        alive('hold', hold),
        // First the key, and then the door. One goal for both sent people to a door that does not open.
        alive('goal', (c) => { const { objective } = host(c).s; if (objective?.id === 'court') objective.goal = passed(c) && key(c) ? 'Open the waiting room' : opened(c) ? 'Beat the judge' : 'Take his key'; }),
        // The string is mended, and nobody is shooting any more.
        alive('comes', (c) => { if (c.elapsed > 14 && !c.near(HERS, 9)) comes(c); }),
        { id: 'legs', when: (c) => passed(c) && since(c, 'ring/down') < 9, actions: [lines.legs] },
        { id: 'key', when: (c) => passed(c) && key(c) && !opened(c), actions: [{ setProp: 'waiting', active: true }] },
        { id: 'got', when: (c) => c.used('belt'), actions: [lines.got] },
        { id: 'locked', gap: 3, when: (c) => passed(c) && !key(c) && !opened(c) && (c.elapsed > 7 || !!c.near(SILL, 4)), actions: [lines.locked] },
        // Somebody has opened it at the very beginning, and it was no use to them.
        { id: 'past', gap: 3, when: (c) => passed(c) && !key(c) && opened(c) && c.elapsed > 5, actions: [lines.past] },
        { id: 'wood', gap: 4, when: (c) => !opened(c) && key(c) && !!c.near(SILL, 6) && c.elapsed > 2, actions: [lines.wood] },
      ],
      nudge: () => [lines.idleCourt, cue('court/knock')],
      // Whoever begins at the names finds the waiting room open.
      settle: [{ setProp: 'waitingShut', active: false }, { piece: waitingLeaf.id, do: 'done' }],
      done: (c) => opened(c) && passed(c) && key(c),
    },
    {
      id: 'names',
      // Only the open door leads here. The list itself is read at the end of the mission, see ENDS in stage/film.
      enter: 'done',
      quiet: true,
      pace: 'walk',
      region: ['court'],
      beacon: outOfDoors,
      arrive: [{ director: false }, cue('names/begin'), { setProp: 'page', active: true }, { heroSets: { courthouse: { banners: false } } }],
      beats: [
        ...square,
        alive('brought', list.brought),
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
  if (c.id !== 'wire') climbed(c);
  if (!lit(c)) {
    if (!stopped(c)) stop(c, AWNING, DOCK);
    for (const key of ['canvas', 'hers/runs', 'hers/there', 'hers/lit']) mark(c, key);
    const h = c.person('okafor');
    if (h) h.position = [...HERS];
    c.act({ signal: 'bulb/hers' });
  }
  if (list.count(c) < five) list.already(c, five);
  if (five) south(c);
  if (c.id === 'star' || c.id === 'court') list.brought(c);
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
  if (c.elapsed > 2.5) say(c, 'star', lines.star);
  if (c.elapsed > 8) say(c, 'forty', lines.forty);
}
/** Where he is. */
function his(c: C): Vec3 | null { const i = who(c), v = host(c).s.army.view; return i < 0 ? null : [v.x[i], v.y[i], v.z[i]]; }
/** From her window, or from wherever she had got to. If she never left the dock she is there already. */
function comes(c: C) {
  if (c.counters['hers/there'] !== undefined) go(c, 'okafor', 'hers/back', RETURN, 4.6);
  else if (opened(c) && c.elapsed < 1.1 && c.tick % 15 === 0) c.act({ person: 'okafor', to: RETURN[RETURN.length - 1], pace: 'run' });
}
