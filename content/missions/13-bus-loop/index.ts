import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { areas, busYaw, groups, ids, start, starts, structures } from './places.ts';
import { ahead, board, called, calm, coach, everybody, people, pickup, place, queued, ride, climb, downstairs, upstairs, volley } from './crowd.ts';
import { COMES, aboard, bridge, course, down, edge, errand, posts, rolled, rolling, tower, AFTER, LADDERS, NEARER, OVER, SIGN, STANDS } from './bridge.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines, voices } from './lines.ts';
import { drive, gawk, jolt } from './home.ts';
import { life, lifeProps, lifeSetup } from './life.ts';
import { aside, bearer, turnProps, turnSetup } from './turn.ts';
import set from './set.json' with { type: 'json' };

// Eighteen people, one bus, and a siege tower. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
/** A walker under the desk cannot see the west doors. Call from the
 * half landing, then lead them up the return flight. The outside route
 * has its own lights and should never call anybody back into the hall. */
function vault(c: C) {
  const here = c.players.filter(p => p.health > 0 && p.vehicle === null &&
    Math.hypot(p.position[0] + 544, p.position[2] - 6.5) < 22);
  const low = here.some(p => p.position[1] > 4 && p.position[1] < 7.8);
  if (low && mark(c, 'vault/call')) {
    c.act(cue('vault/call'));
    c.act(lines.landing);
  }
  const age = since(c, 'vault/call');
  // The horn is already sounding every 21 seconds. Below the high
  // windows it comes through the stairwell, not the wall behind them.
  if (c.tick % 630 === 580 && (age < 0 || age > 3)) c.act(cue(low ? 'vault/echo' : 'bus/horn'));
  if (age < 0) return;
  // A crew still fighting below the landing hears the men regroup on
  // the food court side. Send one squad through the usual out-of-sight
  // muster, with the same population limit and entry rules as the street.
  if (low && age > 20 && c.counters['vault/rally'] === undefined && c.tick % 15 === 0) {
    const g = host(c);
    if (g.s.director.enabled && !g.s.acts.sends.length && g.runtime.remaining(undefined, { center: [-544, 6.5, 6.5], radius: 14, height: 4 }) <= 1 && mark(c, 'vault/rally')) {
      c.act(cue('vault/rally'));
      c.act({ send: c.players.length > 1 ? ['spearman', 'levy', 'looter'] : ['spearman', 'levy'],
        contingent: 'redBoar', from: 'georgys', group: 'vault/relief' });
    }
  }
  const climbs = here.some(({ position: [x, y, z] }) => y > 6.05 && y < 9.85 && Math.hypot(x + 544, z - 6.5) < 4.5);
  if (age >= 1.6 && climbs && mark(c, 'vault/lead')) c.act(cue('vault/lead'));
  if (low && age > 12 && mark(c, 'vault/light')) {
    c.act(cue('vault/light'));
    c.act(lines.light);
  }
  if (since(c, 'vault/lead') > 2 && here.some(({ position: [x, y, z] }) =>
      Math.abs(y - 9.56) < 0.45 && Math.hypot(x + 546, z - 9) < 5) && mark(c, 'vault/west')) c.act(cue('vault/west'));
}


