import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { batteryCharge, flatPhone, officeAmmo, yardBrick, areas, away, BOX, BUZZER, court, front4, LANE, HUDDLE, CROSS, MECHANIC, look, on, PARENT, PORCH, starts, START, truckAt, truckYaw } from './places.ts';
import { departure, drive, lingers, onward, shut, sights, spareFor, waits } from './drive.ts';
import { dress, parked, press, shy } from './dropped.ts';
import { alarm, approachingArch, atClub, back, direction, ENTRY, feedBeat, guide, homeward, kitchen, leadOut, leave, leader } from './guide.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { AROUND, AWAY, BEHIND, GUIDE, INSIDE, LINE, NOOK, ROOTED, ROUND, SCATTER } from './crowd.ts';
import { ease, hard } from './ease.ts';
import { flow } from './flow.ts';
import { lines, voices } from './lines.ts';
import { big, course, hurry, local, run, runAreas, way } from './run.ts';
import { lifeBeat, lifeProps, lifeSetup } from './life.ts';
import set from './set.json' with { type: 'json' };

// You find out by looking, in any order, from anywhere. See NOTES.md and plan.png.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
// A held vehicle has a separate course collider. These cars own their
// bodies, so lock only their doors and leave them in the vehicle world.
const doors: Beat = { id: 'doors', when: c => {
  for (const v of host(c).s.vehicles) {
    const id = v.tag;
    if (id && (id.startsWith('left/') || ['patrol', 'theirs', 'escape', 'hit', 'bus'].includes(id) ||
        (id === 'truck' || id === 'left0') && c.id !== 'drive')) c.counters['shut/' + v.id] = c.tick + 1;
  }
  return false;
}, actions: [] };
const during = (c: C, id: string) => c.id === id;
const atTruck = (c: C, r: number) => {
  const t = c.vehicle('truck');
  return !!t && !!c.near(t.position, r);
};
const outside = (c: C) =>
  c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - 3540, p.position[2] + 300) > 175);
/** True once somebody has kept looking at a place for a while. Glances do not add up. */
function stared(c: C, at: string | Vec3, distance: number, seconds: number, key: string) {
  c.counters[key] = c.looks(at, distance) ? (c.counters[key] ?? 0) + 1 / 30 : 0;
  return c.counters[key] >= seconds;
}
/** Somebody is turned roughly towards a place, with nothing asked about what stands in between. */
const facing = (c: C, at: Vec3) =>
  c.players.some((p) => {
    const x = at[0] - p.position[0],
      z = at[2] - p.position[2];
    return p.health > 0 && -x * Math.sin(p.yaw) - z * Math.cos(p.yaw) > 0.62 * Math.hypot(x, z);
  });
/** Somebody is out of bed. The first seconds belong to film/wake, which can be skipped. */
const up = (c: C) => {
  if (!c.counters.up)
    c.counters.up =
      c.elapsed > 16 || c.players.some((p, i) => Math.hypot(p.position[0] - starts[i][0], p.position[2] - starts[i][2]) > 1.2) ? 1 : 0;
  return !!c.counters.up;
};
const breach = court(LANE, -3.4);
const alone = (c: C) => c.players.length === 1;
/** Near things wait a little after far ones, unless somebody is already looking at them. */
const calm = (c: C, seconds: number) => c.elapsed - (c.counters.lastFind ?? -99) > seconds;
const inTown = (p: Vec3) => Math.hypot(p[0] - 3540, p[2] + 300) < 150;
/** Remembers what the players have come across. Five of six is enough to know that something is very wrong. */
function found(c: C, what: string, now: boolean) {
  if (!now || !up(c)) return false;
  if (!c.counters['found/' + what]) c.counters.lastFind = c.elapsed;
  c.counters['found/' + what] = 1;
  return true;
}
const finds = (c: C) => Object.keys(c.counters).filter((k) => k.startsWith('found/')).length;
const knows = (c: C) => finds(c) >= 5 && c.elapsed - c.counters.lastFind > 14;
/** Seconds since somebody came across something, or put a hand on one of the small things (life.ts). */
const dull = (c: C) => {
  const touched = host(c).s.told.reduce((last, m) => (/^(life\/\w+|home\/box)$/.test(m.id) ? Math.max(last, m.at / 30) : last), 0);
  return c.elapsed - Math.max(c.counters.lastFind ?? 0, touched);
};
/** Somebody stands where the horn and the first stone can be seen: on a balcony, or under the open sky. */
const looksOut = (c: C) =>
  !!c.near('balcony', 2.6) || c.players.some((p) => p.health > 0 && host(c).world.ray(p.position[0], p.position[1] + 1.8, p.position[2], 0, 1, 0, 9) < 0);
/** Somebody is down on the ground and out from under the roof. */
const afoot = (c: C) => c.players.some((p) => p.health > 0 && p.position[1] < -29 && host(c).world.ray(p.position[0], p.position[1] + 1.8, p.position[2], 0, 1, 0, 9) < 0);
/** They have gone down and out, after the neighbour or over the balcony: nobody has to stand about in the lot until the clock has run out.
 *  With one still upstairs the others get a while to look round. */
const left = (c: C) => {
  const all = c.players.filter((p) => p.health > 0), low = all.filter((p) => p.position[1] < -29);
  const open = low.some((p) => host(c).world.ray(p.position[0], p.position[1] + 1.8, p.position[2], 0, 1, 0, 9) < 0);
  c.counters['home/left'] = open ? (c.counters['home/left'] ?? 0) + 1 / 30 : 0;
  return c.elapsed > 26 && c.counters['home/left'] > (low.length === all.length ? 1.5 : 15);
};
/** Clip the leads on to save ten seconds. Covering the mechanic works too. */
export const charge = (c: C) => batteryCharge(c.elapsed, c.work('cables'));

