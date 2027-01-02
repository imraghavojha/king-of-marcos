import { inside } from '../../../src/sim/region.ts';
import { voices } from './lines.ts';
import type { Action, Beat, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from '../06-home-court/host.ts';
import { along, areas, booth, pocket, STRINGS, WET, walk, bearing, BELLS, COAT, FLOOR, HALF, hall, HALL, inHall, MID, start, yaw } from './places.ts';
import { allSilent, asks, bells, byWater, deep, drift, fade, follow, gates, gather, LIT, lost, nextBell, people, search, seeks, silent, turn, wells } from './quiet.ts';
import { below, pipes, trails } from './pit.ts';
import { boards, stones, door, DOOR, keepers, knock, open, watches, wayDoor } from './choir.ts';
import { breaths, COIL, forgotten, goesUnder, knocks, over, wayDown } from './house.ts';
import { busy } from './hands.ts';
import { pulls, SUNK } from './pulled.ts';
import { BESIDE, call, calls, isIn, ROAD, talks } from './call.ts';
import { asksUs, home, LEVER, meanwhile, rides, wants, wayUp } from './cable.ts';
import { alongside, behindThem, gathers } from './reeds.ts';
import { across, breaks, reedmen, rotten, strings, swimmer, wayWalk } from './walk.ts';
import { bandstand, big, building, course, wayOut } from './room.ts';
import { cloakroom, wears, coat, COUNTER, CRUMBS, cups, CUP, disguise, emptied, flock, GRASS, GUEST, lesson, LINE, POOL, RACK, RING, BOTTLES, SHUTTER, skipper, sounding, TEACHER, ticket, turtles, WAITER, WAY } from './life.ts';
import { busy as speaking, hint, say, told, when } from './talk.ts';
import set from './set.json' with { type: 'json' };

// The quiet one. They came out of this lake, and something is still open down there. PLAN.md has the reasons, NOTES.md
// says what is where.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, ...parts: ((c: C) => void)[]): Beat => ({ id, when: (c) => { for (const part of parts) part(c); pulls(c); busy(c); return false; }, actions: [] });
const crew = (c: C) => Math.min(4, Math.max(1, c.players.length));
const once = (key: string, run: (c: C) => void) => (c: C) => { if (mark(c, key)) run(c); };

// The fixed doorway only leads the view while the whole crew is still outside.
const [doorX, , doorZ] = inHall(DOOR);

// ---- Before the water
/** One stroke, every twenty seconds. It comes from the hall. */
const stroke = (c: C) => { if (c.big === '' && c.tick % 600 === 30) c.act(cue('hall/bell')); };
/** Somebody walks beside them, and stops half a second after they do. The first time all of them stand somebody says so: at the latest at the boat that does not go. */
const beside = (c: C) => {
  const k = c.counters, walks = c.players.some((p) => p.health > 0 && Math.hypot(p.velocity[0], p.velocity[2]) > 0.8);
  if (walks) { k['walk/at'] = c.tick; k['walk/long'] = (k['walk/long'] ?? 0) + 1; }
  if (walks || c.tick - (k['walk/at'] ?? -99) < 16) { if (c.tick % 17 === 0) c.act(cue('steps/beside')); }
  if (stands(c) && since(c, 'walk/at') > 1 && !speaking(c) && say(c, 'steps', { fresh: 6, shout: true })) c.act(cue('steps/stop'));
  if (told(c, 'steps') && since(c, 'say/steps') < 6) say(c, 'mine', { shout: true });
};
/** They have come some way, and are still out there in the fog. */
const stands = (c: C) => (c.id === 'shore' || c.id === 'coats') && !c.inside('hotel') && c.big === '' && (c.counters['walk/long'] ?? 0) > 60 && since(c, 'walk/at') < 8;
/** A shot carries over water. Those who were on their way to the lake turn round. */
const alarm = (c: C) => {
  if (c.big !== '' || c.noise < 60 || !c.players.some((p) => c.posture(p.id) === 'fire') || !mark(c, 'shore/alarm')) return;
  c.act(cue('shore/alarm'));
  const four: UnitId[][] = [['lantern', 'crossbowman', 'lantern', 'lantern'], ['lantern', 'crossbowman', 'lantern', 'netter', 'crossbowman'], ['lantern', 'crossbowman', 'lantern', 'netter', 'crossbowman', 'lantern', 'crossbowman'], ['lantern', 'crossbowman', 'lantern', 'netter', 'crossbowman', 'lantern', 'crossbowman', 'lantern', 'netter']];
  c.act({ send: four[crew(c) - 1], from: 'slip', contingent: 'lantern', group: 'ashore' });
};
/** The boat is there, and it does not go. */
const noKey = (c: C) => {
  const boat = c.vehicle('glass');
  if (boat) c.counters['shut/' + boat.id] = c.tick + 1;
  if ((c.near('boat', 5) || c.players.some((p) => p.vehicle !== null || p.deck !== undefined)) && mark(c, 'boat/key')) c.act(cue('boat/dead'));
  // First the one who is not there. Whoever jumps out again at once is told at once.
  // The two of them finish first.
  const talking = since(c, 'say/steps') >= 0 && since(c, 'say/steps') < 6 && !told(c, 'mine');
  if (c.counters['boat/key'] !== undefined && !talking && (told(c, 'mine') || since(c, 'walk/at') < 0.2 && since(c, 'boat/key') > 0.3 || since(c, 'boat/key') > 6)) say(c, 'boat', { fresh: 12 });
};
/** The ones in the ballroom: rows on their knees, with their faces to the windows and the lake. */
const choir = once('choir', (c) => {
  const rows = [[-0.9, 8], [-2.3, 7], [-3.2, 3 + 2 * crew(c)]] as const;
  rows.forEach(([z, count], r) => {
    for (let i = 0; i < count; i++) c.act({ spawn: { unit: 'lantern', at: hall(MID + 1.4 + (r === 2 ? 0.37 : 0) + (i - (count - 1) / 2) * 1.5, FLOOR, z), group: 'choir', pose: 'spectate', wakes: 'hurt', fixed: true, yaw: HALL + (((r * 7 + i * 3) % 5) - 2) * 0.05, contingent: 'lantern' } });
  });
});
/** One wrong thing at a time, and most of them are herons. */
const herons = (c: C) => { if (c.tick % 10 === 0) for (let i = 0; i < 3; i++) if (c.near('heron' + (i + 1), 11) && mark(c, 'heron/' + i)) c.act(cue('heron/' + i)); };
// The wetland path reaches the far bank too. Once the room starts moving, finish the collapse.
const around = (c: C) => { if (c.big === '' && c.players.some(p => p.health > 0 && inside(areas.far, ...p.position))) c.act({ goto: 'far' }); };
const before = [around, herons, stroke, when('shot', (c) => since(c, 'shore/alarm') > 0.8 && since(c, 'shore/alarm') < 6, { fresh: 5 }), beside, alarm, noKey, lost, ticket, cups, keepers, knock];
/** What goes on in and around the hall until it breaks. */
const bare = (c: C) => !c.players.some((p) => wears(c, p.id));
const inHall_ = [
  choir, building, flock, cloakroom, disguise, sounding,
  // The desk, and the man behind it, before the door that asks.
  when('sign', (c) => bare(c) && c.alive('clerk') > 0 && !!c.near(COUNTER, 6), { fresh: 9 }),
  when('pray', (c) => !!c.near('lobby', 9) && !c.near(COUNTER, 6), { fresh: 7 }),
  when('upstairs', (c) => !bare(c) && c.inside('hotel'), { fresh: 9 }),
];

// ---- On the water
/** The last bank is in sight before the boardwalk ends. Its keeper is already beside his lamp. */
const keeper = once('keeper', (c) => c.act({ spawn: { unit: 'lantern', at: [585.4, -36.7, -152.6], group: 'keeper', pose: 'spectate', wakes: 'hurt', fixed: true, yaw: 0.6, contingent: 'lantern' } }));

export default {
  id: '05-still-water', supplies: 'lean', voices,
  day: 3,
  contingent: 'lantern',
  // Everything here is about noise, and what noise calls. Nobody rings.
  phone: false,
  start,
  yaw,
  approach(act, position, _player, snapshot) {
    if (act !== 'hall' && act !== 'coats') return null;
    const [x, y, z] = inHall(position);
    if (Math.abs(x - doorX) > 29 || y < FLOOR - 1.4 || y > FLOOR + 4 || z <= doorZ + 0.05 || z > 12) return null;
    if (snapshot.told?.some((s) => s.id === 'hall/listen') || snapshot.players.some((p) => {
      const [a, h, d] = inHall(p.position);
      return Math.abs(a - MID) < HALF && Math.abs(h - FLOOR) < 1.4 && d <= doorZ && d > -6.1;
    })) return null;
    // Sight along the bank first, then through the opening as the player turns.
    const turn = Math.max(0, 1 - Math.abs(x - doorX) / 6);
    return { at: hall(doorX, FLOOR + 1.32, doorZ + 0.25 - 3 * turn), pull: 0.48, wider: 6, back: -0.45 };
  },
  areas,
  under: WET,
  course,
  set: set as unknown as Mission['set'],
  // Two trees at the station on the far bank. In the new city their boughs grow through the cabin, and nobody who rode in it saw where to get out.
  felled: [[593.48, -172.86], [596.41, -184.77]],
  structures: [bandstand, door, boards, ...stones],
  objectives: [],
  setup: [
    { weather: 'fog', hour: 7.1 },
    { vehicle: 'glassBoat', tag: 'glass', at: 'boat', yaw: bearing },
    { throttle: 'glass', enabled: false },
    ...['bell0', 'bell1', 'bell2', 'pull0', 'pull1', 'pull2', 'pull3', 'follower', 'taken', 'hood', 'flap', 'ferry', 'others', 'shutter', 'crumbs', 'flock', 'cowl', 'line', 'cup', 'coat', 'skiff', 'ring', 'knock', 'swimmer', 'grate', 'pipe0', 'pipe1', 'pipe2', 'sleeper', 'reedman0', 'reedman1', 'reedman2', 'reedman3', 'lever', ...SUNK, ...STRINGS.map((_, i) => 'string' + i)].map((id): Action => ({ setProp: id, active: false })),
    { reward: 'crossbow', at: [booth[0] + 0.8, booth[1], booth[2]] },
    // What is left of a New Year's party that went swimming.
    ...BOTTLES.map((at): Action => ({ reward: 'bottle', at })),
  ],
  props: [
    { id: 'bandstand', at: 'stand', via: 'vehicle', radius: 0, actions: [] },
    ...SUNK.map((id) => ({ id, at: [0, -900, 0] as Vec3, via: 'shot' as const, actions: [] })),
    // Shut until somebody knocks in a wet coat.
    { id: 'door', at: 'hillDoor', via: 'vehicle', actions: [] },
    { id: 'boards', at: hall(32.2, 1.2, 3.5), via: 'vehicle', actions: [] },
    { id: 'stone', at: hall(0, 1.6, 4.4), via: 'vehicle', actions: [] },
    { id: 'knock', at: hall(-0.8, FLOOR + 1, 7), via: 'use', radius: 2.2, repeat: true, says: 'Knock', actions: [] },
    // The target is on the bandstand. Take hold above its top board.
    { id: 'key', at: [areas.key.center[0], areas.key.center[1] + 0.65, areas.key.center[2]], via: 'use', radius: 2.4, says: 'Take boat key', actions: [cue('key/taken')] },
    ...BELLS.flatMap((at, i) => [
      { id: 'bell' + i, at: [at[0], at[1] + 0.9, at[2]] as Vec3, via: 'use' as const, radius: 5, says: 'Stop bell', actions: [] },
      { id: 'pull' + i, at: [at[0], at[1] + 0.9, at[2]] as Vec3, via: 'use' as const, radius: 4, repeat: true, says: 'Ring bell', actions: [] },
    ]),
    // Not to be touched. The stage reads from them where it is.
    { id: 'follower', at: 'boat', via: 'shot', actions: [] },
    { id: 'taken', at: 'boat', via: 'shot', actions: [] },
    { id: 'hood', at: [586.7, -35.7, -154.6], via: 'use', radius: 2.6, says: 'Extinguish lamp', actions: [cue('lamp/snuff')] },
    // The shutter of the last lamp, for as long as somebody still steers by it. The two others show where he is, and where they are.
    { id: 'flap', at: [586.7, -35.7, -154.6], via: 'use', radius: 2.6, repeat: true, says: 'Toggle shutter', actions: [] },
    { id: 'ferry', at: ROAD[0], via: 'shot', actions: [] },
    { id: 'others', at: ROAD[0], via: 'shot', actions: [] },
    // In the empty cabin of the sky ride: the brake.
    { id: 'lever', at: LEVER, via: 'use', radius: 1.5, repeat: true, says: 'Release brake', actions: [] },
    // The theatre: what holds her foot in the last box.
    { id: 'grate', at: pocket(2, 0.6, 0.6), via: 'use', radius: 2.6, work: 1.5, says: 'Hold to pry', actions: [] },
    // The pipe she knocks on. It runs through all three boxes and ends in front of the first row.
    ...[0, 1, 2].map((i) => ({ id: 'pipe' + i, says: 'Knock on the pipe', at: pocket(i, i === 1 ? 1 : -1, 1), via: 'use' as const, radius: 2.2, repeat: true, actions: [] })),
    /** The four beside the boardwalk, for the stage. */
    ...STRINGS.map((_, i) => ({ id: 'reedman' + i, at: walk(STRINGS[i], 4.3).at, via: 'shot' as const, actions: [] })),
    /** Where its back is. Not to be touched. */
    { id: 'sleeper', at: COIL, via: 'shot', actions: [] },
    /** She who has been knocking. Not to be touched: where she is. */
    { id: 'swimmer', at: pocket(2), via: 'shot', actions: [] },
    ...STRINGS.map((s, i) => ({ id: 'string' + i, at: walk(s - 0.5, i % 2 ? -0.8 : 0.8, -38).at, via: 'use' as const, radius: 1.9, work: 1, says: 'Hold to cut', actions: [] })),
    // Life, see life.ts. Whatever is here can be left alone.
    { id: 'shutter', says: 'Knock', at: SHUTTER, via: 'use', radius: 2.3, repeat: true, actions: [] },
    { id: 'crumbs', says: 'Take the bread', at: CRUMBS, via: 'use', radius: 2.2, repeat: true, actions: [] },
    { id: 'flock', at: GRASS[0], via: 'shot', actions: [] },
    { id: 'cowl', at: [RACK[0], RACK[1] + 0.9, RACK[2]], via: 'use', radius: 2.2, repeat: true, each: 'cowl/', says: 'Wear wet coat', actions: [] },
    { id: 'line', at: [LINE[0], LINE[1] + 0.9, LINE[2]], via: 'use', radius: 2.4, work: 1.5, says: 'Haul line', actions: [] },
    { id: 'cup', says: 'Drink with him', at: CUP, via: 'use', radius: 2, repeat: true, actions: [] },
    { id: 'coat', says: 'Take the coat', at: [COAT[0], COAT[1] + 0.9, COAT[2]], via: 'use', radius: 5, repeat: true, actions: [] },
    { id: 'pull3', says: 'Ring bell', at: [COAT[0], COAT[1] + 0.9, COAT[2]], via: 'use', radius: 5, repeat: true, actions: [] },
    { id: 'skiff', says: 'Take the bandage', at: WAY[0], via: 'use', radius: 5, repeat: true, actions: [] },
    { id: 'ring', says: 'Give him the ring', at: RING, via: 'use', radius: 2.2, repeat: true, actions: [] },
  ],
  // Whoever loses no health is pressed twice as soon, by those who are there already, and one warned shot or throw comes from the side. See src/sim/second.ts.
  second: { from: 1, pause: 12, bows: 0, men: 2, lean: 2 },
  acts: [
    {
      id: 'shore',
      goal: 'Follow the bell',
      region: ['park', 'slip', 'booth'],
      beacon: hall(9, 0.23, 1),
      quiet: true,
      pace: 'walk',
      arrive: [cue('film/still'), cue('shore/fog')],
      population: [
        // Beside the boat, with a lantern and two cups.
        { id: 'waiter', kind: 'guard', at: WAITER, count: 1, units: ['lantern'], contingent: 'lantern', pose: 'sit', yaw: 1.2, calm: true },
      ],
      beats: [
        alive('before', when('bell', (c) => c.elapsed > 3, { shout: true }), ...before),
        { id: 'word/idleShore', when: (c) => c.elapsed > 13 && !!c.near(start, 7) && say(c, 'idleShore'), actions: [] },
      ],
      nudge: (c) => hint(c, 'idleShore'),
      // In the hall, at the slip, on the water, or on the way round the lake.
      done: (c) => c.inside('hotel') || c.inside('slip') || !c.inside('park') || c.players.some((p) => p.swimming || p.vehicle !== null || p.deck !== undefined),
    },
    {
      id: 'coats',
      goal: 'Get boat key upstairs',
      region: ['park', 'hill', 'hotel', 'slip', 'lake', 'far'],
      // One of their coats first, and then the door upstairs.
      beacon: (c) => (c.near(DOOR, 8) || c.players.some((p) => wears(c, p.id)) || (c.elapsed > 2 && !c.alive('clerk')) ? wayDoor(c) : hall(13, 0.23, -0.4)),
      quiet: true,
      arrive: [
        cue('hall/lamps'), { pace: 'run' },
        { reward: 'heal', at: hall(16.6, 0.23, 1.9) }, { reward: 'ammo', at: hall(-11.5, 0.23, 1.9) },
      ],
      population: [
        // On their knees in front of the glass tanks. One can walk between them.
        // Five to nine with the same lamp were one man nine times. One keeps you off with a long spear, one pulls you out from behind the pillar with a boat hook, the others blind.
        { id: 'lobbymen', kind: 'guard', at: hall(-5, 0.23, -0.6), count: [5, 6, 8, 9], units: ['lantern', 'spearman', 'lantern', 'hookman', 'lantern'], contingent: 'lantern', pose: 'work', yaw: HALL + Math.PI, calm: true },
        // The slow one, with his back to whoever comes.
        { id: 'slow', kind: 'guard', at: hall(-1.5, 0.23, -5.6), count: 1, units: ['lantern'], contingent: 'lantern', pose: 'guard', yaw: HALL },
        { id: 'stairs', kind: 'guard', at: hall(23, 0.23, -5.4), count: [1, 2, 2, 3], units: ['lantern', 'crossbowman'], contingent: 'lantern', pose: 'guard', yaw: HALL },
        { id: 'pier', kind: 'guard', at: hall(4, -3.62, -16), count: [1, 2, 3, 3], units: ['lantern', 'crossbowman', 'netter'], contingent: 'lantern', pose: 'guard', yaw: HALL },
        // The one with the birds, the cloakroom and whoever comes to it, and the one with the line.
        { id: 'feeder', kind: 'patrol', at: GRASS[0], count: 1, units: ['lantern'], contingent: 'lantern', route: GRASS, calm: true },
        { id: 'clerk', kind: 'guard', at: hall(13, 0.23, 2.1), count: 1, units: ['lantern'], contingent: 'lantern', pose: 'work', yaw: HALL, calm: true },
        { id: 'guest', kind: 'patrol', at: GUEST[1], count: 1, units: ['lantern'], contingent: 'lantern', route: GUEST, calm: true },
        { id: 'sounder', kind: 'guard', at: hall(20.3, -3.62, -16.4), count: 1, units: ['lantern'], contingent: 'lantern', pose: 'work', yaw: HALL, calm: true },
      ],
      beats: [
        alive('before', ...before, ...inHall_),
        // At the slip the only direction so far may have been to try the boat.
        // Boarding it gives the explanation there instead.
        { id: 'word/idleHall', when: (c) => {
          const k = c.counters;
          if (k['boat/key'] !== undefined || k['say/sign'] !== undefined || c.inside('hotel') || !c.inside('slip')) {
            delete k['slip/wait'];
            return false;
          }
          k['slip/wait'] ??= c.tick;
          return since(c, 'slip/wait') >= 8 && say(c, 'idleHall', { fresh: 12 });
        }, actions: [] },
      ],
      nudge: (c) => hint(c, bare(c) ? 'sign' : 'upstairs'),
      settle: [{ setProp: 'door', active: false }],
      done: open,
    },
    {
      id: 'hall',
      goal: 'Reach the bandstand',
      region: ['park', 'hill', 'hotel', 'slip', 'lake', 'far'],
      enter: 'done',
      beacon: (c) => (c.big !== '' ? wayOut(c) : c.inside('ballroom') ? 'key' : wayDoor(c)),
      quiet: true,
      arrive: [cue('hall/lamps'), { pace: 'run' }],
      beats: [alive('before', (c) => { if (!open(c)) c.counters['door/open'] = c.tick; }, knock, ...before, ...inHall_, watches, emptied)],
      big,
      nudge: (c) => (c.big === '' ? hint(c, 'up') : undefined),
      settle: [cue('room/gone'), { setProp: 'stone', active: false }, { setProp: 'bandstand', active: false }, { setProp: 'key', active: false }],
      done: (c) => c.big === 'over',
    },
    {
      id: 'lake',
      resumeAt: areas.slip.center,
      goal: 'Stop three lake bells',
      region: ['lake', 'hotel', 'park', 'slip'],
      enter: 'done',
      beacon: (c) => byWater(c, nextBell(c) ?? areas.spring.center),
      quiet: true,
      arrive: [cue('lake/begins'), ...[0, 1, 2].map((i): Action => ({ setProp: 'bell' + i, active: true })), { setProp: 'key', active: false }],
      beats: [
        alive('lake', when('key', (c) => c.elapsed > 2), building, people, bells, asks, search, seeks, follow, drift, disguise, coat, skipper, turtles, goesUnder,
          // What happens now comes before what one ought to know.
          when('bells', (c) => c.elapsed > 6, { fresh: 15 })),
      ],
      nudge: (c) => hint(c, 'idleLake'),
      settle: [cue('lake/dark')],
      done: allSilent,
    },
    {
      id: 'sky',
      goal: 'Reach light, stay silent',
      region: ['lake'],
      enter: 'done',
      // To the light, and once it has happened, down to it. The narrows are still open to whoever would rather not.
      beacon: (c) => byWater(c, areas.spring.center),
      quiet: true,
      arrive: [cue('lake/dark'), cue('sky/opens')],
      beats: [
        alive('sky', when('glass', (c) => !!c.near('spring', 24) && c.counters.turned === undefined, { fresh: 9 }), when('after', (c) => since(c, 'turned') > 4, { fresh: 8 }), when('knock', (c) => told(c, 'after') && since(c, 'say/after') > 4.5, { fresh: 12 }), people, bells, gather, drift, coat, turtles, follow_, (c) => turn(c, LIT), deep, wells, goesUnder),
        { id: 'after', when: (c) => since(c, 'turned') > 4, actions: [{ checkpoint: true }] },
        { id: 'knock', when: (c) => told(c, 'after'), actions: [cue('house/knock')] },
      ],
      nudge: (c) => hint(c, c.counters.turned === undefined ? 'idleSky' : 'knock'),
      settle: [cue('sky/closes')],
      done: (c) => c.counters.turned !== undefined && (c.inside('bend') || since(c, 'dived/down') > 1 || since(c, 'turned') > 14),
    },
    {
      id: 'house',
      goal: 'Dive under the light',
      region: ['lake', 'foot'],
      enter: 'done',
      beacon: wayDown,
      quiet: true,
      arrive: [cue('sky/opens'), cue('house/opens'), { setProp: 'coat', active: false }, { setProp: 'pull3', active: false }],
      beats: [
        alive('house', (c) => {
          // A continue by act name has no saved reversal or position below the light.
          if (mark(c, 'turned')) {
            mark(c, 'turned/bump');
            [c.counters['deep/x'], , c.counters['deep/z']] = COIL;
          }
        }, when('box', (c) => c.counters['house/found'] === undefined && [0, 1, 2, 3].some((i) => since(c, `air/${i}/0`) > 1.5), { fresh: 5 }), people, bells, turtles, drift, pipes, (c) => deep(c, below), trails, wells, goesUnder, over, breaths, knocks,
          // They stand at their strings before the current has brought anybody there.
          (c) => { if (since(c, 'house/current') > 0.5) { reedmen(c); gathers(c); } }),
      ],
      nudge: (c) => {
        if (c.counters['house/found'] === undefined) return c.counters['dived/down'] === undefined ? hint(c, 'idleHouse') : undefined;
        return c.counters.trident === undefined ? hint(c, 'iron') : undefined;
      },
      settle: [cue('sky/closes')],
      // The current has let go of them.
      done: (c) => since(c, 'house/current') > 3 && c.players.some((p) => p.health > 0 && !p.stunt && along(p.position).s < 20 && along(p.position).off < 24),
    },
    {
      id: 'reeds',
      resumeAt: walk(1).at,
      goal: 'Cross the boardwalk',
      region: ['walk', 'foot'],
      enter: 'done',
      beacon: (c) => wayWalk(c, areas.landing.center),
      quiet: true,
      arrive: [cue('sky/closes'), cue('walk/begins'), { reward: 'heal', at: walk(1).at }, { checkpoint: true }],
      beats: [
        alive('reeds', when('walk', (c) => c.counters['she/s'] !== undefined && c.players.some((p) => p.health > 0 && along(p.position).off < 3 && along(p.position).s < STRINGS[3]), { fresh: 99 }), forgotten, reedmen, alongside, strings, rotten, breaks, behindThem, swimmer, herons, keeper),
      ],
      nudge: (c) => hint(c, 'idleWalk'),
      settle: [cue('walk/gone')],
      done: (c) => c.id === 'reeds' && across(c),
    },
    {
      id: 'far',
      // Leave room on the bank for four, clear of the last sinking plank.
      resumeAt: [631, -37.8, -182],
      goal: 'Reach the last lamp',
      region: ['far'],
      beacon: 'lamp',
      quiet: true,
      arrive: [cue('far/lamp'), { setProp: 'coat', active: false }, { setProp: 'pull3', active: false }, { throttle: 'glass', enabled: true }, { reward: 'heal', at: 'steps' }],
      population: [
        { id: 'pierMen', kind: 'guard', at: [573, -36.9, -141], count: [1, 2, 3, 4], units: ['lantern', 'crossbowman', 'netter'], contingent: 'lantern', pose: 'guard', yaw: Math.PI / 2 },
        { id: 'pupil', kind: 'patrol', at: POOL[0], count: 1, units: ['lantern'], contingent: 'lantern', route: POOL, calm: true },
        { id: 'teacher', kind: 'guard', at: TEACHER, count: 1, units: ['lantern'], contingent: 'lantern', pose: 'talk', yaw: -1.2, calm: true },
      ],
      beats: [
        alive('far', herons, forgotten, swimmer, bells, fade, lesson, gates, keeper, drift, follow_, (c) => { if (c.counters.turned === undefined && c.near('steps', 60)) turn(c, ['gate1', 'gate0']); }, deep, wants, goesUnder),
      ],
      nudge: (c) => hint(c, 'idleFar'),
      done: (c) => asksUs(c),
    },
    {
      id: 'ride',
      goal: 'Board the cable car',
      region: ['far', 'ride'],
      enter: 'done',
      beacon: wayUp,
      quiet: true,
      arrive: [cue('far/lamp'), cue('cable/lights'), { checkpoint: true }],
      beats: [alive('ride', keeper, herons, forgotten, swimmer, bells, fade, lesson, drift, deep, wants, rides, meanwhile)],
      nudge: (c) => (c.counters['cable/goes'] === undefined && (c.counters['cable/landing'] ?? 0) < 3 ? hint(c, 'idleRide') : undefined),
      done: home,
    },
    {
      // The lamp they came for is the one he steers by. It has begun while the cabin was out, see `meanwhile`, and with a friend at the lamp it is
      // over when they come down. The goal is the same one.
      id: 'call',
      goal: 'Cover when bells ring',
      region: ['far', 'ride'],
      enter: 'done',
      beacon: 'lamp',
      quiet: true,
      arrive: [cue('far/lamp'), cue('cable/lights'), { checkpoint: true }],
      beats: [alive('call', keeper, herons, swimmer, bells, fade, lesson, drift, deep, rides, (c) => calls(c, BESIDE), call, talks)],
      nudge: (c) => (c.counters['call/home'] === undefined && c.counters['call/round/0'] !== undefined ? hint(c, 'idleCall') : undefined),
      // Asked in the acts before it as well.
      done: (c) => c.id === 'call' && isIn(c),
    },
    {
      id: 'lamp',
      goal: 'Put the lamp out',
      region: ['far', 'ride'],
      enter: 'done',
      beacon: 'lamp',
      quiet: true,
      arrive: [cue('far/lamp'), cue('cable/lights'), { setProp: 'hood', active: true }],
      beats: [
        alive('lamp', keeper, herons, swimmer, bells, fade, lesson, drift, deep, wants, rides),
      ],
      nudge: (c) => hint(c, 'idleFar'),
      settle: [cue('lamp/snuff')],
      done: (c) => c.used('hood'),
    },
  ],
} satisfies Mission;

/** Until the turn it follows them here as well. */
function follow_(c: C) { if (c.counters.turned === undefined && c.counters['turn/at'] === undefined) follow(c); }