const looting: Encounter[] = [
  { id: 'cartmen', contingent: 'redBoar', units: ['looter', 'looter', 'crossbowman'] },
  { id: 'snatchers', contingent: 'redBoar', units: ['hookman', 'netter', 'looter'] },
  { id: 'wet', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy', 'penitent'] },
];
const works: Encounter[] = [
  { id: 'crewmen', contingent: 'guild', units: ['engineer', 'manAtArms', 'climber'] },
  { id: 'fuses', contingent: 'guild', units: ['sapper', 'manAtArms', 'climber', 'engineer'] },
  { id: 'cover', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy'] },
];
const chase: Encounter[] = [
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry', 'cavalry'] },
  { id: 'road', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy', 'manAtArms', 'levy'] },
];

/** Whoever is still inside, the nearest first. Then the bus. */
const nearestGroup = (c: C) => {
  const me = c.players.find((p) => p.health > 0)?.position ?? start;
  const left = ids.filter((id) => !called(c, id)).map((id) => {
    const at = place(c, id);
    return { id, at, distance: Math.hypot(at[0] - me[0], at[1] - me[1], at[2] - me[2]) };
  });
  return left.sort((a, b) => a.distance - b.distance)[0];
};
/** Walk their escape path backwards through the west doors and the gap in
 * the barrier. A direct target inside Jackson sits behind two walls. */
export function entrance(id: 'jackson' | 'ballroom', at: Vec3): Vec3 {
  const way = groups[id].way;
  const distance = (to: Vec3) => Math.hypot(at[0] - to[0], 2 * (at[1] - to[1]), at[2] - to[2]);
  // Aim at the far end of the nearest segment, not its nearest vertex.
  // Otherwise the target flips back a couple of steps into each long leg.
  let nearest = way.length - 2, best = Infinity;
  for (let i = nearest; i >= 0; i--) {
    const [x, y, z] = way[i], [X, Y, Z] = way[i + 1];
    const dx = X - x, dy = Y - y, dz = Z - z;
    const t = Math.max(0, Math.min(1, ((at[0] - x) * dx + 4 * (at[1] - y) * dy + (at[2] - z) * dz) /
      Math.max(0.01, dx * dx + 4 * dy * dy + dz * dz)));
    const d = distance([x + t * dx, y + t * dy, z + t * dz]);
    if (d < best) { best = d; nearest = i; }
  }
  while (nearest > 0 && distance(way[nearest]) < 1.6) nearest--;
  return way[nearest];
}
function next(c: C) {
  const other = aside(c), goal = host(c).s.objective;
  // Keep the destination while rounding the bus, even if another group
  // briefly becomes closer across a wall. Visiting any group still works.
  const waiting = ids[c.counters['queue/heading']];
  const group = waiting && !called(c, waiting) ? { id: waiting, at: place(c, waiting) } : nearestGroup(c);
  if (group) c.counters['queue/heading'] = ids.indexOf(group.id);
  if (goal?.id === 'queue') goal.goal = other ? (bearer(c) >= 0 ? 'Lead them away' : 'Clear the bus stop') :
    !group ? 'Cover the students' : group.id === 'deck' ? 'Search the garage roof' :
    group.id === 'ballroom' ? 'Reach the ballroom' : 'Jackson, second floor';
  if (other) return other;
  if (!group) return coach(c)?.position ?? areas.bus.center;
  if (group.id === 'deck') return upstairs(c, group.at);
  return entrance(group.id, c.players.find(p => p.health > 0)?.position ?? start);
}
// The garage stair is closer from the bus. Do not tell a crew headed
// there to turn back to Jackson or sound the horn behind them.
const jacksonFirst = (c: C) => called(c, 'ballroom') && !called(c, 'jackson') && !called(c, 'deck') &&
  (ids[c.counters['queue/heading']] ?? nearestGroup(c)?.id) === 'jackson';
const reminder = (c: C, beat: string, line: Action) => {
  if (host(c).s.acts.beats['queue/' + beat] || !mark(c, 'reminded/' + beat)) return [];
  return [line];
};
const towerParts = [
  alive('people', people),
  alive('posts', (c) => posts(c, ids.every((id) => called(c, id)))),
  alive('volley', volley),
  alive('tower', tower),
  // It comes whatever they do, and it takes a minute and a half. Both acts have these, and each thing happens once.
  { id: 'rolls', when: (c: C) => c.elapsed > (c.id === 'queue' ? 24 : 0) && mark(c, 'rolls'), actions: [{ piece: 'roller', do: 'start' }, cue('tower/creak')] },
  { id: 'crew', when: (c: C) => c.piece('roller') > 38 && mark(c, 'crew'), actions: [{ send: ['engineer', 'manAtArms', 'manAtArms', 'sapper'], from: 'driveNorth', group: 'crew' }] },
] satisfies Beat[];

export default {
  // An oak of the town, 98 cm thick, came up through the broad stair from the mall to the porch.
  felled: [[-515.66, 32.18], [-680.34, -91.61]],
  id: '13-bus-loop', supplies: 'army', voices,
  day: 12,
  firmHorses: true,
  contingent: 'guild',
  start,
  starts,
  yaw: 1.5,
  approach(act, [x, , z]) {
    if (act !== 'rain' || x < -500 || x > -462 || z < 24 || z > 57) return null;
    if (x > -476) return { at: [-487.5, 7.45, 35], pull: 0.35, wider: 4, back: 0 };
    // The camera passes under the canopy between the first two stair lights.
    // Come closer here, with no steering as the player takes the turn.
    return { at: [-505, 8.35, 36], pull: 0, wider: 6, back: -0.85 };
  },
  areas,
  set: set as unknown as Mission['set'],
  structures,
  // The army's things on the plaza where it begins: a hitching rail, a trough, a cart, a cold cooking spot.
  heroSets: { 'west-elliott-b': { occupied: true } },
  course: { ...course, pieces: [...course.pieces!, jolt] },
  weapons: ['battleRifle', 'doubleBarrel', 'knife'],
  objectives: [],
  setup: [
    { weather: 'storm', hour: 17.08 },
    { vehicle: 'bus', at: 'bus', yaw: busYaw, tag: 'coach' },
    ...ids.map((id): Action => ({ person: id, kind: 'student', at: groups[id].way[0] })),
    { setProp: 'eye', active: false }, ...LADDERS.map(({ id }) => ({ setProp: id, active: false })),
    { reward: 'heal', at: 'desk' },
    { reward: 'ammo', at: 'georgys' },
    { reward: 'ammo', at: 'dock' },
    { reward: 'heal', at: 'games' },
    { reward: 'grenadeLauncher', at: 'launcher' },
    { reward: 'ammo', at: 'lowDeck' },
    ...lifeSetup, ...turnSetup,
  ],
  // The only iron eye that will hold the cable is on their side.
  props: [
    { id: 'eye', at: aboard(0, 13.1, 2.1), via: 'use', radius: 2.8, says: 'Attach the cable', work: 1.3, actions: [cue('hook/on')] },
    // Whoever puts a shoulder to it is rid of that ladder, and of everybody on it.
    ...LADDERS.map(({ id, a }) => ({ id, at: edge(a, 0.05, 26.3), via: 'use' as const, radius: 2.7, says: 'Push ladder off', work: 0.7, actions: [cue(id + '/topple')] })),
    ...lifeProps, ...turnProps,
  ],
  // One warned shot or throw from the side at a time, also for somebody alone. See src/sim/second.ts.
  second: { from: 1, pause: 12, bows: 0, men: 2 },
  acts: [
    {
      id: 'rain',
      goal: 'Follow the bus horn',
      // Time to look. The director wakes when somebody has been seen, was loud, or has got going.
      quiet: true,
      region: ['mall', 'south', 'centre', 'under', 'back'],
      beacon: 'bus',
      arrive: [cue('film/rain'), cue('bus/horn')],
      population: [
        { id: 'fire', kind: 'camp', pastime: true, at: 'porch', count: [5, 6, 8, 9], units: ['levy', 'spearman', 'levy', 'priest'], contingent: 'pilgrims' },
        { id: 'mall', kind: 'patrol', pastime: true, at: 'mallMid', count: [3, 4, 5, 6], contingent: 'pilgrims' },
        { id: 'west', kind: 'patrol', pastime: true, at: 'mallWest', count: [3, 4, 4, 5], contingent: 'redBoar', units: ['sergeant', 'crossbowman', 'levy'] },
        { id: 'bows', kind: 'guard', at: 'gallery', count: [2, 2, 3, 4], units: ['crossbowman'], contingent: 'redBoar' },
        { id: 'shop', kind: 'looters', pastime: true, at: 'shop', count: [3, 3, 4, 5], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'market', kind: 'looters', pastime: true, at: 'market', count: [2, 3, 4, 4], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'kitchen', kind: 'camp', pastime: true, at: 'food', count: [4, 5, 6, 7], contingent: 'redBoar', units: ['levy', 'looter', 'levy', 'crossbowman'] },
        { id: 'booths', kind: 'stragglers', pastime: true, at: 'georgys', groups: 2, contingent: 'pilgrims' },
        { id: 'hall', kind: 'guard', at: 'desk', count: [2, 3, 3, 4], units: ['manAtArms', 'spearman'] },
        { id: 'bowlmen', kind: 'camp', pastime: true, at: 'bowl', count: [3, 4, 5, 6], contingent: 'pilgrims' },
        { id: 'landing', kind: 'guard', pastime: true, at: [-545.7, 14.27, 12], count: [2, 2, 3, 3], units: ['spearman', 'levy'] },
        { id: 'papers', kind: 'looters', pastime: true, at: 'offices', count: [2, 2, 3, 3], units: ['looter', 'levy'], contingent: 'redBoar' },
        { id: 'dance', kind: 'camp', pastime: true, at: 'grand', count: [5, 6, 7, 9], contingent: 'pilgrims' },
      ],
      pressure: { limit: 6, rest: [26, 40], mix: looting, bands: looting.map(o => o.id), goals: ['kill', 'cut'], mobs: false },
      beats: [
        // Not a beat that happens again and again: that would count as progress, and nobody would ever be told where to go.
        alive('posts', (c) => posts(c, false)),
        alive('again', vault),
        { id: 'who', when: (c) => c.elapsed > 14, actions: [lines.horn] },
        // The bus is out of sight for the whole act. Its horn, and with it where that comes from: forty-five seconds without a word was too long.
        { id: 'whither', when: (c) => c.elapsed > 21 && since(c, 'whither/horn') > 1.2, actions: [lines.idleRain] },
        alive('whither/calls', (c) => { if (c.elapsed > 19.8 && !c.near('bus', 45) && mark(c, 'whither/horn')) c.act(cue('bus/horn')); }),
        {
          id: 'awake',
          when: (c) => c.elapsed > 16 && (c.seen || c.noise > 20 || c.elapsed > 75),
          actions: [{ director: true }],
        },
        { id: 'candles', gap: 4, when: (c) => (!!c.near('shop', 14) && !!c.looks('shop', 16)) || (!!c.near('market', 12) && !!c.looks('market', 14)), actions: [lines.looters] },
        alive('people', people),
        alive('tower', tower),
        alive('life', life),
      ],
      nudge: () => [lines.idleRain, cue('bus/horn')],
      done: (c) => !!c.near('bus', 16),
    },
    {
      id: 'queue',
      goal: 'Bring eighteen to bus',
      // Not the Mall: nobody has to go back there, and its people would fill up the queue's act.
      region: ['loop', 'garage', 'jackson', 'centre', 'under', 'back'],
      beacon: next,
      arrive: [cue('bus/lamps')],
      population: [
        { id: 'archers', kind: 'guard', at: 'driveNorth', count: [2, 3, 4, 5], units: ['crossbowman', 'pavise'], contingent: 'redBoar' },
        { id: 'ramp', kind: 'guard', pastime: true, at: 'rampDeck', count: [2, 3, 4, 4], units: ['manAtArms', 'crossbowman'] },
        { id: 'under', kind: 'patrol', pastime: true, at: 'lowDeck', count: [3, 4, 5, 5], units: ['engineer', 'manAtArms', 'levy'] },
        { id: 'deckmen', kind: 'guard', pastime: true, at: 'topDeck', count: [2, 2, 3, 4], units: ['climber', 'levy'] },
        { id: 'lobbymen', kind: 'looters', pastime: true, at: 'games', count: [3, 3, 4, 5], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        { id: 'pickets', kind: 'guard', at: 'driveWest', count: [4, 5, 6, 8], units: ['manAtArms', 'levy', 'levy'] },
        { id: 'street', kind: 'patrol', pastime: true, at: 'matthews', count: [3, 4, 5, 6], contingent: 'pilgrims' },
      ],
      pressure: { limit: 6, rest: [26, 38], mix: works, goals: ['kill', 'hold', 'cut'], mobs: false },
      beats: [
        ...towerParts,
        alive('life', life),
        { id: 'count', when: (c) => !!c.near('bus', 14) && !ids.some((id) => called(c, id)), actions: [lines.driver1] },
        { id: 'where', gap: 3.5, when: (c) => c.elapsed > 4 && !!c.near('bus', 24) && c.counters['reminded/where'] === undefined && !ids.some((id) => called(c, id)), actions: [lines.driver2] },
        { id: 'where/two', gap: 3.5, when: (c) => c.elapsed > 4 && !!c.near('bus', 24) && c.counters['reminded/where/two'] === undefined && jacksonFirst(c) && c.counters['line/ballroom'] === undefined, actions: [lines.driver3] },
        {
          id: 'what',
          gap: 3,
          when: (c) => {
            const t = rolling(c.piece('roller'));
            return c.piece('roller') > 0 && !rolled(c) && !!c.looks([t[0], t[1] + 13, t[2]], 150);
          },
          actions: [lines.tower],
        },
      ],
      nudge: (c) => {
        // At the blockage the driver is already explaining the stop sign.
        if (c.counters['other/stands'] !== undefined && c.counters['other/over'] === undefined) return [];
        if (!ids.some(id => called(c, id))) return reminder(c, 'where', lines.driver2);
        if (jacksonFirst(c)) return reminder(c, 'where/two', lines.driver3);
        return [];
      },
      done: everybody,
    },
    {
      id: 'tower',
      goal: 'Climb lit garage stairs',
      // Where the last of the queue was counted in. Without it a start here stood in the ballroom, 72 m away, and the group there greeted him.
      resumeAt: areas.queue.center,
      region: ['deckEdge'],
      // First the lit stair at the corner, then the edge, then their side of the bridge, and back.
      beacon: (c) => (c.big === 'rams' ? NEARER : c.big === 'street' ? STANDS : c.big === 'comes' ? (errand(c) ?? COMES) : ['tips', 'falls'].includes(c.big) ? AFTER : c.big === 'look back' ? OVER : c.big === 'across' ? aboard(0, 12, 1) : c.big ? 'deckEdge' : c.players.some((p) => p.health > 0 && p.position[1] > 24) ? SIGN : upstairs(c, areas.launcher.center)),
      // Dusk. What is left of the day is a strip behind the tower.
      arrive: [{ weather: 'storm', hour: 17.22 }, { reward: 'ammo', at: 'queue' }, { reward: 'heal', at: 'queue' }, { reward: 'ammo', at: 'launcher' }],
      quiet: true,
      // The spectators come to see the wreck. During queue the tower is
      // still rolling up the very road on which they gather.
      beats: [...towerParts, alive('gawkers', gawk), alive('climb', climb), alive('life', life), { id: 'full', when: (c) => c.elapsed > 0.5 && c.big === '' && ids.every(id => queued(c, id)), actions: [lines.full] }],
      big: bridge,
      nudge: () => [lines.idleTower],
      done: (c) => c.id === 'tower' && c.big === 'over',
    },
    {
      id: 'out',
      goal: 'Reach Tower Hall',
      // They stand on the roof as the tower falls. Without it a start here had the stairs of the garage behind him already.
      resumeAt: OVER,
      // The tower is down. For a moment there is only rain.
      breath: 12,
      // The loop itself is not in it: whoever walks there has not left yet.
      region: ['road'],
      // Not by walking there: whoever went south in the rain had no queue and no tower.
      enter: 'done',
      beacon: (c) => {
        const bus = coach(c), aboard = c.players.some((p) => p.vehicle !== null);
        // The driver needs the road as soon as the wheel is live. Stair lamps stay on for those behind.
        const stair = bus && Math.hypot(bus.position[0] + 600, bus.position[2] + 36) < 45 ? downstairs(c) : null;
        const goal = host(c).s.objective;
        if (goal?.id === 'out') goal.goal = !bus || aboard ? 'Reach Tower Hall' : stair ? 'Down the garage stairs' : 'Drive the bus';
        if (bus && aboard) return ahead(bus.position);
        if (stair) return stair;
        // Whoever is not in it has not found it yet. Tower Hall is 330 m away, and the bus stands here.
        return bus ? bus.position : 'lobby';
      },
      // Whoever begins here finds the road without a tower in it.
      arrive: [{ course: 'lip', open: true }, cue('bus/go'), cue('bus/horn'), { piece: 'roller', do: 'remove' }, { piece: 'keep', do: 'remove' }, { reward: 'repair', at: 'queue' }, { reward: 'ammo', at: 'comanche' }, { reward: 'ammo', at: 'corner' }],
      population: [
        { id: 'carts', kind: 'camp', pastime: true, at: 'comanche', count: [6, 7, 9, 10], contingent: 'pilgrims' },
        { id: 'mccoymen', kind: 'patrol', pastime: true, at: 'mccoy', count: [4, 5, 6, 7], contingent: 'redBoar' },
        { id: 'cornermen', kind: 'guard', pastime: true, at: 'corner', count: [4, 5, 6, 7], units: ['spearman', 'levy', 'crossbowman'] },
        { id: 'woodsmen', kind: 'stragglers', pastime: true, at: 'woods', groups: 2, count: 3 },
      ],
      pressure: { limit: 10, rest: [10, 18], mix: chase },
      beats: [
        alive('ride', ride),
        alive('drive', drive),
        alive('gawkers', gawk),
        alive('life', life),
        { id: 'aboard', when: () => true, actions: [cue('bus/doors')] },
        { id: 'sit', when: (c) => c.elapsed > 1 && (ids.every((id) => queued(c, id)) || !ids.some((id) => called(c, id))) && (c.elapsed > 25 || (!!coach(c) && !!c.near(coach(c)!.position, 12))), actions: [lines.go] },
        alive('van', pickup),
        { id: 'gone', when: (c) => (c.elapsed > 1.2 && board(c)), actions: [] },
        { id: 'horses', when: (c) => !!c.near('driveWest', 40), actions: [{ send: ['cavalry', 'cavalry'], from: 'driveNorth', contingent: 'orsola', horn: true }] },
        { id: 'more', when: (c) => !!c.near('mccoy', 40), actions: [{ send: ['cavalry', 'cavalry', 'cavalry'], from: 'comanche', contingent: 'orsola' }] },
        {
          id: 'relief',
          when: (c) => !coach(c) && c.elapsed > 1,
          actions: [{ vehicle: 'bus', at: 'relief', yaw: 1.05, tag: 'second' }, lines.spare],
        },
      ],
      nudge: (c) => c.counters['bus/moving'] === undefined && mark(c, 'said/pedal') ? [lines.idleOut, cue('bus/horn')] : [],
      // The bus is home. Or there is no bus left in the world, and somebody walked.
      done: (c) => {
        if (c.id !== 'out') return false;
        const bus = coach(c);
        if (!bus) return !!c.vehicle('second') && c.elapsed > 4 && c.inside('lobby');
        return Math.hypot(bus.position[0] + 420, bus.position[2] - 221) < 24 &&
          (!!c.near(bus.position, 34) || c.inside('lobby'));
      },
    },
    {
      id: 'counted',
      resumeAt: areas.drive.center,
      // Only the end of the drive leads here. The scene belongs to the end of the mission, see ENDS in stage/film.
      enter: 'done',
      region: ['lobby'],
      beacon: () => null,
      quiet: true,
      arrive: [{ director: false }, { throttle: 'coach', enabled: false }, { throttle: 'second', enabled: false }, cue('bus/loop')],
      beats: [{ id: 'calm', when: (c) => (calm(c), true), actions: [] }],
      // The brakes, and one breath.
      done: (c) => c.id === 'counted' && c.elapsed > 1,
    },
  ],
} satisfies Mission;