const foot: Encounter[] = [
  { id: 'searchers', contingent: 'pilgrims', units: ['levy', 'levy', 'spearman'] },
  { id: 'procession', contingent: 'pilgrims', units: ['sergeant', 'levy', 'levy', 'manAtArms', 'levy'] },
  { id: 'zealots', contingent: 'pilgrims', units: ['penitent', 'levy', 'penitent'] },
];
const war: Encounter[] = [
  ...foot,
  { id: 'bolts', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy'] },
  { id: 'wall', contingent: 'pilgrims', units: ['manAtArms', 'manAtArms', 'spearman', 'spearman', 'bearer'] },
  { id: 'lances', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'hounds', contingent: 'orsola', units: ['dog', 'dog', 'cavalry'] },
];
/** Everyone who comes for the truck. The engine catching scares them all off for a moment. */
const siege = (units: UnitId[], from: string, horn = false): Action => ({
  send: units,
  from,
  horn,
  group: 'siege',
  contingent: units[0] === 'cavalry' ? 'orsola' : 'pilgrims',
});
/** Alone one rider comes at a time: whoever looks after the first is ridden down by the second, forty of a hundred at once. On hard both come. */
const single = (c: C) => c.players.length < 2 && !hard(c);
const lastPush: Encounter[] = [
  ...war,
  { id: 'charge', contingent: 'orsola', units: ['cavalry', 'cavalry', 'cavalry'] },
  { id: 'crush', contingent: 'pilgrims', units: ['levy', 'levy', 'levy', 'spearman', 'levy', 'penitent', 'levy'] },
];

/** Leave the header up until the entire party is clear, including a friend
 * being dragged. Check the actual trailing body, not just the rescuer. */
export function clearOfClub(c: C) {
  // Past the partition on the lounge floor, or outside on the street side.
  const clear = ([x, , z]: Vec3) => x < 3516.5 && z < -359 && (z > -378 || x < 3508);
  return c.players.every((p) => p.stance === 'dead' || (clear(p.position) &&
    (!p.carrying || clear(c.person(p.carrying)?.position ?? p.position))));
}
function closeClub(c: C) {
  if ((c.id === 'armed' && !c.used('leads')) || !clearOfClub(c) || !mark(c, 'club/closed')) return;
  c.act({ checkpoint: true });
  c.act({ piece: 'clubHeader', do: 'start' });
}
/** Three ways between the shutter and the office, as areas. */
const WAYS = ['four', 'pool', 'north'] as const;
/** Neighbours who saw the truck. They run there, so there is somebody to run after. */
const neighbours: Vec3[] = [
  [3502.9, -32.2, -286.5],
  [3541.6, -32.1, -260.5],
  [3544.5, -32.1, -291.5],
  [3480, -32.22, -322],
  [3546.5, -32.1, -288.5],
  [3558.5, -32.1, -338],
  [3557.1, -32.1, -337.4],
  [3559.5, -32, -342],
];
const neighbour = (i: number): Action => ({ person: 'runner' + i, kind: i % 2 ? 'student' : 'neighbour', at: neighbours[i], unseen: true });
const gather = (i: number): Action => ({ person: 'runner' + i, to: HUDDLE[i], pace: 'run' });
const runners = [1, 3, 5, 6, 7].flatMap((i) => [neighbour(i), gather(i)]);
// Start in the lot, before anyone can see the doorway. A horn upstairs
// must not send both neighbours away before the last flight comes into view.
const across = [4, 2];
const crossing: Beat[] = across.flatMap((i, n): Beat[] => {
  const id = 'runner' + i, signal = n ? 'home/nextAcross' : 'home/crossLot';
  return [
    {
      id: 'cross/' + id,
      when: (c: C) => !c.big && !!c.near('firstExit', n ? 2.6 : 6.2) && !host(c).s.told.some(m => m.id === signal),
      actions: [cue(signal), { person: id, to: [3568.5, -31.27, -286.5], pace: 'run' }],
    },
    {
      id: 'gather/' + id,
      when: (c: C) => {
        const q = c.person(id)?.position;
        return !c.big && !!q && (q[0] > 3566 || c.players.some(p => p.health > 0 && p.position[0] > 3559 && p.position[1] < -30));
      },
      actions: [gather(i)],
    },
  ];
});
/** Whoever turns round at the locked door and runs to the pool. With friends the first of them leads, and stays at the shutter. */
const turned = (c: C) => ['drags', 'runner1', 'runner2', 'runner3', 'runner4', 'runner5', 'runner6', 'runner7', ...(alone(c) ? ['runner0'] : [])];
/** The one who runs ahead has reached the shutter. If something has held them up, it is said from behind it all the same. */
function atShutter(c: C) {
  if (c.big !== 'lot') return false;
  const p = c.person(alone(c) ? 'mate' : 'runner0'),
    late = since(c, 'run/lot'),
    // And whoever it is meant for is near enough to see it. Then everything goes at once.
    there = ((!!p && Math.hypot(p.position[0] - GUIDE[0], p.position[2] - GUIDE[2]) < 2.2) || late > 8) && (!!c.near(PORCH, 6.5) || late > 18);
  if (there) mark(c, 'run/heard');
  return there;
}
const chasers = ['hunters', 'siege', 'armed/riders', ...lastPush.map((e) => e.id)];
// The engine fills quiet corners of an act with men of its own, in groups called <act>/street.
const street = ['home', 'run', 'armed', 'truck', 'drive'].map((act) => act + '/street');
const everyone = [...chasers, ...street, 'cart', 'fires', 'bridge', 'shop', 'verge', 'lastRank', 'overrun', 'hunters1', 'column', 'marching'];
const all = (who: string[], pose: 'flee' | 'resume' | 'guard'): Action[] => who.map((group) => ({ group, pose }));

/** The world after the horn, whoever was there to hear it. */
const morning: Action[] = [
  { pace: 'run' },
  cue('horn'),
  cue('moment/horn'),
  { weather: 'mist', hour: 7.06 },
  { person: 'neighbour', mode: 'hide' },
];
/** The host west of the interstate, in blocks on ground that is really open. */
const block = (at: Vec3, count: number, group: string, yaw = -Math.PI / 2): Action => ({
  spawn: { unit: 'levy', at, count, group, yaw, pose: 'guard', fixed: true },
});

const van: Action[] = [
  // The first two are the front rank of the title scene. Behind them the haze does the counting.
  // 1,740 in all: after a long game with four players about 1,000 of the 3,000 slots are taken.
  block([2508, -31.2, -418], 210, 'van'),
  block([2480, -30.8, -418], 210, 'van'),
  block([2452, -30.3, -418], 210, 'van'),
  block([2425, -30, -418], 210, 'van'),
];
/** The rest comes when somebody is up there. All of it at once is too much for one line. */
const main: Action[] = [
  block([2410, -29.8, -418], 200, 'main'),
  block([2396, -29.6, -418], 200, 'main'),
  block([2379, -29.2, -416], 200, 'main'),
  block([2362, -28.9, -414], 180, 'main'),
  block([2326, -28.4, -411], 120, 'main'),
];

export default {
  // A tree of the town that grew through the roof of a porch.
  felled: [[2938.99, -197.27]],
  id: '01-quiet-hours', voices,
  day: 0,
  contingent: 'pilgrims',
  firmHorses: true,
  // One magazine in the gun and one in the pocket. What the neighbours have left behind their doors is worth the way.
  supplies: 'army',
  start: starts[0],
  starts,
  yaw: look,
  weapons: [],
  set: set as unknown as Mission['set'],
  areas: { ...areas, ...runAreas },
  course,
  objectives: [],
  setup: [
    { weather: 'mist', hour: 6.68 },
    { vehicle: 'pickup', at: truckAt, yaw: truckYaw, tag: 'truck', parked: {} },
    { throttle: 'truck', enabled: false },
    ...departure,
    // The eastbound lanes are jammed beyond the turn. The family goes west.
    { vehicle: 'bus', at: [3497.5, -33, -423.2], yaw: 0.33, tag: 'drive/jam', parked: { health: 0 } },
    // A collision has closed the east lane. Both doors and the apron stay clear.
    { vehicle: 'suburban', at: [3508, -32.3, -399.5], yaw: -0.42, tag: 'drive/east', parked: { health: 0 } },
    { vehicle: 'sedan', at: [3510, -32.3, -394.7], yaw: -0.9, tag: 'drive/east2', parked: { health: 0 } },
    { vehicle: 'bus', at: [3487, -32.3, -384], yaw: 1.45, tag: 'drive/south', parked: { health: 0 } },
    // Left with the doors open by people who ran. Anyone on foot can take one.
    { vehicle: 'sedan', at: on(655, -5).at, yaw: 2.6, tag: 'left1' },
    { vehicle: 'suburban', at: [3300, -32.8, -270], yaw: 0.8, tag: 'left2' },
    { vehicle: 'sedan', at: [3030, -30.2, -204], yaw: 1.2, tag: 'left3' },
    // Nobody got further than this. One lane is still open between them.
    { vehicle: 'suburban', at: [2800, -31.4, -356.5], yaw: 1.5, tag: 'jam1' },
    { vehicle: 'sedan', at: [2784, -31.8, -367], yaw: 0.35, tag: 'jam2' },
    { vehicle: 'sedan', at: [2763, -32.1, -378.5], yaw: 1.15, tag: 'jam3' },
    // Somebody else's car by the front, if the truck burns. Locked until the truck has had its turn.
    { vehicle: 'sedan', ...on(START + 7, 5), tag: 'left0', parked: {} },
    { throttle: 'left0', enabled: false },
    { person: 'neighbour', kind: 'neighbour', at: 'nextDoor' },
    // Past the nose of the parked pickup. Seven metres out his way led into its front wing, and he shuffled along it for two seconds.
    { person: 'mechanic', kind: 'neighbour', at: 'hall', hideAt: on(START + 3.7, -9.8).at },
    { reward: 'pistol', at: 'glovebox' },
    { reward: 'pumpShotgun', at: [3513.4, -31.9, -362.4] },
    { reward: 'ammo', at: officeAmmo },
    { reward: 'heal', at: [3509.5, -31.9, -364.2] },
    { setProp: 'leads', active: false },
    { setProp: 'box', active: false },
    { setProp: 'cables', active: false },
    // Behind the seat of a maintenance truck in Texas.
    { reward: 'doubleBarrel', at: on(START - 1, -3).at },
    { reward: 'heal', at: on(START + 1, -4).at },
    ...lifeSetup,
    // A simulated mount at the hedge. Its lamp uses the same body as its rider.
    { vehicle: 'horse', tag: 'grazer', at: [3501.2, -32.7, -316.2], yaw: 0.15, parked: {} },
    ...parked(),
    // Stand behind the court wall from the start. Orders to charge still arrive with the shutter.
    ...(['charge', 'left', 'right'] as const).flatMap((side) => LINE[side].map(([x, z], i): Action => ({ spawn: { unit: side === 'charge' ? 'penitent' : (['manAtArms', 'levy', 'spearman', 'levy', 'levy'] as const)[i], at: [x, -31.9, z], yaw: Math.atan2(x - 3587, z + 362), group: 'line/' + side, fixed: true, pose: 'guard', wakes: 'hurt' } }))),
  ],
  props: [
    { id: 'leads', at: 'lounge', via: 'use', radius: 2.4, says: 'Take jumper cables', actions: [cue('office/cables')] },
    { id: 'cables', at: 'hood', via: 'use', radius: 3, work: 1, says: 'Hold to connect', actions: [cue('truck/charged'), cue('truck/cranks')] },
    ...lifeProps,
    // The buzzer in the flat opens the parcel box beside the north door, only while somebody keeps a hand on it. One holds, one
    // runs down. Alone it jams open after two seconds.
    { id: 'buzzer', at: BUZZER, via: 'use', radius: 2, says: 'Hold to buzz', hold: { open: [{ setProp: 'box', active: true }], shut: [{ setProp: 'box', active: false }], lasts: 4, wedge: 2 }, actions: [{ setProp: 'box', active: true }] },
    { id: 'box', says: 'Open the parcel box', at: BOX, via: 'use', radius: 1.8, actions: [{ setProp: 'buzzer', active: false }, { reward: 'bottle', at: [BOX[0] + 0.7, BOX[1] - 0.8, BOX[2]] }, { reward: 'heal', at: [BOX[0] - 0.6, BOX[1] - 0.8, BOX[2] + 0.4] }, cue('home/box')] },
  ],
  acts: [
    {
      id: 'home',
      region: ['complex'],
      beacon: () => null,
      quiet: true,
      // Nobody runs through their own flat at 6:41. Sprinting still works for whoever wants to.
      pace: 'walk',
      arrive: [cue('film/wake'), ...across.map(neighbour)],
      // Whoever begins later finds the lamps out as well.
      settle: [...morning, cue('moment/power')],
      population: [
        { id: 'dryer', kind: 'guard', at: areas.dryer.center, count: 1, units: ['levy'], pose: 'sit', yaw: 0.8, calm: true },
        { id: 'scouts', kind: 'guard', pastime: true, at: areas.frontEntry.center, count: 3, units: ['levy', 'spearman', 'levy'], yaw: 0.4 },
        { id: 'lanterns', kind: 'patrol', pastime: true, at: areas.backGate.center, count: 3, units: ['levy'], yaw: 3 },
      ],
      beats: [
        doors, lifeBeat,
        ...crossing,
        // One neighbour leads in a crew as well.
        { id: 'company', when: alone, actions: [{ person: 'mate', kind: 'student', at: 'mate' }] },
        { id: 'company/crew', when: (c) => !alone(c), actions: [{ person: 'runner0', kind: 'student', at: 'mate' }] },
        { id: 'gallery', when: (c) => { leadOut(c); return false; }, actions: [] },
        // These three come to you wherever you are.
        { id: 'dogs', when: (c) => up(c) && c.elapsed > 9, actions: [cue('moment/dogs')] },
        // After the bark, including a skipped opening. Do not call
        // somebody back to the kitchen from the gallery.
        { id: 'kitchen', when: (c) => c.elapsed > 13 && up(c) && kitchen(c), actions: [cue('home/mate')] },
        { id: 'power', gap: 4, when: (c) => c.elapsed > 24, actions: [cue('moment/power')] },
        { id: 'again', gap: 2, when: (c) => c.elapsed > 26 && alone(c) && !!c.near('mate', 8), actions: [cue('home/mate')] },
        // Every proof comes twice: first on a screen, then through the window next to it.
        // Two clocks that go on after what they began with: each of them stood in a beat that comes once, stopped with it, and the second half of both talks was never heard.
        {
          id: 'clocks',
          when: (c) => {
            if (c.counters.tv || (up(c) && (c.near('tv', 3.2) || c.near('balcony', 2.5)))) c.counters.tv = (c.counters.tv ?? 0) + 1 / 30;
            if (c.counters['met/dryer'] || c.looks('dryer', 7) || c.near('dryer', 2)) c.counters['met/dryer'] = (c.counters['met/dryer'] ?? 0) + 1 / 30;
            return false;
          },
          actions: [],
        },
        {
          id: 'tv',
          when: (c) => up(c) && (!!c.near('tv', 3.2) || !!c.near('balcony', 2.5)),
          actions: [cue('moment/tv')],
        },
        {
          id: 'glow',
          when: (c) => found(c, 'glow', c.counters.tv > 5),
          actions: [cue('moment/glow')],
        },
        { id: 'us', gap: 1, when: (c) => c.counters.tv > 7 && alone(c) && !!c.near('mate', 11), actions: [lines.tv] },
        // These wait to be found.
        {
          id: 'horse',
          when: (c) => found(c, 'horse', stared(c, 'hedge', 60, 0.5, 'saw/horse') || !!c.near('hedge', 14)),
          actions: [cue('moment/horse'), lines.horse],
        },
        { id: 'pat', gap: 3, when: (c) => !!c.near('hedge', 5), actions: [lines.horseNear] },
        {
          id: 'film',
          when: (c) => found(c, 'film', stared(c, 'nextDoor', 30, 0.4, 'saw/film') || (!!c.near('balcony', 2.2) && calm(c, 9))),
          actions: [cue('moment/neighbour'), lines.film1],
        },
        {
          id: 'festival',
          gap: 5,
          when: (c) => (c.counters.filmed = c.counters['found/film'] ? (c.counters.filmed ?? 0) + 1 / 30 : 0) > 5 && !!c.near('nextDoor', 16),
          actions: [lines.film2],
        },
        { id: 'arrow', gap: 2, when: (c) => found(c, 'arrow', !!c.near('arrow', 5) && !!c.looks('arrow', 6)), actions: [cue('moment/arrow'), lines.arrow] },
        {
          id: 'dryer',
          gap: 1,
          when: (c) => found(c, 'dryer', !!c.counters['met/dryer']),
          actions: [cue('moment/dryer'), lines.dryer1],
        },
        { id: 'warning', when: (c) => c.counters['met/dryer'] > 5, actions: [lines.dryer2] },
        {
          id: 'lights',
          gap: 2,
          when: (c) =>
            found(
              c,
              'lights',
              stared(c, 'riverLights', 170, 1.2, 'saw/river') || stared(c, 'frontLights', 170, 1.2, 'saw/front'),
            ),
          actions: [cue('moment/lights'), lines.lights],
        },
        // Somebody who has nothing to look at hears something, and it comes from where there is something.
        { id: 'crank', gap: 6, when: (c) => c.elapsed > 70 || (c.elapsed > 40 && dull(c) > 14), actions: [cue('truck/cranks')] },
        // The best thing out there must not depend on where somebody happens to look. It makes itself heard under the balcony.
        { id: 'snort', gap: 3, when: (c) => (c.elapsed > 70 || (c.elapsed > 30 && dull(c) > 8)) && !c.counters['found/horse'], actions: [cue('moment/horse')] },
      ],
      nudge: (c) => c.inside('flat') ? direction(c, lines.idleHome) : [],
      // Seen, loud, gone, at the truck, certain that something is wrong, or when curiosity runs out: nothing new for 26 s.
      // Whoever goes on finding things gets up to three minutes, whoever has seen enough is not left standing. It then
      // waits a few seconds more for somebody to stand where one can see what comes with it.
      done: (c) =>
        during(c, 'home') &&
        (left(c) || c.seen || c.noise > 24 || outside(c) || atTruck(c, 9) || knows(c) || ((c.elapsed > 170 || (c.elapsed > (finds(c) ? 75 : 108) && dull(c) > 26)) && calm(c, 8) && (looksOut(c) || dull(c) > 38 || c.elapsed > 182))),
    },
    {
      id: 'run',
      goal: 'Follow the orange jacket',
      region: ['complex'],
      // Everybody out here has a place in it. Nobody else stands about and draws the eye away.
      quiet: true,
      beacon: way,
      arrive: [
        ...morning,
        cue('moment/run'),
        // The buzzer and its box are gone from the picture with the flat.
        { setProp: 'buzzer', active: false }, { setProp: 'box', active: false },
        { person: 'mechanic', to: 'hall', pace: 'run' },
        ...runners,
        ...across.map(neighbour),
      ],
      population: [
        { id: 'looters', kind: 'looters', pastime: true, groups: 3, count: [2, 3, 3, 4], units: ['levy', 'looter', 'levy'] },
        { id: 'first', kind: 'stragglers', pastime: true, groups: 4, count: [2, 2, 3, 3] },
      ],
      pressure: { limit: 4, rest: [18, 28], mix: foot },
      beats: [
        doors, lifeBeat,
        {
          // Every step of it is in run.ts. Nobody can miss it, whichever way he came.
          id: 'moment',
          when: (c) => {
            run(c);
            shy(c);
            return false;
          },
          actions: [],
        },
        { id: 'stone', when: (c) => c.elapsed > 1.6, actions: [cue('moment/stone')] },
        { id: 'hit', when: (c) => c.elapsed > 3.4, actions: [{ blast: 'corner', radius: 5 }] },
        // Whoever begins here, and not at home, has a roommate as well.
        { id: 'company/late', when: (c) => alone(c) && !c.person('mate'), actions: [{ person: 'mate', kind: 'student', at: 'mate' }] },
        { id: 'first/solo', when: (c) => alone(c) && !c.person('runner0'), actions: [neighbour(0), gather(0)] },
        { id: 'first/crew', when: (c) => !alone(c) && !c.person('runner0'), actions: [{ person: 'runner0', kind: 'student', at: 'mate' }] },
        ...crossing,
        { id: 'follow/lead', when: (c) => { if (!c.big && c.elapsed > 1.2) leave(c); return false; }, actions: [] },
        { id: 'scatter', when: (c) => c.big === 'corner' && c.tick - c.counters['run/corner'] > 72, actions: SCATTER.flatMap((to, i): Action[] => (i === ROOTED ? [] : [{ person: 'runner' + i, to, pace: 'run' }])) },
        // The wall is open. Whoever is in the court runs for it, past the shutter and on. One has stood right beside it, is the
        // first one through, runs ahead of the players and stays with them.
        { id: 'through', when: (c) => c.counters['run/front'] > 0 && c.tick - c.counters['run/front'] > 50, actions: AROUND.map((to, i): Action => ({ person: 'runner' + i, to, pace: 'run' })) },
        { id: 'ahead', when: (c) => alone(c) && c.counters['run/front'] > 0 && c.tick - c.counters['run/front'] > 42, actions: [{ person: 'mate', to: breach, pace: 'run' }] },
        { id: 'ahead/crew', when: (c) => !alone(c) && c.counters['run/front'] > 0 && c.tick - c.counters['run/front'] > 52, actions: [{ person: 'runner0', to: breach, pace: 'run' }] },
        // Let a slow player see the guide through the opening before he rounds the far corner.
        { id: 'ahead/door', when: (c) => {
          if (!(c.counters['run/front'] > 0) || c.tick - c.counters['run/front'] <= 52 || (c.big === 'front' && !c.near(breach, 5.5))) return false;
          c.act({ person: leader(c), to: GUIDE, pace: 'run' });
          return true;
        }, actions: [] },
        { id: 'through/mate', when: (c) => c.big === 'front' && c.tick - c.counters['run/front'] > 55, actions: [lines.mateRun] },
        // The ceiling has landed. Retire the warning as soon as they
        // reach the lot, and the light call as soon as they reach the door.
        {
          id: 'underSlab',
          when: (c) => c.big === 'slab' && since(c, 'run/slab') > 0.7 && c.players.some(p => {
            const [a, d] = local(p.position);
            return p.health > 0 && Math.abs(a) < 5 && d > -12.6 && d < -2.8;
          }),
          actions: [lines.underSlab],
        },
        { id: 'whiteLight', when: (c) => c.big === 'lot' && !c.near(PORCH, 9) && since(c, 'run/lot') > 0.25 && since(c, 'run/slab') > 6.8, actions: [lines.whiteLight] },
        // At the shutter, with a fist on it, and not a second before.
        { id: 'locked', when: (c) => atShutter(c), actions: [lines.locked, cue('run/locked')] },
        // The whole group recoils from the locked door. The way through opens as they get up.
        { id: 'round/all', when: (c) => { if (since(c, 'run/heard') < 0.5) return false; turned(c).forEach((id, i) => hurry(c, id, ROUND[i], 5.8)); return true; }, actions: [] },
        { id: 'round/away', when: (c) => { if (c.big !== 'wing' || since(c, 'run/wing') < 1.4) return false; turned(c).forEach((id, i) => { mark(c, 'away/' + id); hurry(c, id, id === 'drags' ? [3550, -32.04, -359] : AWAY[i], 6); }); return true; }, actions: [] },
        // Never alone between the first riders and the door.
        { id: 'parent', when: (c) => c.big === 'lot', actions: [{ person: 'parent', kind: 'neighbour', at: PARENT.from, unseen: true }, { person: 'parent', to: PARENT.to, pace: 'run' }] },
        // Clear the doorway before the line comes through.
        { id: 'inside/first', when: (c) => c.big === 'quiet' && c.tick - c.counters['run/quiet'] > 80, actions: [{ person: 'mechanic', to: BEHIND, pace: 'run' }, { person: 'mate', to: NOOK, pace: 'run' }] },
        // The first two come out of the dust before the shutter is up. Nobody stands and waits for the next act.
        { id: 'line/charge', when: (c) => c.big === 'quiet' && c.tick - c.counters['run/quiet'] > 42, actions: [{ group: 'line/charge', pose: 'join' }, { orders: 'line/charge', apart: true }] },
        // Those behind them set off while the shutter is still going up, so that they are at the door when the rifle is in his hands. Later, and he was gone.
        { id: 'line/early', when: (c) => c.big === 'quiet' && c.tick - c.counters['run/quiet'] > 100 && mark(c, 'line/comes'), actions: [{ group: 'line/left', pose: 'join' }, { orders: 'line/left', apart: true }] },
        { id: 'in/here', when: (c) => c.big === 'quiet' && c.tick - c.counters['run/quiet'] > 42, actions: [lines.inHere] },
        { id: 'across', when: (c) => c.big === 'wing', actions: CROSS.flatMap(({ from, to }, i): Action[] => [{ person: 'cross' + i, kind: 'neighbour', at: from }, { person: 'cross' + i, to, pace: 'run' }]) },
        { id: 'grazer', when: c => {
          const horse = c.vehicle('grazer');
          if (!horse || !horse.health || horse.occupants.length) {
            if (horse) delete horse.route;
            return true;
          }
          if (c.elapsed < 1.1) return false;
          const paddock: Vec3 = [3499, -32.5, -334];
          if (mark(c, 'grazer/runs')) c.act({ patrol: 'grazer', route: [paddock], speed: 5.5 });
          if (Math.hypot(horse.position[0] - paddock[0], horse.position[2] - paddock[2]) > 4 && c.elapsed < 7) return false;
          delete horse.route;
          return true;
        }, actions: [] },
        // They come after whoever has made it outside, clear of the narrow passage.
        // The patrol used to leave at the horn. While someone searched
        // for the down flight it reached the stairwell before the guide.
        { id: 'scouts', when: (c) => !!c.big || afoot(c), actions: [{ group: 'scouts', pose: 'join' }, { group: 'lanterns', pose: 'join' }] },
        { id: 'foot', when: (c) => c.elapsed > 12 && !c.big && afoot(c), actions: [{ send: ['levy', 'spearman', 'levy'], from: 'river', group: 'siege' }] },
      ],
      nudge: (c) => {
        if (c.big) return [];
        if (c.inside('flat')) return direction(c, lines.gallery);
        if (c.players.some(p => p.health > 0 && approachingArch(p.position))) return direction(c, lines.arch);
        return [];
      },
      big,
      done: (c) => c.big === 'over',
    },
    {
      id: 'armed',
      resumeAt: INSIDE,
      goal: 'Get the clubhouse cables',
      region: ['complex'],
      // There and back, across everything they have just run through.
      beacon: (c) => {
        if (c.used('leads')) return homeward(c, c.vehicle('truck')?.position ?? truckAt);
        return c.counters['club/inside'] ? 'lounge' : c.counters['club/rail'] ? ENTRY[3] : ENTRY[0];
      },
      // No silence here: the line comes at once, and the director waits until it has been dealt with.
      breath: 40,
      arrive: [
        { person: 'ana', kind: 'wounded', at: 'hurt' },
        // One find on each way.
        { reward: 'phone', at: flatPhone },
        { reward: 'brick', at: yardBrick },
        { reward: 'ammo', at: [3548.6, -32.1, -355.5] },
        // Half a minute into the first fight the first gun is empty. The floor of building 4 is 26 cm above the car park: what lay lower nobody could take.
        { reward: 'ammo', at: [3584.2, -31.94, -370.9] },
        // And whoever is hurt finds the next bandage where the way goes on. The one by the truck drew him thirty metres in the wrong direction.
        { reward: 'heal', at: front4(-9.4, 0.6, 0.26) },
        { reward: 'heal', at: [3545.6, -32.1, -359.4] },
        { reward: 'pistol', at: [3581, -32.2, -407] },
        { reward: 'brick', at: [3583, -31.94, -371.2] },
        { reward: 'brick', at: [3563, -31.94, -403] },
        { director: true }, { setProp: 'leads', active: true }, { person: 'mechanic', to: on(START + MECHANIC.ahead, MECHANIC.side).at, pace: 'run' },
      ],
      settle: [{ setProp: 'leads', active: false }],
      population: [
        // The obvious way. He gathers everybody who is afraid around a fire and shouts louder than he believes it.
        { id: 'flock', kind: 'camp', pastime: true, at: 'pool', count: [6, 7, 8, 9], units: ['priest', 'levy', 'penitent', 'levy', 'spearman', 'levy'] },
        { id: 'edge', kind: 'patrol', pastime: true, at: 'deck4', count: [2, 3, 3, 4], units: ['levy', 'spearman'] },
        // The quick way. Two who have found a refrigerator, and one who has had enough. None of them wants to fight.
        { id: 'thieves', kind: 'looters', pastime: true, at: 'four', count: 2, units: ['looter', 'looter'] },
        { id: 'homesick', kind: 'guard', at: areas.homesick.center, count: 1, units: ['levy'], pose: 'sit', calm: true },
        // The long way. A father, two sons and an uncle with what hung in the barn, and their dogs.
        { id: 'family', kind: 'camp', pastime: true, at: 'north', count: [4, 4, 5, 5], units: ['levy', 'levy', 'levy', 'penitent'] },
        { id: 'dogs', kind: 'patrol', at: 'northBack', count: [1, 2, 2, 3], units: ['dog'], contingent: 'orsola' },
        { id: 'pickets', kind: 'guard', pastime: true, at: 'carports', count: [3, 4, 5, 6], units: ['manAtArms', 'spearman', 'levy'] },
      ],
      // Pilgrims on their first morning: who they are matters more than how many.
      // With cartridges always at hand there may be a few more of them.
      pressure: { limit: 9, rest: [16, 28], bands: ['drum', 'falcon', 'shields', 'riders'], goals: ['kill', 'hold', 'cut'], mobs: false },
      beats: [
        doors, lifeBeat,
        feedBeat,
        { id: 'errand', when: (c) => c.elapsed > 2.5, actions: [lines.mechanic0] },
        { id: 'company/later', when: (c) => alone(c) && !c.person('mate'), actions: [{ person: 'mate', kind: 'student', at: NOOK }] },
        { id: 'company/later/crew', when: (c) => !alone(c) && !c.person(leader(c)), actions: [{ person: 'runner0', kind: 'student', at: NOOK }] },
        // The one who has led them so far goes on leading: through building 4, to where one sees the clubhouse.
        // He waits at every corner until somebody has come, and calls. See guide.ts.
        { id: 'lounge', when: (c) => {
          if (c.used('leads') || !c.near('lounge', 8)) return false;
          const [call] = direction(c, lines.cables);
          if (!call) return false;
          c.act(call);
          return true;
        }, actions: [] },
        { id: 'lead', when: (c) => (guide(c), shut(c, 540), false), actions: [] },
        // The first fight. The line that has been standing before the fire since the dust cleared. Alone one gets it in two parts.
        { id: 'line', when: (c) => c.elapsed > 0.3, actions: [{ group: 'line/left', pose: 'join' }, { orders: 'line/left', apart: true }] },
        { id: 'line/right', // Alone four seconds to breathe and to reload after the last of the first group has fallen, and not for ever.
          when: (c) => { if (c.elapsed > 1 && c.alive('line/left') + c.alive('line/charge') === 0) mark(c, 'line/fallen'); return (alone(c) ? since(c, 'line/fallen') > 4 || c.elapsed > 26 : c.elapsed > 0.9) && mark(c, 'line/second'); }, actions: [{ group: 'line/right', pose: 'join' }, { orders: 'line/right', apart: true }] },
        // Which way they came. Written down, because they will not get back by it.
        {
          id: 'ways',
          when: (c) => {
            closeClub(c);
            dress(c);
            shy(c);
            press(c);
            ease(c);
            flow(c);
            // Past the fence there is a real door. A straight line to the
            // cables from the pool used to point at a closed pane of glass.
            if (c.near(ENTRY[0], 6) || c.near(ENTRY[1], 7)) c.counters['club/rail'] = 1;
            if (c.near(ENTRY[3], 2.2) || c.near('lounge', 6)) c.counters['club/inside'] = 1;
            if (!c.used('leads')) for (const [n, name] of WAYS.entries()) if (c.near(areas[name].center, areas[name].radius + 2)) c.counters['way/came'] = n + 1;
            return false;
          },
          actions: [],
        },
        ...WAYS.map((name, n) => ({
          id: 'shut/' + name,
          // Not in anybody's face: it happens while they are at the other end of the complex.
          when: (c: C) => c.used('leads') && c.counters['way/came'] === n + 1 && clearOfClub(c),
          actions: [...(n ? [] : [{ piece: 'shutter2', do: 'start' } as Action]), { encounter: { band: n === 1 ? 'drum' : 'shields', goal: 'hold', from: name } } as Action],
        })),
        { id: 'preach', gap: 5, when: (c) => !!c.near('pool', 34) && c.alive('flock') > 3, actions: [lines.priest] },
        { id: 'cold', gap: 7, when: (c) => !!c.near('four', 9) && c.alive('thieves') > 0, actions: [lines.loot] },
        { id: 'lyon', gap: 6, when: (c) => !!c.near('homesick', 6) && c.alive('homesick') > 0, actions: [lines.home1] },
        { id: 'warned', gap: 7, when: (c) => !!c.near('homesick', 4) && c.alive('homesick') > 0, actions: [lines.home2] },
        // Somebody lies in the way who cannot walk. Whoever carries her has no hand free, so the others stay close.
        { id: 'ana', gap: 6, when: (c) => !!c.near('hurt', 9), actions: [lines.hurt1] },
        {
          id: 'saved',
          when: (c) => {
            const ana = c.person('ana');
            return !!ana && ana.mode !== 'carry' && ana.health !== 0 && Math.hypot(ana.position[0] - areas.hall.center[0], ana.position[2] - areas.hall.center[2]) < 6;
          },
          actions: [lines.hurt2, { reward: 'heal', at: [3582.2, -32, -371.4] }, { reward: 'heal', at: [3581.6, -32, -370.6] }, { reward: 'ammo', at: [3582.8, -32, -372.2] }],
        },
      ],
      nudge: (c) => {
        // The lounge beat covers the actual pickup. Do not send anybody
        // back to the pool while they search inside the club.
        if (!c.used('leads') && atClub(c)) return [];
        if (c.used('leads') && atClub(c)) return direction(c, lines.out);
        return [...direction(c, c.used('leads') ? lines.truck : lines.idleArmed), cue('truck/cranks')];
      },
      done: (c) => c.used('leads') && atTruck(c, 9),
    },
    {
      id: 'truck',
      resumeAt: areas.hood.center,
      goal: 'Cover the mechanic',
      region: ['complex'],
      beacon: () => 'hood',
      arrive: [{ weather: 'mist', hour: 7.16 }, { setProp: 'cables', active: true }, cue('road/family'), cue('truck/cranks'), lines.mechanic2, { person: 'mechanic', to: on(START + MECHANIC.ahead, MECHANIC.side).at, pace: 'run' }, { reward: 'ammo', at: on(START + 4, -1.8).at }],
      settle: [{ throttle: 'truck', enabled: true }, { throttle: 'left0', enabled: true }, { setProp: 'cables', active: false }],
      population: [{ id: 'lastRank', kind: 'guard', at: 'backGate', count: [5, 6, 7, 9], units: ['levy', 'levy', 'manAtArms'] }],
      // They have understood what the truck is for.
      pressure: { limit: 13, rest: [12, 18], bands: ['engineers', 'drum'], goals: ['burn', 'kill', 'cut'], things: { burn: 'truck' } },
      beats: [
        doors, lifeBeat,
        feedBeat,
        {
          // Not an event: the battery itself. Stays with the truck whatever else happens.
          id: 'battery',
          when: (c) => {
            closeClub(c);
            dress(c);
            shy(c);
            ease(c);
            // It can burn and look like it. It is not lost in six seconds while they fight for it.
            const t = c.vehicle('truck');
            if (t && t.health > 0) {
              c.counters['truck/low'] = Math.min(c.counters['truck/low'] ?? t.health, t.health);
              t.health = Math.max(t.health, 150);
            }
            shut(c, 300);
            // Whoever fights at the edge of the lot is still there.
            const beside = !!atTruck(c, 26);
            c.counters.charge = charge(c);
            alarm(c, beside);
            back(c);
            return false;
          },
          actions: [],
        },
        { id: 'starter', when: (c) => c.elapsed > 12, actions: [cue('truck/cranks')] },
        { id: 'lit', gap: 1, when: (c) => c.counters['truck/low'] < 330, actions: [lines.lit] },
        // The first feet come from the club. Shields follow down the lane.
        // With friends a second file rounds the bus from the south.
        { id: 'foot', when: (c) => c.elapsed > 0.5, actions: [siege(['levy', 'levy', 'spearman'], 'clubWalk')] },
        {
          id: 'south',
          when: (c) => c.players.length > 1 && c.elapsed > 2,
          actions: [siege(['levy', 'spearman', 'levy', 'penitent'], 'clubSouth')],
        },
        {
          id: 'shields',
          when: (c) => c.elapsed > 9,
          actions: [siege(['pavise', 'spearman', 'levy', 'manAtArms'], 'clubLane', true),
            { reward: 'ammo', at: on(START - 1, 4).at }],
        },
        {
          id: 'shieldFlank',
          when: (c) => c.players.length >= 3 && c.elapsed > 12,
          actions: [siege(['pavise', 'levy', 'crossbowman', 'spearman'], 'clubSouth')],
        },
        { id: 'lastFeet', when: (c) => c.players.length > 1 && c.elapsed > 17,
          actions: [siege(['manAtArms', 'levy', 'spearman', 'levy'], 'clubWalk')] },
        { id: 'lastAmmo', when: (c) => c.elapsed > 18, actions: [{ reward: 'ammo', at: on(START - 3.5, 1).at }] },
        { id: 'horse', when: (c) => !single(c) && c.elapsed > 19, actions: [siege(['cavalry', 'cavalry'], 'clubLane', true)] },
        { id: 'horseOne', when: (c) => single(c) && c.elapsed > 19, actions: [siege(['cavalry'], 'clubLane', true)] },
        { id: 'lastHorse', when: (c) => c.players.length >= 3 && c.elapsed > 21, actions: [siege(['cavalry', 'cavalry'], 'clubSouth', true)] },
        { id: 'cough', when: (c) => charge(c) > 0.8, actions: [cue('truck/coughs')] },
      ],
      nudge: () => [cue('truck/cranks')],
      done: (c) => during(c, 'truck') && charge(c) >= 1,
    },
    {
      id: 'drive',
      goal: 'Reach the overpass',
      region: away,
      beacon: onward,
      mark: spareFor,
      arrive: [
        { throttle: 'truck', enabled: true },
        { throttle: 'left0', enabled: true },
        // Tomorrow's toll camp does not stand on the overpass yet.
        { heroSets: { 'strip-tapo': { toll: false, camp: false } } },
        { setProp: 'cables', active: false },
        // The sun comes up while they drive. The change takes about 20 seconds.
        { weather: 'sunrise', hour: 7.28 },
        cue('moment/truck'),
        lines.mechanic4,
        { person: 'mechanic', mode: 'hide' },
        // Stay beside the door. A runner heading for the hall here
        // used to draw people away as soon as the starter caught.
        // A V8 with no muffler, the horn stuck on, high beams. No horse here has ever heard that.
        ...all(chasers, 'flee'),
        { director: false },
      ],
      population: [
        { id: 'cart', kind: 'guard', pastime: true, at: 'block', count: [6, 7, 8, 10], units: ['manAtArms', 'levy', 'levy'], yaw: on(575).yaw + Math.PI },
        // No spears here: a spear stops a car, and nobody could know.
        { id: 'fires', kind: 'camp', pastime: true, at: 'camp', count: [8, 9, 10, 12], units: ['levy', 'levy', 'priest', 'penitent'] },
        { id: 'bridge', kind: 'guard', pastime: true, at: 'underpass', count: [5, 6, 7, 8] },
        { id: 'shop', kind: 'looters', pastime: true, at: 'shop', count: [3, 4, 4, 5], units: ['looter', 'levy', 'looter'] },
        { id: 'verge', kind: 'stragglers', pastime: true, groups: 8, count: 3 },
      ],
      pressure: { limit: 9, rest: [12, 20], mix: [war[5], war[6], lastPush[7]] },
      beats: [
        doors, lifeBeat,
        feedBeat,
        {
          // How far they are, and everything that moves beside them. See drive.ts.
          id: 'along',
          when: (c) => {
            drive(c);
            ease(c);
            return false;
          },
          actions: [],
        },
        { id: 'again', when: (c) => c.elapsed > 7 && !waits(c) && !lingers(c), actions: [...all(chasers, 'resume'), { director: true }] },
        ...sights,
        // Seen from the top of the bank, before anybody has stopped. 840 of them, and the haze does the rest.
        { id: 'there', when: (c) => (c.counters['drive/s'] ?? 0) > 1215, actions: [...van, cue('road/host')] },
      ],
      nudge: () => [lines.idleRoad],
      done: (c) => c.inside('deck'),
    },
    {
      id: 'overpass',
      resumeAt: areas.deck.center,
      region: ['deck'],
      beacon: () => null,
      quiet: true,
      arrive: [
        { weather: 'sunrise', hour: 7.48 },
        { throttle: 'truck', enabled: false },
        // One rider, one lantern, twelve metres away. He does nothing at all.
        { spawn: { unit: 'cavalry', at: 'lantern', count: 1, fixed: true, group: 'lantern', pose: 'guard', yaw: -2.5 } },
        // Whoever was chasing reins in and watches. They know what is on the other side.
        ...all(everyone, 'guard'),
        cue('film/title'),
      ],
      beats: [
        doors, lifeBeat,
        feedBeat,
        // For whoever came up another way.
        { id: 'there', when: (c) => !c.alive('van'), actions: van },
        { id: 'behind', when: (c) => c.elapsed > 0.5, actions: main },
        {
          // Everything counts that a person does when they see that: look, however briefly, walk up to him, shoot.
          id: 'host',
          when: (c) => {
            if (facing(c, areas.hostRoad.center)) c.counters['saw/host'] = (c.counters['saw/host'] ?? 0) + 1 / 30;
            if (c.elapsed > 3 && (c.noise > 24 || c.near('lantern', 6))) c.counters['saw/host'] = 99;
            return false;
          },
          actions: [],
        },
        // Latecomers too.
        { id: 'halt', when: (c) => c.elapsed > 4, actions: all(everyone, 'guard') },
      ],
      // Over when somebody has really taken it in. Whoever refuses to look gets half a minute.
      done: (c) => during(c, 'overpass') && c.elapsed > 6 && ((c.counters['saw/host'] ?? 0) > 6.5 || c.elapsed > 26),
    },
  ],
} satisfies Mission;
