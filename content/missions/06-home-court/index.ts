import type { Action, Beat, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { breaker, buzzer, camp, early, empty, flood, gone, home, left, march, night, ram, rowsOut, student, LEANS, zero } from './army.ts';
import { course, galleries } from './board.ts';
import { big, fall, wayOut, wayUp } from './fall.ts';
import { mark, since } from './host.ts';
import { lines } from './lines.ts';
import { cue, freeAll, bag, leave, opened, pens, strays } from './people.ts';
import { areas, diners, held, seat, sides, start } from './places.ts';

// Eight people are locked up on a basketball court. Getting in is easy. PLAN.md has the reasons, NOTES.md says what is where.
type C = MissionContext;
/** Not an event: something that lives while its act runs. */
const alive = (id: string, ...parts: ((c: C) => void)[]): Beat => ({ id, when: (c) => { for (const part of parts) part(c); return false; }, actions: [] });
const once = (key: string, run: (c: C) => void) => (c: C) => { if (mark(c, key)) run(c); };
/** A name over the loudspeakers, badly, every nine seconds. Nobody answers. */
const names = (c: C) => { if (c.tick % 270 === 60) c.act(cue('names/' + (Math.floor(c.tick / 270) % 8))); };
/** On the way up, on both sides, for as long as it takes: nobody stands up there with nothing in the gun. */
const supplies = (c: C) => { if (c.big === '' && c.tick % 900 === 30) for (const x of [-22.6, 22.6]) { bag(c, 'ammo', x, 9); bag(c, 'heal', x, 9.9); } };
/** The afternoon goes while they work. */
const dusk = (to: number) => (c: C) => { if (c.tick % 90 === 0) { const h = Math.min(to, (c.counters.hour ?? 15.2) + 0.03); if (h !== c.counters.hour) { c.counters.hour = h; c.act({ weather: 'overcast', hour: h }); } } };
/** The nearest pen that is still shut. */
const nextPen = (c: C) => sides.filter((s) => !c.used('cell/' + s)).map((s) => ({ s, d: Math.min(...c.players.filter((p) => p.health > 0).map((p) => Math.hypot(p.position[0] - areas[`gate${s}`].center[0], p.position[2] - areas[`gate${s}`].center[2]))) })).sort((a, b) => a.d - b.d)[0]?.s;
const wake: Action[] = [{ group: 'towers', pose: 'join' }, { group: 'mess', pose: 'join' }];

/** Whoever goes out again has not finished anything, and nobody chases them. The hall is always in one of the acts. */
const AROUND = ['outside', 'yard', 'northSide', 'jowers'];

export default {
  id: '06-home-court',
  day: 4,
  contingent: 'pilgrims',
  // In the dark one listens for the doors. Nobody rings.
  phone: false,
  start,
  yaw: Math.PI / 2,
  areas,
  course,
  structures: [galleries],
  objectives: [],
  setup: [
    { weather: 'overcast', hour: 15.2 },
    ...camp,
    { spawn: { at: 'guardSouth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true, wakes: 'seen' } },
    { spawn: { at: 'guardNorth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true, wakes: 'seen' } },
    ...diners.map(({ at, yaw }, i): Action => ({ spawn: { at, yaw, unit: i === 3 ? 'sergeant' : 'levy', pose: 'eat', group: 'mess', fixed: true, wakes: 'seen' } })),
    { spawn: { at: 'scorer', unit: 'priest', pose: 'work', group: 'mess', fixed: true, wakes: 'seen' } },
    ...sides.flatMap((s) => held[s].map((id, i): Action => ({ person: id, kind: 'prisoner', at: i ? [areas[`cell${s}`].center[0] - 0.8, areas[`cell${s}`].center[1], areas[`cell${s}`].center[2] + 0.9] : `cell${s}` }))),
    ...['breaker', 'motor', 'buzzer'].map((id): Action => ({ setProp: id, active: false })),
  ],
  props: [
    ...sides.map((s) => ({ id: 'cell/' + s, at: `gate${s}`, via: 'use' as const, radius: 2.4, actions: [cue('pen/' + s.toLowerCase())] })),
    // In the dark. The breaker and the motor are on the wall behind the top row, the buzzer is down on the court.
    { id: 'breaker', at: seat(-26.4, 9.4).map((v, i) => v + (i === 1 ? 1.1 : 0)) as [number, number, number], via: 'use', radius: 2.4, actions: [] },
    { id: 'motor', at: seat(-19.4, 7.6).map((v, i) => v + (i === 1 ? 0.8 : 0)) as [number, number, number], via: 'use', radius: 2.6, actions: [] },
    { id: 'buzzer', at: [605.9, -35.1, 83.2], via: 'use', radius: 2.6, work: 11, actions: [] },
  ],
  acts: [
    {
      id: 'doors',
      goal: 'Get inside',
      region: AROUND,
      beacon: (c) => (c.near('passage', 45) && !c.near('front', 45) ? 'lockers' : 'front'),
      arrive: [cue('film/court'), cue('names/on')],
      pressure: { limit: 8, rest: [30, 50] },
      population: [
        { id: 'porch', kind: 'guard', at: [634.5, -36.1, 80.5], count: [3, 4, 5, 7], units: ['levy', 'levy', 'spearman', 'levy', 'crossbowman', 'levy', 'levy'], yaw: -Math.PI / 2 },
        { id: 'rounds', kind: 'patrol', groups: 1, count: [3, 3, 4, 5], units: ['falconer', 'dog', 'levy', 'dog', 'levy'], route: [[640, -36.1, 104], [628, -36.1, 122], [612, -36.1, 168]] },
        { id: 'bread', kind: 'guard', at: [569, -36.1, 81], count: [2, 2, 3, 4], units: ['porter', 'levy', 'levy', 'crossbowman'], yaw: Math.PI / 2 },
        { id: 'north', kind: 'guard', at: [601, -36.1, 37], count: [2, 3, 3, 4], units: ['spearman', 'levy', 'levy', 'crossbowman'], yaw: Math.PI },
        { id: 'pool', kind: 'looters', at: [607, -36.1, 126], count: [3, 3, 4, 5], units: ['levy', 'penitent', 'levy', 'levy', 'penitent'] },
      ],
      beats: [
        alive('outside', names, early, strays),
        { id: 'names', when: (c) => c.elapsed > 14, actions: [lines.names] },
        { id: 'many', when: (c) => !!c.looks('camp', 90), gap: 3, actions: [lines.many] },
        { id: 'back', when: (c) => c.elapsed > 32 && !c.near('front', 14), gap: 6, actions: [lines.back] },
        { id: 'bread', when: (c) => !!c.near('dock', 26), gap: 3, actions: [lines.bread] },
      ],
      nudge: () => [lines.idleOut],
      done: (c) => c.inside('hall'),
    },
    {
      id: 'pens',
      goal: 'Open four pens',
      region: ['hall', ...AROUND],
      beacon: (c) => { const s = nextPen(c); return s ? `gate${s}` : null; },
      pressure: { limit: 9, rest: [20, 32], mobs: false },
      arrive: [{ reward: 'heal', at: 'scorer' }, { reward: 'ammo', at: 'footSE' }, { reward: 'ammo', at: 'footNW' }],
      beats: [
        alive('pens', pens, strays, march, gone, dusk(15.8), (c) => { if ((c.inside('floor') || opened(c)) && mark(c, 'wake')) for (const a of wake) c.act(a); }),
        { id: 'march', when: (c) => c.elapsed > 4, actions: [lines.march] },
        { id: 'first', when: (c) => !opened(c) && !!c.near('court', 11), gap: 2, actions: [lines.first] },
      ],
      nudge: () => [lines.idlePens],
      settle: [cue('pens/open'), ...sides.map((s): Action => ({ setProp: 'cell/' + s, active: false }))],
      done: (c) => opened(c) === 4,
    },
    {
      // They are back, and there is no other house. One way, and it is up. See fall.ts.
      id: 'board',
      goal: 'Drop the scoreboard',
      region: ['hall', ...AROUND],
      enter: 'done',
      beacon: (c) => (c.big === '' ? wayUp(c) : wayOut(c)),
      pressure: { limit: 4, rest: [30, 45], mobs: false, specials: false },
      arrive: [cue('host/returns')],
      beats: [
        alive('board', once('all/free', freeAll), supplies, pens, strays, gone, ram, flood, fall, dusk(16.6)),
        { id: 'horn', when: (c) => c.elapsed > 1.5, actions: [lines.horn] },
        { id: 'shut', gap: 3, when: (c) => c.elapsed > 6 && c.big === '', actions: [lines.shut] },
        { id: 'plan', gap: 3, when: (c) => c.elapsed > 9 && c.big === '', actions: [lines.plan] },
      ],
      big,
      nudge: (c) => (c.big === '' ? [lines.idleUp] : undefined),
      settle: [cue('board/lies')],
      done: (c) => c.big === 'over',
    },
    {
      id: 'dark',
      goal: 'Hold until zero',
      region: ['hall', ...AROUND],
      enter: 'done',
      beacon: (c) => (c.counters.night !== undefined && left(c) < 3 ? null : 'seats'),
      pressure: { limit: 8, mobs: false, specials: false },
      quiet: true,
      arrive: [cue('strahan/dark'), cue('clock/run'), ...['breaker', 'motor', 'buzzer'].map((id): Action => ({ setProp: id, active: true }))],
      beats: [
        alive('dark', once('all/free', freeAll), once('sat/down', sitDown), once('bags/dark', (c) => { bag(c, 'ammo', -22.6, 5); bag(c, 'heal', -22.6, 7); }), (c) => { if (c.elapsed > 38 && mark(c, 'bags/more')) bag(c, 'ammo', -22.6, 5); }, pens, strays, fall, flood, night, breaker, buzzer, student, rowsOut, dusk(17.4)),
        { id: 'lights', when: (c) => c.elapsed > 1.5, actions: [lines.dark] },
        { id: 'clock', gap: 3, when: (c) => c.elapsed > 4, actions: [lines.clock] },
        { id: 'listen', gap: 4, when: (c) => c.elapsed > 15, actions: [lines.listen] },
        { id: 'rows', gap: 4, when: (c) => c.elapsed > 24 && !c.used('motor'), actions: [lines.rows] },
        { id: 'lean', gap: 5, when: (c) => c.elapsed > 42, actions: [lines.buzzer] },
      ],
      nudge: () => [lines.idleDark],
      settle: [cue('buzzer/zero')],
      done: (c) => c.used('buzzer') || (c.counters.leans ?? 0) >= LEANS * 30 || (c.counters.night !== undefined && left(c) <= 0),
    },
    {
      id: 'star',
      goal: 'Everybody to the star',
      region: ['hall', ...AROUND],
      enter: 'done',
      beacon: 'star',
      quiet: true,
      pace: 'walk',
      arrive: [cue('strahan/power'), cue('front/open'), ...['breaker', 'motor', 'buzzer'].map((id): Action => ({ setProp: id, active: false }))],
      beats: [
        alive('star', once('all/free', freeAll), strays, zero, fall, home, leave),
        { id: 'same', when: (c) => since(c, 'zero') > 2, actions: [lines.same] },
        { id: 'walk', gap: 3, when: (c) => since(c, 'zero') > 5, actions: [lines.walk] },
      ],
      nudge: () => [lines.idleStar],
      settle: [cue('front/coats')],
      // Whoever has gone for a drink does not keep the others here for ever.
      done: (c) => { const up = c.players.filter((p) => p.health > 0), there = up.filter((p) => Math.hypot(p.position[0] - areas.star.center[0], p.position[2] - areas.star.center[2]) < 7); if (there.length && since(c, 'there') < 0) c.counters.there = c.tick; return since(c, 'zero') > 4 && there.length > 0 && (there.length === c.players.length || since(c, 'there') > 25); },
    },
  ],
} satisfies Mission;

/** Begun here by a save or by somebody who skipped the rest: the stands are shut and the board lies in the tunnel. */
function sitDown(c: C) {
  if (c.piece('board') > 0) return;
  empty(c);
  for (const piece of ['board', 'span', 'rowsSouth', 'rowsNorth']) c.act({ piece, do: 'start' });
  c.act({ piece: 'joint', do: 'remove' });
  c.counters.flood = c.tick;
  c.counters['flood/shut'] = c.tick;
  c.counters['rows/shut'] = c.tick;
}
