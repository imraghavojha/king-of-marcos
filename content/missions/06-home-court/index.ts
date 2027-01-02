import type { Action, Beat, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { breaker, buzzer, camp, early, empty, flood, gone, home, left, night, ram, rowsOut, student, LEANS, unseen, zero } from './army.ts';
import { CABLES, galleries } from './board.ts';
import { course } from './pieces.ts';
import { big, fall, waySeats, wayOut, wayUp } from './fall.ts';
import { mark, since } from './host.ts';
import { ball, BARS, BEADLE, BEAT, BELT, BOX, dropped, father, FIRE, horn, HORN, hound, laces, LEASH, LINE, names, phones, PHONES, pilgrim, REGISTER, register, ring, saint, SAINT, seats, ALTAR, TUTOR, WALL, water } from './life.ts';
import { found, LOCKER, LOOK, missing, returned, wayBack } from './missing.ts';
import { have, keys, lie, loud, wake } from './keys.ts';
import { ahead, approach, back, eight, gateBar, LANES, lead, waved } from './lead.ts';
import { BREAD, LEAF, lost, pack, scent } from './scent.ts';
import { siege } from './siege.ts';
import { lines, voices } from './lines.ts';
import { when, balls, BALLS, count, enough, next, ready, things, wax } from './ready.ts';
import { answered, atFour, blow, blown, has, needs, POST2, out, ranks, shoe, CORNER, OVERLOOK, wayHorn as toBlow, wayIn } from './horn.ts';
import { quietNow, among, button, climb, cutter, EDGE, fires, FOOT, goHome, HORNS, onRoad, splice, wait, wayDown, wayHorn } from './roof.ts';
import { flat, on, up } from './small.ts';
import { fences, stout } from './pens.ts';
import { crew, cue, freeAll, bag, leave, opened, pens, strays } from './people.ts';
import { areas, court, diners, held, inHall, LINE as BRIDGE, LOCKS, seat, sides, start, WALK } from './places.ts';
import set from './set.json' with { type: 'json' };

// Eight people are locked up on a basketball court. Getting in is easy. PLAN.md has the reasons, NOTES.md says what is where.
type C = MissionContext;
/** What can be taken gives something. Where the part that answers no longer runs, there is nothing to press: the second horn hung there for the rest of the game, and the phones after the way out. */
const TENDED: Record<string, string[]> = { horn2: ['yard'], ...Object.fromEntries(['phones', 'belt', 'saint', 'horn'].map((id) => [id, ['yard', 'doors', 'keys', 'pens', 'out']])) };
const tidy = (c: C) => { for (const id in TENDED) if (!TENDED[id].includes(c.id)) on(c, id, false); };
/** Seconds since he can move: the opening shows the scoreboard for twelve, or until he skips it and walks. The plan was told over the film, and afterwards nobody said a word. */
const FILM = 12.4, free = (c: C) => since(c, 'yard/free');
const begins = (c: C) => { if (c.elapsed > FILM || c.players.some((p) => Math.hypot(p.velocity[0], p.velocity[2]) > 0.5)) mark(c, 'yard/free'); };
/** Not an event: something that lives while its act runs. */
const alive = (id: string, ...parts: ((c: C) => void)[]): Beat => ({ id, when: (c) => { seats(c); tidy(c); for (const part of parts) part(c); return false; }, actions: [] });
const once = (key: string, run: (c: C) => void) => (c: C) => { if (mark(c, key)) run(c); };
/** One box on each stair for the whole climb. Going up the other side
 * still pays. The nurse can keep bringing dressings and the janitor
 * brings his own ammunition to the bench in the blackout. */
export function supplies(c: C) {
  if (c.big !== '' || c.tick % 900 !== 30) return;
  const first = mark(c, 'bags/stands');
  for (const x of [-22.6, 22.6]) {
    if (first) bag(c, 'ammo', x, 9);
    bag(c, 'heal', x, 9.9);
  }
}
/** One box on the landing at each end of the walkway, where there is room to step round it: nobody can shoot a cable with an empty gun, and the engine helps whoever has nothing left only where enemies are near. */
const walkway = (c: C) => { for (const side of [-1, 1]) c.act({ reward: 'ammo', at: court(side * 25, WALK + 0.05, BRIDGE + 0.5) }); };
/** Somebody alone who stays down there and fights runs out of rounds, and nobody sends him up. One box on each side at the foot of the way up, once, laid there while nobody looks. */
const lone = (c: C) => { if (c.big === '' && crew(c) === 1 && c.tick % 15 === 0) for (const side of [-1, 1]) { const [x, y, z] = seat(side * 13.2, 9); if (c.counters['foot/' + side] === undefined && unseen(c, x, y, z) && mark(c, 'foot/' + side)) bag(c, 'ammo', side * 13.2, 9); } };
/** The clock is out. They hear it in this very tick: told in the next act, one whose arm was up already still struck a player after zero. */
const zeroed = (c: C) => c.used('buzzer') || (c.counters.leans ?? 0) >= LEANS * 30 || (c.counters.night !== undefined && left(c) <= 0);
/** The afternoon goes while they work. */
const dusk = (to: number) => (c: C) => { if (c.tick % 90 === 0) { const h = Math.min(to, (c.counters.hour ?? 15.2) + 0.03); if (h !== c.counters.hour) { c.counters.hour = h; c.act({ weather: 'overcast', hour: h }); } } };
/** From the lane they hear nothing in there. */
const inHere = (c: C) => { if (c.inside('hall') || c.inside('bowl')) loud(c); };
/** The nearest pen that is still shut. */
const nextPen = (c: C) => sides.filter((s) => !c.used('cell/' + s)).map((s) => ({ s, d: Math.min(...c.players.filter((p) => p.health > 0).map((p) => Math.hypot(p.position[0] - areas[`gate${s}`].center[0], p.position[2] - areas[`gate${s}`].center[2]))) })).sort((a, b) => a.d - b.d)[0]?.s;
/** What goes on by itself until the house fills. */
const life = [laces, register, pilgrim, saint, father, ring, ball, hound, horn, phones];

/** Whoever goes out again has not finished anything, and nobody chases them. The hall is always in one of the acts. The roof is in none of
 * them: whoever is sent for is put on any ground of the acts near the door he is to come by, and that would be thirteen metres above it. */
const AROUND = ['outside', 'yard', 'northSide', 'jowers'];

export default {
  // Trees of the town that grew through a stair or a floor here (tools/lab/trunks.ts).
  felled: [[645.39, 97.59]],
  id: '06-home-court', supplies: 'army', voices,
  day: 4,
  contingent: 'pilgrims',
  // In the dark one listens for the doors. Nobody rings.
  phone: false,
  start,
  yaw: Math.PI / 2,
  areas,
  course,
  set: set as unknown as Mission['set'],
  structures: [galleries, gateBar, fences],
  stout,
  objectives: [],
  setup: [
    { piece: 'upperAisle', do: 'start', in: 1 }, { piece: 'hatch', do: 'start', in: 1 },
    { weather: 'overcast', hour: 15.2 },
    ...camp,
    { spawn: { at: 'guardSouth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true, wakes: 'seen' } },
    { spawn: { at: 'guardNorth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true, wakes: 'seen' } },
    ...diners.map(({ at, yaw }, i): Action => ({ spawn: { at, yaw, unit: i === 3 ? 'sergeant' : 'levy', pose: 'eat', group: 'mess', fixed: true, wakes: 'seen' } })),
    // Behind the scorer's table and not in it: he looks at the book that lies there.
    { spawn: { at: [605.87, -36.05, 84.05], unit: 'priest', pose: 'work', group: 'mess', fixed: true, wakes: 'seen' } },
    ...sides.flatMap((s) => held[s].map((id, i): Action => ({ person: id, kind: 'prisoner', at: id === 'NW0' ? TUTOR : i ? [areas[`cell${s}`].center[0] - 0.8, areas[`cell${s}`].center[1], areas[`cell${s}`].center[2] + 0.9] : `cell${s}` }))),
    ...[...CABLES.map(({ id }) => id), 'breaker', 'motor', 'buzzer', 'register', 'ball', 'keys', 'blow', 'blow2', 'horn2', 'bread', 'throw', 'leaf', 'wave', 'bar', 'balls', 'hatch', 'splice', 'rope', 'button', 'locker', ...things.map((t) => t.id), ...sides.map((s) => 'cell/' + s)].map((id): Action => ({ setProp: id, active: false })),
    { person: 'father', kind: 'neighbour', at: WALL },
    { reward: 'bottle', at: water },
    { person: 'mascot', kind: 'neighbour', at: SAINT },
  ],
  props: [
    ...CABLES.map(({ id, at, radius }) => ({ id, at: court(...at), via: 'shot' as const, radius, actions: [] })),
    ...sides.map((s) => ({ id: 'cell/' + s, at: LOCKS[s], via: 'use' as const, radius: 2.4, says: 'Hold: open the pen', work: 1.2, actions: [cue('pen/' + s.toLowerCase())] })),
    { id: 'keys', at: BARS, via: 'use', radius: 2.1, says: 'Take the keys', repeat: true, actions: [] },
    { id: 'blow', at: HORN, via: 'use', radius: 2.4, says: 'Hold: blow the horn', work: 1.5, actions: [] },
    { id: 'blow2', at: POST2, via: 'use', radius: 2.4, says: 'Hold: blow the horn', work: 1.5, actions: [] },
    { id: 'horn2', at: POST2, via: 'use', radius: 2, says: 'Take the horn', repeat: true, actions: [] },
    { id: 'wave', at: [598.3, -35, 118.6], via: 'use', radius: 4, says: 'Wave them over', repeat: true, actions: [] },
    { id: 'locker', at: LOCKER, via: 'use', radius: 1.9, says: 'Take her inhaler', work: 0.6, actions: [] },
    { id: 'bar', at: [598.4, -35.1, 150.9], via: 'use', radius: 2.4, says: 'Hold: lift the bar', work: 1.2, actions: [] },
    // The same beam as a thing in the way, see settle() in solid.ts. Nobody uses this one.
    { id: 'gateBar', at: [598.21, -35.11, 150.94], via: 'shot', radius: 0.01, actions: [] },
    ...things.map((t) => ({ id: t.id, at: t.at, via: 'use' as const, radius: 2.2, says: t.says, work: t.work, actions: [] })),
    // The ring once more, on the same belt, and the iron box under the table it opens.
    { id: 'button', at: [605.9, -35.1, 83.2], via: 'use', radius: 2.2, says: 'Press the buzzer', work: 0.4, actions: [] },
    { id: 'balls', at: BALLS, via: 'use', radius: 2.2, says: 'Let the balls go', repeat: true, actions: [] },
    { id: 'hatch', at: [FOOT[0], FOOT[1] + 1, FOOT[2]], via: 'use', radius: 1.6, says: 'Climb', repeat: true, actions: [] },
    { id: 'splice', at: [HORNS[0], HORNS[1] + 0.9, HORNS[2]], via: 'use', radius: 2, says: 'Hold: splice the cable', work: 1.8, actions: [] },
    { id: 'rope', at: [EDGE[0], EDGE[1] + 0.9, EDGE[2]], via: 'use', radius: 2.6, says: 'Slide down', repeat: true, actions: [] },
    // In the dark. The breaker and the motor are on the wall behind the top row, the buzzer is down on the court.
    { id: 'breaker', at: seat(-26, 9.4).map((v, i) => v + (i === 1 ? 1.1 : 0)) as [number, number, number], via: 'use', radius: 2.4, says: 'Blind them', actions: [] },
    { id: 'motor', at: seat(-19.4, 7.6).map((v, i) => v + (i === 1 ? 0.8 : 0)) as [number, number, number], via: 'use', radius: 2.6, says: 'Fold the stands out', actions: [] },
    { id: 'buzzer', at: [605.9, -35.1, 83.2], via: 'use', radius: 2.6, says: 'Hold the buzzer', work: 6, actions: [] },
    // Small things, see life.ts. All of them can be left alone.
    { id: 'register', at: REGISTER, via: 'use', radius: 1.8, says: 'Take the list', repeat: true, actions: [] },
    { id: 'belt', at: [BELT[0], BELT[1] + 1.2, BELT[2] + 0.9], via: 'use', radius: 2, says: 'Stop the belt', repeat: true, actions: [] },
    { id: 'saint', at: [SAINT[0] - 0.4, SAINT[1] + 0.9, SAINT[2]], via: 'use', radius: 2.2, says: 'Talk to him', repeat: true, actions: [] },
    { id: 'coat', at: [WALL[0], WALL[1] + 0.9, WALL[2]], via: 'use', radius: 2.4, says: 'Take her coat', repeat: true, actions: [] },
    { id: 'ringBox', at: BOX, via: 'use', radius: 1.5, says: 'Take the ring', repeat: true, actions: [] },
    { id: 'ball', at: LINE, via: 'use', radius: 1.9, says: 'Shoot the ball', repeat: true, actions: [] },
    { id: 'leash', at: [LEASH[0], LEASH[1] + 0.7, LEASH[2]], via: 'use', radius: 2.2, says: 'Untie the dog', repeat: true, actions: [] },
    { id: 'horn', at: HORN, via: 'use', radius: 2, says: 'Take the horn', repeat: true, actions: [] },
    { id: 'bread', at: BREAD, via: 'use', radius: 1.7, says: 'Take the bread', repeat: true, actions: [] },
    { id: 'throw', at: BREAD, via: 'use', radius: 3, says: 'Throw it the bread', repeat: true, actions: [] },
    { id: 'leaf', at: LEAF, via: 'use', radius: 1.1, says: 'Shut the door', repeat: true, actions: [] },
    { id: 'phones', at: PHONES, via: 'use', radius: 2.2, says: 'Take the phones', repeat: true, actions: [] },
  ],
  // For three and four: a second side, and the next group while they still fight. See src/sim/second.ts and feed.ts.
  second: { pause: 6, men: 3, every: 9, press: 3, feed: { groups: 4, rest: 16, when: (c) => c.counters.wake !== undefined && ['yard', 'pens', 'missing', 'dark'].includes(c.id), units: ['levy', 'penitent', 'spearman', 'manAtArms'] } },
  acts: [
    {
      // The yard marches when a horn goes. See horn.ts.
      id: 'yard',
      goal: 'Blow their horn',
      region: AROUND,
      beacon: (c) => toBlow(c),
      arrive: [cue('film/court'), cue('names/on')],
      quiet: true,
      population: [
        { id: 'porch', kind: 'guard', pastime: true, at: [634.5, -36.1, 80.5], count: [3, 4, 5, 7], units: ['levy', 'levy', 'spearman', 'levy', 'crossbowman', 'levy', 'levy'], yaw: -Math.PI / 2 },
        { id: 'rounds', kind: 'patrol', groups: 1, count: [3, 3, 4, 5], units: ['falconer', 'dog', 'levy', 'dog', 'levy'], route: [[640, -36.1, 104], [628, -36.1, 122], [612, -36.1, 168]] },
        { id: 'bread', kind: 'guard', pastime: true, at: [569, -36.1, 81], count: [2, 2, 3, 4], units: ['porter', 'levy', 'levy', 'crossbowman'], yaw: Math.PI / 2 },
        { id: 'north', kind: 'guard', pastime: true, at: [601, -36.1, 37], count: [2, 3, 3, 4], units: ['spearman', 'levy', 'levy', 'crossbowman'], yaw: Math.PI },
        { id: 'pool', kind: 'looters', pastime: true, at: [607, -36.1, 126], count: [3, 3, 4, 5], units: ['levy', 'penitent', 'levy', 'levy', 'penitent'] },
        // Those with something else on their minds. None of them begins a fight.
        { id: 'jailer', kind: 'patrol', at: BARS, count: 1, units: ['levy'], calm: true, route: BEAT },
        { id: 'server', kind: 'patrol', at: ALTAR[0], count: 1, units: ['penitent'], calm: true, route: ALTAR },
        { id: 'pilgrim', kind: 'guard', at: BELT, count: 1, units: ['penitent'], calm: true, yaw: Math.PI },
        { id: 'beadle', kind: 'guard', at: BEADLE, count: 1, units: ['penitent'], calm: true, yaw: 0.6 },
        { id: 'hornman', kind: 'guard', at: [FIRE[0] - 0.9, FIRE[1], FIRE[2] + 0.4], count: 1, units: ['levy'], calm: true },
        { id: 'keeper', kind: 'guard', at: [PHONES[0] - 0.3, -36.1, PHONES[2] - 1.1], count: 1, units: ['levy'], calm: true, pose: 'sit' },
        ...LANES.map((l) => ({ id: l.id, kind: 'patrol' as const, at: l.route[0], count: 1, units: ['lantern' as const], calm: true as const, route: l.route })),
        { id: 'hound', kind: 'guard', at: [LEASH[0] - 0.9, LEASH[1], LEASH[2] - 0.3], count: 1, units: ['dog'], calm: true, pose: 'sit' },
      ],
      beats: [
        alive('outside', begins, names, early, strays, ...life, ranks, keys, inHere, blow),
        { id: 'four', when: (c) => free(c) > 0.8 && !has(c), actions: [lines.walk4] },
        { id: 'plan', gap: 5, when: (c) => free(c) > 5.5 && !has(c), actions: [lines.blowIt] },
        { id: 'two', gap: 3, when: (c) => needs(c) > 1 && free(c) > 8, actions: [lines.two] },
        { id: 'other', when: (c) => blown(c) < 0 && since(c, 'horn/waits') > 3.5, actions: [lines.other] },
        { id: 'names', gap: 3.5, when: (c) => free(c) > 12 && !c.work('blow') && c.counters.wake === undefined, actions: [lines.names] },
        { id: 'band', gap: 2, when: (c) => since(c, 'horn/have') > 0.4, actions: [lines.band] },
        { id: 'many', when: (c) => has(c) && !c.work('blow') && (!!c.near(OVERLOOK, 9) || !!c.near(CORNER, 9)), gap: 1.5, actions: [lines.many] },
      ],
      nudge: (c) => {
        if (blown(c) >= 0) return [];
        if (!has(c)) return [lines.idleHorn];
        if (needs(c) > 1 && !has(c, 1)) return [lines.north];
        return [lines.where];
      },
      settle: [{ setProp: 'horn', active: false }, { setProp: 'blow', active: false }, { setProp: 'blow2', active: false }],
      // Whoever has his keys without any horn does not need one.
      done: (c) => blown(c) >= 0 || have(c) || c.inside('floor'),
    },
    {
      id: 'doors',
      goal: 'Get into the arena',
      region: AROUND,
      enter: 'done',
      beacon: (c) => wayIn(c),
      quiet: true,
      beats: [
        alive('inside', names, early, strays, ...life, ranks, shoe, keys, inHere, answered, gone),
      ],
      nudge: () => [lines.idleOut],
      done: (c) => c.inside('floor'),
    },
    {
      // The one with the shoes has them on his belt.
      id: 'keys',
      // Also true once he has thrown them down and run.
      goal: 'Get the pen keys',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => c.prop('keys')?.position ?? BARS,
      quiet: true,
      beats: [
        alive('keys', names, early, strays, ...life, ranks, shoe, keys, loud, answered, atFour, gone),
        { id: 'first', when: (c) => c.elapsed > 1 && !have(c) && !lie(c) && since(c, 'shoe/out') < 0, gap: 2, actions: [lines.first] },
        { id: 'went', when: (c) => c.elapsed > 1 && !have(c) && out(c), gap: 2, actions: [lines.went] },
      ],
      nudge: (c) => (lie(c) ? undefined : [lines.idleKeys]),
      settle: [cue('keys/jingle')],
      done: have,
    },
    {
      id: 'pens',
      goal: 'Open four pens',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => { const s = nextPen(c); return s ? `gate${s}` : null; },
      quiet: true,
      // Beside the scorer's desk, on the side of the court: under it nobody could reach it.
      arrive: [{ reward: 'heal', at: court(5.8, 0, 1.3) }, { reward: 'ammo', at: 'footSE' }, { reward: 'ammo', at: 'footNW' }],
      beats: [
        // Nobody opens an iron gate without being heard. The first one is still a surprise.
        alive('pens', names, ...life, keys, approach, once('pens/shut', (c) => { for (const s of sides) if (!c.used('cell/' + s)) c.act({ setProp: 'cell/' + s, active: true }); }), loud, pens, strays, ranks, answered, atFour, gone, dusk(15.8), (c) => { if (opened(c)) wake(c); }),
      ],
      nudge: () => [lines.idlePens],
      settle: [cue('pens/open'), ...sides.map((s): Action => ({ setProp: 'cell/' + s, active: false }))],
      done: (c) => opened(c) === 4,
    },
    {
      // All eight, in two runs, past two men with lanterns. See lead.ts.
      id: 'out',
      goal: 'Out the south gate',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => ahead(c),
      quiet: 'no waves',
      population: [pack],
      beats: [
        alive('out', once('all/free', freeAll), register, saint, pilgrim, father, ring, ball, hound, phones, horn, pens, strays, gone, dusk(16.1), lead, scent),
        { id: 'fled', when: (c) => c.elapsed > 0.8 && c.counters.wake !== undefined, actions: [lines.fled] },
        { id: 'ahead', gap: 2, when: (c) => c.elapsed > 2 && !waved(c), actions: [lines.ahead] },
        { id: 'bar', when: (c) => c.work('bar') > 0.3, actions: [lines.bar] },
        { id: 'opens', when: (c) => since(c, 'out/opens') > 1.6, actions: [lines.opens] },
      ],
      nudge: () => [lines.idleOutside],
      settle: [cue('out/opens'), { setProp: 'gateBar', active: false }, cue('out/shut')],
      done: (c) => since(c, 'out/opens') > 5,
    },
    {
      // Seven. See missing.ts.
      id: 'missing',
      goal: 'Bring the student back',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => wayBack(c),
      quiet: true,
      population: LOOK.map((l) => ({ id: l.id, kind: 'patrol' as const, at: l.route[0], count: 1, units: ['lantern' as const], calm: true as const, route: l.route })),
      beats: [
        alive('missing', once('all/free', freeAll), register, father, ring, ball, hound, pens, strays, gone, dusk(16.3), missing, lost),
        { id: 'seven', when: (c) => c.elapsed > 2.5, actions: [lines.seven] },
        { id: 'round', gap: 1, when: (c) => since(c, 'one/runs') > 2.5, actions: [lines.round] },
      ],
      nudge: (c) => (found(c) ? undefined : [lines.idleMissing]),
      settle: [cue('one/home')],
      done: (c) => returned(c),
    },
    {
      // They come home by the same road. There is no other house, so this one has to hold. See ready.ts.
      id: 'ready',
      goal: 'Barricade the hall',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => next(c),
      quiet: true,
      arrive: [cue('host/returns')],
      beats: [
        alive('ready', once('all/free', freeAll), back, register, father, ring, ball, hound, dropped, supplies, pens, strays, gone, ram, ready, lost, dusk(16.4)),
        { id: 'horn', when: (c) => c.elapsed > 1.5, actions: [lines.horn] },
        { id: 'shut', gap: 3, when: (c) => c.elapsed > 6, actions: [lines.shut] },
        { id: 'fortress', gap: 3, when: (c) => c.elapsed > 10, actions: [lines.fortress] },
      ],
      nudge: () => [lines.idleReady],
      settle: [cue('host/doors')],
      // Whoever goes up on the bridge has decided for himself.
      done: (c) => enough(c) || (count(c) > 0 && c.inside('bridge')),
    },
    {
      // One hole is left, and it is the big one. One way, and it is up. See fall.ts.
      id: 'board',
      goal: 'Drop the scoreboard',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => (c.big === '' ? wayUp(c) : wayOut(c)),
      pressure: { limit: 4, rest: [30, 45], mobs: false, specials: false },
      arrive: [cue('dock/ram'), ...CABLES.map(({ id }): Action => ({ setProp: id, active: false }))],
      beats: [
        alive('board', once('all/free', freeAll), once('bags/walkway', walkway), back, ready, register, father, ring, ball, hound, dropped, supplies, lone, pens, strays, gone, siege, flood, fall, dusk(16.6)),
        { id: 'plan', gap: 3, when: (c) => c.elapsed > 1.5 && c.big === '', actions: [lines.plan] },
        // Once more for somebody alone who is still down on the court after twenty seconds.
        { id: 'again', gap: 3, when: (c) => c.elapsed > 21.5 && c.big === '' && crew(c) === 1 && inHall(c.players[0].position)[1] < 5, actions: [lines.plan] },
      ],
      big,
      nudge: (c) => (c.big === '' ? [lines.idleUp] : undefined),
      settle: [cue('board/lies')],
      done: (c) => c.big === 'over',
    },
    {
      id: 'dark',
      goal: 'Hold out until zero',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => (c.counters.night !== undefined && left(c) < 3 ? null : when(c) ? BALLS : waySeats(c) ?? 'seats'),
      pressure: { limit: 8, mobs: false, specials: false },
      quiet: true,
      arrive: [cue('strahan/dark'), cue('clock/run'), ...['motor', 'buzzer'].map((id): Action => ({ setProp: id, active: true }))],
      beats: [
        alive('dark', once('all/free', freeAll), back, ready, wax, balls, register, father, ring, ball, hound, once('sat/down', sitDown), once('bags/dark', (c) => { bag(c, 'ammo', -22.6, 5); bag(c, 'heal', -22.6, 7); }), (c) => { if (c.elapsed > 38 && mark(c, 'bags/more')) bag(c, 'ammo', -22.6, 5); }, pens, strays, fall, flood, night, breaker, buzzer, student, rowsOut, dusk(17.4), (c) => { if (zeroed(c) && c.players.some((p) => p.health > 0)) wait(c); }),
        { id: 'lights', when: (c) => c.elapsed > 1.5, actions: [lines.dark] },
        { id: 'clock', gap: 3, when: (c) => c.elapsed > 4, actions: [lines.clock] },
        { id: 'listen', gap: 4, when: (c) => c.elapsed > 15, actions: [lines.listen] },
        { id: 'when', when, actions: [lines.when] },
        { id: 'rows', gap: 4, when: (c) => c.elapsed > 22 && !when(c) && !c.used('motor'), actions: [lines.rows] },
        { id: 'lean', gap: 5, when: (c) => c.elapsed > 42, actions: [lines.buzzer] },
      ],
      nudge: () => [lines.idleDark],
      done: zeroed,
    },
    {
      // Zero, and nobody goes home. See roof.ts.
      id: 'zero',
      goal: 'Press the buzzer',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => (quietNow(c) ? 'scorer' : null),
      quiet: true,
      arrive: [cue('zero/nothing'), ...['breaker', 'motor', 'buzzer', 'balls'].map((id): Action => ({ setProp: id, active: false }))],
      beats: [
        alive('zero', once('all/free', freeAll), once('sat/down', sitDown), back, register, father, ring, ball, hound, pens, strays, fall, wait, among, button, dusk(17.45)),
        // First what keeps somebody from shooting: it came four seconds after zero, and the blind player had put seven bullets into a man who waited like everybody else.
        { id: 'still', when: (c) => c.elapsed > 0.4 && since(c, 'wait/over') < 0, actions: [lines.still] },
        { id: 'nothing', gap: 2, when: (c) => c.elapsed > 4, actions: [lines.nothing] },
      ],
      nudge: () => [lines.idleZero],
      done: (c) => since(c, 'zero/click') > 3.6,
    },
    {
      // It is cut, up there. See roof.ts.
      id: 'roof',
      goal: 'Climb to the horn',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => wayHorn(c),
      quiet: true,
      arrive: [cue('horns/dead'), ...['breaker', 'motor', 'buzzer', 'balls', 'button'].map((id): Action => ({ setProp: id, active: false }))],
      beats: [
        alive('roof', once('all/free', freeAll), once('sat/down', sitDown), back, register, father, ring, ball, hound, pens, strays, fall, fires, wait, among, cutter, climb, splice, dusk(17.5)),
        { id: 'cut', when: (c) => c.elapsed > 0.6, actions: [lines.cut] },
        { id: 'hatch', gap: 2, when: (c) => since(c, 'roof/up') > 1.2, actions: [lines.hatch] },
      ],
      nudge: () => [lines.idleRoof],
      done: (c) => c.used('splice'),
    },
    {
      id: 'star',
      goal: 'Gather at the star',
      region: ['hall', 'bowl', ...AROUND],
      enter: 'done',
      beacon: (c) => wayDown(c) ?? areas.star.center,
      quiet: true,
      pace: 'walk',
      settle: [cue('front/coats')],
      arrive: [cue('strahan/power'), cue('front/open'), ...['breaker', 'motor', 'buzzer', 'balls', 'splice'].map((id): Action => ({ setProp: id, active: false }))],
      beats: [
        alive('star', once('all/free', freeAll), once('sat/down', sitDown), register, father, ring, ball, hound, strays, zero, fall, climb, home, goHome, onRoad, leave),
        { id: 'rope', gap: 3, when: (c) => since(c, 'zero') > 3 && !!wayDown(c), actions: [lines.rope] },
        { id: 'same', when: (c) => since(c, 'zero') > 2, actions: [lines.same] },
        { id: 'walk', gap: 6, when: (c) => since(c, 'zero') > 5, actions: [lines.walk] },
      ],
      nudge: () => [lines.idleStar],
      // Whoever has gone for a drink does not keep the others here for ever. With everybody here it goes on once he has had her in his arms, or after 14 s if he does not come.
      done: (c) => { const up = c.players.filter((p) => p.health > 0), there = up.filter((p) => Math.hypot(p.position[0] - areas.star.center[0], p.position[2] - areas.star.center[2]) < 7); if (c.id === 'star' && there.length && since(c, 'there') < 0) c.counters.there = c.tick; return since(c, 'zero') > 4 && there.length > 0 && ((there.length === c.players.length && (since(c, 'father/meets') > 8 || since(c, 'there') > 14)) || since(c, 'there') > 25); },
    },
  ],
} satisfies Mission;

/** Begun here by a save or by somebody who skipped the rest: the stands are shut and the board lies in the tunnel, and has for a while. */
function sitDown(c: C) {
  if (c.piece('board') > 0) return;
  for (const key of ['board/lay', 'board/hits', 'board/near', 'board/shock', 'board/swings', 'board/lies', 'rows/loose', 'rows/shut']) mark(c, key);
  empty(c);
  for (const piece of ['board', 'span', 'rowsSouth', 'rowsNorth', 'slideSouth', 'slideNorth']) c.act({ piece, do: 'done' });
  c.act({ piece: 'joint', do: 'remove' });
  c.counters.flood = c.tick;
  c.counters['flood/shut'] = c.tick;
}
