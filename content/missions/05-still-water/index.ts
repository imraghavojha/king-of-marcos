import type { Action, Beat, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from '../06-home-court/host.ts';
import { pressed } from '../06-home-court/small.ts';
import { along, areas, pocket, STRINGS, walk, bearing, BELLS, COAT, FLOOR, hall, HALL, MID, start, yaw } from './places.ts';
import { allSilent, asks, bells, boatNear, byWater, deep, drift, fade, follow, gates, gather, LIT, lost, nextBell, people, search, silent, turn, wells } from './quiet.ts';
import { boards, door, keepers, knock, open, watches, wayDoor } from './choir.ts';
import { breaths, forgotten, knocks, over, wayDown } from './house.ts';
import { call, isIn, ROAD, told } from './call.ts';
import { asksUs, home, LEVER, rides, wants, wayUp } from './cable.ts';
import { across, breaks, reedmen, rotten, strings, swimmer, wayWalk } from './walk.ts';
import { bandstand, big, building, course, wayOut } from './room.ts';
import { cloakroom, wears, coat, CRUMBS, cups, CUP, disguise, emptied, flock, GRASS, GUEST, lesson, LINE, POOL, RACK, RING, BOTTLES, SHUTTER, skipper, sounding, TEACHER, ticket, turtles, WAITER, WAY } from './life.ts';
import { lines } from './lines.ts';

// The quiet one. They came out of this lake, and something is still open down there. PLAN.md has the reasons, NOTES.md
// says what is where.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, ...parts: ((c: C) => void)[]): Beat => ({ id, when: (c) => { for (const part of parts) part(c); return false; }, actions: [] });
const crew = (c: C) => Math.min(4, Math.max(1, c.players.length));
const once = (key: string, run: (c: C) => void) => (c: C) => { if (mark(c, key)) run(c); };

// ---- Before the water
/** One stroke, every twenty seconds. It comes from the hall. */
const stroke = (c: C) => { if (c.big === '' && c.tick % 600 === 90) c.act(cue('hall/bell')); };
/** Somebody walks beside them. It stops half a second after they do. */
const beside = (c: C) => {
  const walks = c.players.some((p) => p.health > 0 && Math.hypot(p.velocity[0], p.velocity[2]) > 0.8);
  if (walks) c.counters['walk/at'] = c.tick;
  if (walks || c.tick - (c.counters['walk/at'] ?? -99) < 16) { if (c.tick % 17 === 0) c.act(cue('steps/beside')); }
};
/** A shot carries over water. Those who were on their way to the lake turn round. */
const alarm = (c: C) => {
  if (c.big !== '' || c.noise < 60 || !c.players.some((p) => c.posture(p.id) === 'fire') || !mark(c, 'shore/alarm')) return;
  c.act(cue('shore/alarm'));
  c.act(lines.shot);
  const four: UnitId[][] = [['lantern', 'crossbowman', 'lantern', 'lantern'], ['lantern', 'crossbowman', 'lantern', 'netter', 'crossbowman'], ['lantern', 'crossbowman', 'lantern', 'netter', 'crossbowman', 'lantern', 'crossbowman'], ['lantern', 'crossbowman', 'lantern', 'netter', 'crossbowman', 'lantern', 'crossbowman', 'lantern', 'netter']];
  c.act({ send: four[crew(c) - 1], from: 'slip', contingent: 'lantern', group: 'ashore' });
};
/** The boat is there, and it does not go. */
const noKey = (c: C) => { if (c.players.some((p) => p.vehicle !== null || p.deck !== undefined) && mark(c, 'boat/key')) { c.act(cue('boat/dead')); c.act(lines.boat); } };
/** The ones in the ballroom: rows on their knees, with their faces to the windows and the lake. */
const choir = once('choir', (c) => {
  const rows = [[-0.9, 8], [-2.3, 7], [-3.2, 3 + 2 * crew(c)]] as const;
  rows.forEach(([z, count], r) => {
    for (let i = 0; i < count; i++) c.act({ spawn: { unit: 'lantern', at: hall(MID + 1.4 + (r === 2 ? 0.37 : 0) + (i - (count - 1) / 2) * 1.5, FLOOR, z), group: 'choir', pose: 'spectate', wakes: 'hurt', fixed: true, yaw: HALL + (((r * 7 + i * 3) % 5) - 2) * 0.05, contingent: 'lantern' } });
  });
});
/** One wrong thing at a time, and most of them are herons. */
const herons = (c: C) => { if (c.tick % 10 === 0) for (let i = 0; i < 3; i++) if (c.near('heron' + (i + 1), 11) && mark(c, 'heron/' + i)) c.act(cue('heron/' + i)); };
const before = [herons, stroke, beside, alarm, noKey, lost, ticket, cups, keepers, knock];
/** What goes on in and around the hall until it breaks. */
const inHall_ = [choir, building, flock, cloakroom, disguise, sounding];

// ---- On the water
/** A lamp on the last bank, and an old man beside it. */
const keeper = once('keeper', (c) => c.act({ spawn: { unit: 'lantern', at: [585.4, -36.7, -152.6], group: 'keeper', pose: 'spectate', wakes: 'hurt', fixed: true, yaw: 0.6, contingent: 'lantern' } }));

export default {
  id: '05-still-water',
  day: 3,
  contingent: 'lantern',
  // Everything here is about noise, and what noise calls. Nobody rings.
  phone: false,
  start,
  yaw,
  areas,
  course,
  structures: [bandstand, door, boards],
  objectives: [],
  setup: [
    { weather: 'fog', hour: 7.1 },
    { vehicle: 'glassBoat', tag: 'glass', at: 'boat', yaw: bearing },
    { throttle: 'glass', enabled: false },
    ...['bell0', 'bell1', 'bell2', 'pull0', 'pull1', 'pull2', 'follower', 'taken', 'under', 'gap', 'hood', 'flap', 'ferry', 'others', 'shutter', 'crumbs', 'flock', 'cowl', 'line', 'cup', 'coat', 'skiff', 'ring', 'knock', 'swimmer', 'rows', 'pit', 'stage', 'fetch', 'grate', 'lever', ...STRINGS.map((_, i) => 'string' + i)].map((id): Action => ({ setProp: id, active: false })),
    { reward: 'crossbow', at: 'booth' },
    // What is left of a New Year's party that went swimming.
    ...BOTTLES.map((at): Action => ({ reward: 'bottle', at })),
  ],
  props: [
    { id: 'bandstand', at: 'stand', via: 'shot', actions: [] },
    // Shut until somebody knocks in a wet coat.
    { id: 'door', at: 'hillDoor', via: 'vehicle', actions: [] },
    { id: 'boards', at: hall(32.2, 1.2, 3.5), via: 'vehicle', actions: [] },
    { id: 'knock', at: hall(-0.8, FLOOR + 1, 7), via: 'use', radius: 2.2, repeat: true, actions: [] },
    { id: 'key', at: 'key', via: 'use', radius: 2.4, actions: [cue('key/taken')] },
    ...BELLS.flatMap((at, i) => [
      { id: 'bell' + i, at: [at[0], at[1] + 0.9, at[2]] as Vec3, via: 'use' as const, radius: 5, actions: [] },
      { id: 'pull' + i, at: [at[0], at[1] + 0.9, at[2]] as Vec3, via: 'use' as const, radius: 4, repeat: true, actions: [] },
    ]),
    // Not to be touched. The stage reads from them where it is.
    { id: 'follower', at: 'boat', via: 'shot', actions: [] },
    { id: 'taken', at: 'boat', via: 'shot', actions: [] },
    { id: 'under', at: [652, -39.4, -379], via: 'use', radius: 4.5, repeat: true, actions: [] },
    { id: 'gap', at: [543.5, -39.4, -197], via: 'use', radius: 4.5, repeat: true, actions: [] },
    { id: 'hood', at: [586.7, -35.7, -154.6], via: 'use', radius: 2.6, actions: [cue('lamp/snuff')] },
    // The shutter of the last lamp, for as long as somebody still steers by it. The two others show where he is, and where they are.
    { id: 'flap', at: [586.7, -35.7, -154.6], via: 'use', radius: 2.6, repeat: true, actions: [] },
    { id: 'ferry', at: ROAD[0], via: 'shot', actions: [] },
    { id: 'others', at: ROAD[0], via: 'shot', actions: [] },
    // In the empty cabin of the sky ride: the brake.
    { id: 'lever', at: LEVER, via: 'use', radius: 1.5, repeat: true, actions: [] },
    // The theatre: two ways out of the lamp box, one out of the prompter's, and what holds her foot in the last.
    { id: 'rows', at: pocket(0, 1, -0.4), via: 'use', radius: 2.4, repeat: true, actions: [] },
    { id: 'pit', at: pocket(0, -0.6, 1), via: 'use', radius: 2.4, repeat: true, actions: [] },
    { id: 'stage', at: pocket(1, -0.8, 0.7), via: 'use', radius: 2.6, repeat: true, actions: [] },
    { id: 'grate', at: pocket(2, 0.6, 0.6), via: 'use', radius: 2.6, work: 14, actions: [] },
    { id: 'fetch', at: pocket(2, 0.8, -0.6), via: 'use', radius: 2.4, repeat: true, actions: [] },
    /** She who has been knocking. Not to be touched: where she is. */
    { id: 'swimmer', at: pocket(2), via: 'shot', actions: [] },
    ...STRINGS.map((s, i) => ({ id: 'string' + i, at: walk(s - 0.5, i % 2 ? -0.8 : 0.8, -38).at, via: 'use' as const, radius: 1.9, work: 3, actions: [] })),
    // Life, see life.ts. Whatever is here can be left alone.
    { id: 'shutter', at: SHUTTER, via: 'use', radius: 2.3, repeat: true, actions: [] },
    { id: 'crumbs', at: CRUMBS, via: 'use', radius: 2.2, repeat: true, actions: [] },
    { id: 'flock', at: GRASS[0], via: 'shot', actions: [] },
    { id: 'cowl', at: [RACK[0], RACK[1] + 0.9, RACK[2]], via: 'use', radius: 2.2, repeat: true, actions: [] },
    { id: 'line', at: [LINE[0], LINE[1] + 0.9, LINE[2]], via: 'use', radius: 2.4, work: 5, actions: [] },
    { id: 'cup', at: CUP, via: 'use', radius: 2, repeat: true, actions: [] },
    { id: 'coat', at: [COAT[0], COAT[1] + 0.9, COAT[2]], via: 'use', radius: 5, repeat: true, actions: [] },
    { id: 'skiff', at: WAY[0], via: 'use', radius: 5, repeat: true, actions: [] },
    { id: 'ring', at: RING, via: 'use', radius: 2.2, repeat: true, actions: [] },
  ],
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
        alive('before', ...before),
        { id: 'who', when: (c) => c.elapsed > 13, actions: [lines.bell] },
        { id: 'steps', gap: 6, when: (c) => c.elapsed > 27, actions: [lines.steps, cue('steps/stop')] },
        { id: 'mine', gap: 2, when: (c) => c.elapsed > 27, actions: [lines.mine] },
      ],
      nudge: () => [lines.idleShore],
      // In the hall, at the slip, on the water, or on the way round the lake.
      done: (c) => c.inside('hotel') || c.inside('slip') || !c.inside('park') || c.players.some((p) => p.swimming || p.vehicle !== null || p.deck !== undefined),
    },
    {
      id: 'coats',
      goal: 'Look like them',
      region: ['park', 'hill', 'hotel', 'slip', 'lake', 'far'],
      // One of their coats first, and then the door upstairs.
      beacon: (c) => (c.players.some((p) => wears(c, p.id)) || (c.elapsed > 2 && !c.alive('clerk')) ? wayDoor(c) : hall(13, 0.23, -0.4)),
      quiet: true,
      arrive: [
        cue('hall/lamps'), { pace: 'run' },
        { reward: 'heal', at: hall(9, 0.23, 4) }, { reward: 'ammo', at: hall(-9, 0.23, 4) },
      ],
      population: [
        // On their knees in front of the glass tanks. One can walk between them.
        { id: 'lobbymen', kind: 'guard', at: hall(-5, 0.23, -0.6), count: [5, 6, 8, 9], units: ['lantern'], contingent: 'lantern', pose: 'work', yaw: HALL + Math.PI, calm: true },
        // The slow one, with his back to whoever comes.
        { id: 'slow', kind: 'guard', at: hall(-1.5, 0.23, -5.6), count: 1, units: ['lantern'], contingent: 'lantern', pose: 'guard', yaw: HALL },
        { id: 'stairs', kind: 'guard', at: hall(23, 0.23, -5.4), count: [1, 2, 2, 3], units: ['lantern', 'crossbowman'], contingent: 'lantern', pose: 'guard', yaw: HALL },
        { id: 'pier', kind: 'guard', at: hall(4, -3.62, -16), count: [1, 2, 3, 3], units: ['lantern', 'crossbowman', 'netter'], contingent: 'lantern', pose: 'guard', yaw: HALL },
        // The one with the birds, the cloakroom and whoever comes to it, and the one with the line.
        { id: 'feeder', kind: 'patrol', at: GRASS[0], count: 1, units: ['lantern'], contingent: 'lantern', route: GRASS, calm: true },
        { id: 'clerk', kind: 'guard', at: hall(13, 0.23, 2.5), count: 1, units: ['lantern'], contingent: 'lantern', pose: 'work', yaw: HALL, calm: true },
        { id: 'guest', kind: 'patrol', at: GUEST[1], count: 1, units: ['lantern'], contingent: 'lantern', route: GUEST, calm: true },
        { id: 'sounder', kind: 'guard', at: hall(20.3, -3.62, -16.4), count: 1, units: ['lantern'], contingent: 'lantern', pose: 'work', yaw: HALL, calm: true },
      ],
      beats: [
        alive('before', ...before, ...inHall_),
        { id: 'pray', when: (c) => !!c.near('lobby', 9), actions: [lines.pray] },
        { id: 'upstairs', when: (c) => c.players.some((p) => wears(c, p.id)), gap: 3, actions: [lines.upstairs] },
      ],
      nudge: () => [lines.idleHall],
      settle: [{ setProp: 'door', active: false }],
      done: open,
    },
    {
      id: 'hall',
      goal: 'The boat key',
      region: ['park', 'hill', 'hotel', 'slip', 'lake', 'far'],
      enter: 'done',
      beacon: (c) => (c.big !== '' ? wayOut(c) : c.inside('ballroom') ? 'key' : wayDoor(c)),
      quiet: true,
      arrive: [cue('hall/lamps'), { pace: 'run' }],
      beats: [alive('before', (c) => { if (!open(c)) c.counters['door/open'] = c.tick; }, knock, ...before, ...inHall_, watches, emptied)],
      big,
      nudge: (c) => (c.big === '' ? [lines.idleHall] : undefined),
      settle: [cue('room/gone')],
      done: (c) => c.big === 'over',
    },
    {
      id: 'lake',
      goal: 'Stop three bells',
      region: ['lake', 'hotel', 'park', 'slip'],
      enter: 'done',
      beacon: (c) => byWater(c, nextBell(c) ?? areas.spring.center),
      quiet: true,
      arrive: [cue('lake/begins'), ...[0, 1, 2].map((i): Action => ({ setProp: 'bell' + i, active: true })), { setProp: 'key', active: false }],
      beats: [
        alive('lake', building, people, bells, asks, search, follow, drift, disguise, coat, skipper, turtles),
        { id: 'key', when: (c) => c.elapsed > 2, actions: [lines.key] },
        { id: 'why', gap: 4, when: (c) => c.elapsed > 9, actions: [lines.bells] },
        { id: 'last', gap: 4, when: (c) => BELLS.filter((_, i) => silent(c, i)).length === 2 && since(c, 'watch/done') > 1, actions: [lines.lastBell] },
      ],
      nudge: () => [lines.idleLake],
      settle: [cue('lake/dark')],
      done: allSilent,
    },
    {
      id: 'sky',
      goal: 'Not a sound',
      region: ['lake'],
      enter: 'done',
      // To the light, and once it has happened, down to it. The narrows are still open to whoever would rather not.
      beacon: (c) => byWater(c, areas.spring.center),
      quiet: true,
      arrive: [cue('lake/dark'), cue('sky/opens')],
      beats: [
        alive('sky', people, bells, gather, drift, coat, turtles, follow_, (c) => turn(c, LIT), deep, wells, dive('under', 'down')),
        { id: 'glass', when: (c) => !!c.near('spring', 20), actions: [lines.glass] },
        { id: 'after', gap: 3, when: (c) => since(c, 'turned') > 4, actions: [lines.after, { checkpoint: true }] },
        { id: 'knock', gap: 4, when: (c) => since(c, 'turned') > 8, actions: [cue('house/knock'), lines.knock] },
        { id: 'liar', gap: 3, when: (c) => since(c, 'turned') > 1 && [0, 1, 2].some((i) => since(c, 'rang/' + i) > 5), actions: [lines.liar] },
      ],
      nudge: () => [lines.idleSky],
      settle: [cue('sky/closes')],
      done: (c) => c.counters.turned !== undefined && (c.inside('bend') || since(c, 'dived/down') > 1 || since(c, 'turned') > 14),
    },
    {
      id: 'house',
      goal: 'Follow the knocking',
      region: ['lake'],
      enter: 'done',
      beacon: wayDown,
      quiet: true,
      arrive: [cue('sky/opens'), cue('house/opens')],
      beats: [
        alive('house', people, bells, turtles, drift, deep, wells, over, breaths, knocks, dive('under', 'down')),
        { id: 'box', when: (c) => c.counters['house/found'] === undefined && [0, 1, 2, 3].some((i) => since(c, `air/${i}/0`) > 1.5), actions: [lines.box] },
      ],
      nudge: () => [lines.idleHouse],
      settle: [cue('sky/closes')],
      // The current has let go of them.
      done: (c) => since(c, 'house/current') > 3 && c.players.some((p) => p.health > 0 && !p.stunt && along(p.position).s < 20 && along(p.position).off < 24),
    },
    {
      id: 'reeds',
      goal: 'Over the water',
      region: ['walk'],
      enter: 'done',
      beacon: (c) => wayWalk(c, areas.landing.center),
      quiet: true,
      arrive: [cue('sky/closes'), cue('walk/begins'), { reward: 'heal', at: walk(1).at }, { checkpoint: true }],
      beats: [
        alive('reeds', forgotten, reedmen, strings, rotten, breaks, swimmer, herons),
        { id: 'walk', when: (c) => c.players.some((p) => p.health > 0 && along(p.position).off < 1.5), actions: [lines.walk] },
      ],
      nudge: () => [lines.idleWalk],
      settle: [cue('walk/gone')],
      done: across,
    },
    {
      id: 'far',
      goal: 'The last lamp',
      region: ['far'],
      beacon: 'lamp',
      quiet: true,
      arrive: [cue('far/lamp'), { throttle: 'glass', enabled: true }, { reward: 'heal', at: 'steps' }],
      population: [
        { id: 'pierMen', kind: 'guard', at: [573, -36.9, -141], count: [1, 2, 3, 4], units: ['lantern', 'crossbowman', 'netter'], contingent: 'lantern', pose: 'guard', yaw: Math.PI / 2 },
        { id: 'pupil', kind: 'patrol', at: POOL[0], count: 1, units: ['lantern'], contingent: 'lantern', route: POOL, calm: true },
        { id: 'teacher', kind: 'guard', at: TEACHER, count: 1, units: ['lantern'], contingent: 'lantern', pose: 'talk', yaw: -1.2, calm: true },
      ],
      beats: [
        alive('far', herons, forgotten, swimmer, bells, fade, lesson, gates, keeper, drift, follow_, (c) => { if (c.counters.turned === undefined && c.near('steps', 60)) turn(c, ['gate1', 'gate0']); }, deep, wants, dive('gap', 'through')),
        { id: 'lamp', when: (c) => !!c.near('steps', 40), actions: [lines.lamp] },
      ],
      nudge: () => [lines.idleFar],
      done: (c) => asksUs(c),
    },
    {
      id: 'ride',
      goal: 'Bring them home',
      region: ['far', 'ride'],
      enter: 'done',
      beacon: wayUp,
      quiet: true,
      arrive: [cue('far/lamp'), cue('cable/lights'), { checkpoint: true }],
      beats: [alive('ride', keeper, herons, forgotten, swimmer, bells, fade, lesson, drift, deep, wants, rides)],
      nudge: (c) => (c.counters['cable/goes'] === undefined ? [lines.idleRide] : undefined),
      done: home,
    },
    {
      // The lamp they came for is the one he steers by. See call.ts.
      id: 'call',
      goal: 'Light him home',
      region: ['far', 'ride'],
      enter: 'done',
      beacon: 'lamp',
      quiet: true,
      arrive: [cue('far/lamp'), cue('cable/lights'), { checkpoint: true }],
      beats: [alive('call', keeper, herons, swimmer, bells, fade, lesson, drift, deep, rides, call, told)],
      nudge: () => [lines.idleCall],
      done: isIn,
    },
    {
      id: 'lamp',
      goal: 'Put it out',
      region: ['far', 'ride'],
      enter: 'done',
      beacon: 'lamp',
      quiet: true,
      arrive: [cue('far/lamp'), cue('cable/lights'), { setProp: 'hood', active: true }],
      beats: [
        alive('lamp', keeper, herons, swimmer, bells, fade, lesson, drift, deep, wants, rides),
        { id: 'out', gap: 3, when: (c) => !!c.near('lamp', 14), actions: [lines.out] },
      ],
      nudge: () => [lines.idleFar],
      settle: [cue('lamp/snuff')],
      done: (c) => c.used('hood'),
    },
  ],
} satisfies Mission;

/** Until the turn it follows them here as well. */
function follow_(c: C) { if (c.counters.turned === undefined && c.counters['turn/at'] === undefined) follow(c); }
/** Down, and up again somewhere else. Only for whoever swims, and away from a hull: beside a boat the same key means the boat. */
function dive(prop: string, line: string) {
  return (c: C) => {
    const q = c.prop(prop)!, at = q.position, far = (p: { position: Vec3 }) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]);
    const who = c.players.filter((p) => p.health > 0 && p.swimming && !p.stunt).sort((a, b) => far(a) - far(b))[0];
    if (pressed(c, prop) && who && far(who) < 6) {
      c.act(cue('dive/' + line));
      c.act({ sweep: line, near: [...who.position], radius: 1.6 });
      c.counters['dived/' + line] ??= c.tick;
    }
    const can = !!who && far(who) < 5 && !boatNear(c, who.position) && (since(c, 'dived/' + line) < 0 || since(c, 'dived/' + line) > 12);
    if (q.active !== can) c.act({ setProp: prop, active: can });
  };
}
