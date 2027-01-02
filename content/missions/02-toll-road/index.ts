import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { areas, atReceipts, barrier, brush, clock, closed, deck, DOORWAY, fires, GATE, HOOK, ladders, motelDoors, NORTH, ranks, SOUTH, starts, tollGate, truckAt } from './places.ts';
import { alone, noRiders, ride, below, calledUp, heldBack, rounds, aboard, along, board, calledOff, scatter, gateLost, tough, calm, clearRoad, convoy, convoyAt, dismiss, free, freed, gate, gateFalls, onDeck, open, pullers, riding, seated, settled, pullBack, shies, remains, spears, strays, through, truck, wrecks } from './road.ts';
import { keepFires } from './fires.ts';
import { camp, trodden } from './camp.ts';
import { FELLED, lying } from './trunks.ts';
import { host as game, mark, since } from '../06-home-court/host.ts';
import { inside } from '../../../src/sim/region.ts';
import { lines, voices } from './lines.ts';
import set from './set.json' with { type: 'json' };
import { volley } from './volley.ts';
import { cars } from './cars.ts';
import { life, lifeClosed, lifeProps, lifeSetup } from './life.ts';
import { closed as nothingYet, load, props as loads } from './load.ts';
import { closed as shut, ines, inesAtWalt, CREW, opened, patrolWay, pickers, props as inesProps, SEDAN, shoulder, besideTree } from './ines.ts';
import { batteries, cartRolls, CARS_AT, closed as noCart, HOODS, props as cartProps, ready, there, fitted, needsBattery, bothCars } from './cart.ts';
import { closed as noFare, fare, fareBeacon, honoured, props as fareProps, settled as counted, SPOT } from './fare.ts';
import { CLAIM, closed as noTug, CORNER, GRABBERS, ROUND, loot, props as tugProps, THIEVES } from './tug.ts';
import { BACK, BACKMEN, closed as noTrap, FRONT, FRONTMEN, loose, POLEMEN, props as trapProps, shafts, SIDE, trap } from './trap.ts';
import { closed as noHarold, everybody, harold, hears, listening, props as haroldProps, spared, WALKIN } from './harold.ts';
import { BESIDE, closed as noStall, props as stallProps, rolls, stall, stallBeacon } from './stall.ts';
import { offIt } from './bands.ts';
import { course, landing, LIP, onStair, PIER_AT, rampAt, stairFoot, SPAN, TOP, Z } from './flyover.ts';
import { afterwards, big, moment, fell, isUp, shy, sits, wayOut, word } from './moment.ts';

// One pickup, one wall, one gate, eleven people. See PLAN.md, and road.ts for everything that moves by itself.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
const standing = (c: C) => c.players.filter((p) => p.health > 0);

const road: Encounter[] = [
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry', 'cavalry'] },
  { id: 'column', contingent: 'pilgrims', units: ['sergeant', 'levy', 'spearman', 'levy', 'levy'] },
  { id: 'hounds', contingent: 'orsola', units: ['dog', 'dog', 'cavalry'] },
];
const strip: Encounter[] = [
  { id: 'bolts', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'levy'] },
  { id: 'takers', contingent: 'redBoar', units: ['looter', 'looter', 'hookman'] },
  { id: 'wet', contingent: 'pilgrims', units: ['levy', 'levy', 'spearman', 'manAtArms'] },
  ...road,
];
/** The same without horses. At the gate one rider after another was the whole fight. */
const onFoot = strip.filter(({ id }) => id !== 'riders' && id !== 'hounds');
const under: Encounter[] = [
  ...onFoot,
  { id: 'bridgemen', contingent: 'household', units: ['manAtArms', 'manAtArms', 'spearman', 'crossbowman', 'levy'] },
];
const push: Encounter[] = [
  ...strip,
  { id: 'bridgemen', contingent: 'household', units: ['manAtArms', 'manAtArms', 'spearman', 'crossbowman', 'levy'] },
  { id: 'toll', contingent: 'household', units: ['manAtArms', 'manAtArms', 'manAtArms', 'manAtArms', 'manAtArms', 'crossbowman', 'crossbowman', 'sergeant'], plan: 'tollwall' },
];

/** The wall in four pieces, so that a hole in it is a hole and the rest can make up its mind. */
const piece = (at: readonly number[]) => {
  const side = 0.786 * (at[0] - 2575.7) + 0.619 * (at[2] + 424);
  return side < -12 ? 'wallWest' : side < -2.6 ? 'wallLeft' : side > 2.6 ? 'wallRight' : 'wallMiddle';
};
const PIECES = ['wallWest', 'wallLeft', 'wallMiddle', 'wallRight'] as const;
const EAST = -Math.PI / 2;
const FULL = Object.fromEntries(PIECES.map((p) => [p, ranks.filter((at) => piece(at) === p).length]));
const wallHurt = (c: C) => PIECES.some((p) => c.alive(p) < FULL[p]);
const send = (units: UnitId[], from: string | Vec3, group: string, horn = false, plan?: string): Action => ({
  send: units, from, group, horn, contingent: units[0] === 'cavalry' || units[0] === 'dog' ? 'orsola' : 'household', ...(plan && { plan }),
});
/** Somebody comes. More players are not more of the same: from two on there is a second thing to deal with, somewhere else. */
const crew = (c: C, ...by: Action[][]) => by.slice(0, Math.max(1, c.players.length)).flat().forEach((a) => c.act(a));
const wall = (shields: number, bows: number, from: string, horn = false) => send([...Array<UnitId>(shields).fill('manAtArms'), ...Array<UnitId>(bows).fill('crossbowman'), 'sergeant'], from, 'toll', horn, 'tollwall');
const builders = (from: string, bows = true) => send(['engineer', 'engineer', 'manAtArms', 'manAtArms', 'manAtArms', bows ? 'crossbowman' : 'levy'], from, 'works', false, 'tollworks');
/** On foot, from behind, and they want the truck. */
const takers = (from: string, group = 'rush'): Action => ({ ...send(['looter', 'looter', 'hookman'], from, group), contingent: 'redBoar' } as Action);
/** Nobody steps out of the air: the engine waits until nobody looks there. Whoever pushes the cart looks at the inn all the way, and nobody ever came. So from the first place unless he faces it. */
const unseen = (c: C, first: string, other: string) => {
  const p = c.players[0], at = game(c).mission.areas[first]?.center;
  return p && at && -Math.sin(p.yaw) * (at[0] - p.position[0]) - Math.cos(p.yaw) * (at[2] - p.position[2]) > 0 ? other : first;
};
/** Open ground on three sides of the car park, a short run from everything in it. Of these the one that nobody looks at and nobody stands on. */
/** `side`: 0 the best of them, 1 the best one that lies in another direction, 2 one that is neither. */
const behind = (c: C, side = 0): Vec3 => {
  const up = standing(c), seen = (at: Vec3) => Math.max(...up.map((p) => { const dx = at[0] - p.position[0], dz = at[2] - p.position[2], d = Math.hypot(dx, dz) || 1; return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d + (d < 19 ? 2 : d / 60); }));
  if (!up.length) return ROUND[side];
  const at = up[0].position, best = [...ROUND].sort((a, b) => seen(a) - seen(b)), way = (q: Vec3) => Math.atan2(q[0] - at[0], q[2] - at[2]), taken: Vec3[] = [];
  for (let k = 0; k <= side; k++) taken.push(best.find((q) => taken.every((o) => Math.cos(way(q) - way(o)) < 0.5)) ?? best[k]);
  return taken[side];
};
/** They want the batteries from whoever has them, see `claim` in tug.ts. For each player more there is one more from the same side, and from three on also somebody from a third, with bows: three of them have their hands free. */
const claimants = (c: C, side: number, ...units: UnitId[]) => {
  const n = c.players.length;
  c.act(send([...units, ...(['spearman', 'penitent', 'penitent'] as const).slice(0, n - 1)], behind(c, side), CLAIM));
  if (n > 2) c.act(send(['crossbowman', 'penitent', 'crossbowman', 'penitent', 'spearman'].slice(0, n + 1) as UnitId[], behind(c, 2), CLAIM));
  return true;
};
const riders = (from: string, group = 'rush') => send(['cavalry', 'cavalry', 'cavalry'], from, group);
/** The walls that open for a volley. On the bridge the bows stand behind both decks' shields, on the trestle on the pier behind it. */
const line = (c: C) => volley(c, { id: 'line', shields: PIECES, bows: 'bows', along: [0.786, 0.619], front: [0.619, -0.786], near: 16, far: 130, every: 8 });
const exit = (c: C) => volley(c, { id: 'exit', shields: ['trestle'], bows: 'pier', along: [0, 1], front: [1, 0], near: 9, far: 70, every: 7 });
/** The wall is gone and the bows are still there, across the gap. */
const across = (c: C) => volley(c, { id: 'gap', shields: [], bows: 'pier', along: [0, 1], front: [1, 0], near: 5, far: 60, every: 4, beside: c.players.length === 1 });
/** The host on the interstate, far enough back to be a colour and not yet men. */
const host = (side: number, back: number, count: number): Action => ({
  spawn: { unit: 'levy', at: deck(side, back, -28.2), count, group: 'host', yaw: SOUTH, pose: 'guard', fixed: true },
});
/** What is meant to come over it: a column on the bridge, in step, with somebody who counts. They see it go. */
const column: Action[] = [
  ...[-3, 0, 3].map((side): Action => ({ spawn: { unit: 'levy', at: deck(side, 26), count: 14, group: 'column', yaw: EAST, pose: 'guard' } })),
  { spawn: { unit: 'sergeant', at: deck(-3, 12), group: 'column', yaw: EAST, pose: 'guard' } }, { spawn: { unit: 'bearer', at: deck(3, 12), group: 'column', yaw: EAST, pose: 'guard' } },
];
/** The shield wall on the trestle, and who comes down the ramp in front of it. */
/** 80 cm from man to man, like the wall on the bridge: eight files, and in the fourth rank the middle is open for who carries the cloth. An even number, for every second one steps aside (volley.ts). */
const trestle = [0, 1, 2, 3].flatMap((rank) => (rank < 3 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 5, 6, 7]).map((i): Vec3 => [LIP - SPAN - 2.2 - rank * 1.1, TOP, Z + (i - 3.5) * 0.8]));
const onRamp = (p: Vec3) => p[0] > LIP - 1 && p[0] < 2722 && Math.abs(p[2] - Z) < 5 && p[1] > -31.4;
const highway = ['highway', 'eastBank', 'westBank'];
const everywhere = [...highway, 'west', 'under'];

/** What the burger place looks like from outside: men with lists, cars in rows, people behind glass. */
const people: Action[] = [
  { person: 'walt', kind: 'neighbour', at: [2378.6, -28.1, -362.4] },
  { person: 'rosa', kind: 'neighbour', at: [2374.4, -28.1, -363] },
  { person: 'teo', kind: 'student', at: [2381.8, -28.1, -365.2] },
];
/** Where something can be done about the gate: at the chain with a truck, otherwise at their winch behind it. */
const gateBeacon = (c: C) => {
  // Asked from another act, it is where this one ends.
  if (c.id !== 'gate') return 'gate';
  if (!freed(c)) return 'bar';
  // Under the hood of whatever boils on the chain.
  if (c.prop('hood')?.active) return c.prop('hood')!.position;
  if (c.counters.towing !== undefined) return 'gate';
  // Nothing is left that could pull: then their own winch, through the gap. See `noCars`.
  return pullers(c) ? HOOK : 'windlass';
};
/** Where each act ends, for whoever is furthest along. */
const ends: Record<string, Vec3> = { line: deck(0, 0), strip: areas.dining.center as Vec3, ines: SEDAN, batteries: CARS_AT, fare: SPOT, gate: GATE, stall: BESIDE, out: areas.span.center as Vec3, motel: areas.court.center as Vec3 };
/** Whoever drives comes first in `out`: he takes the others along, and with the marker at the stair he was sent back and forth for minutes.
 * There is one marker for all of them, and it goes by whoever is furthest along. With the first in the list it led one player off the ramp, because another one was still in town. */
const foremost = (c: C) => {
  const far = (p: C['players'][number]) => {
    const [x, , z] = ends[c.id] ?? ends.motel;
    return Math.hypot(p.position[0] - x, p.position[2] - z) - (c.id === 'out' ? (onRamp(p.position) || p.position[1] > -21 ? 1000 : 0) + (p.vehicle !== null ? 400 : 0) : 0);
  };
  const up = standing(c), was = up.find((p) => p.id === c.counters['way/who']), best = up.reduce<typeof was>((a, p) => (a && far(a) <= far(p) ? a : p), was);
  return best && was && far(was) - far(best) < 25 ? was : best;
};
/** Down the middle of the interstate, fifty metres at a time: at its sides stand dead cars, and a marker far ahead leads right into them. */
const lanes = (c: C): Vec3 | string => {
  const p = foremost(c)?.position;
  if (!p || p[1] < -30) return 'toll';
  const x = p[0] - 2575.7, z = p[2] + 424, side = 0.786 * x + 0.619 * z, next = Math.floor((along(p) - 22) / 50) * 50;
  // Under the beam it goes on: the act ends behind it, not on the spot.
  if (onDeck(p) && along(p) < 9) return deck(0, -30);
  return next < 50 || Math.abs(side) > 13 ? 'toll' : deck(0, next, -25.5 - Math.max(0, next - 40) * 0.0098);
};
/** Off the bridge: along it to where both decks are one road again, and there down the grass. The sign lies straight across the rail, and a truck stays hanging in that. */
const down = (c: C): Vec3 | null => {
  const first = foremost(c), p = first?.position;
  // On foot, under the bridge is nearer.
  if (!p || (!['strip', 'ines'].includes(c.id) && (!['batteries', 'fare', 'gate', 'stall'].includes(c.id) || first.vehicle === null)) || p[1] < -28 || p[0] < 2492 || !onDeck(p) && p[0] > 2560) return null;
  const side = 0.786 * (p[0] - 2575.7) + 0.619 * (p[2] + 424);
  return along(p) > -56 ? deck(side < -14 ? -22 : 0, -64) : [2484, -29.4, -366];
};
/** One stretch of the way at a time, for whoever is not on the road yet: down the bank, out from under the new bridge, along the road. */
/** Between the posts beside the road, town side. Whoever is in there is led out of it first, and all the way: at its very edge the marker went to and fro. */
const inBay = (p: Vec3, edge: number) => p[0] > 2574 && p[0] < 2622 && p[2] < edge && p[2] > -442 && p[1] < -26.4;
/** The middle between two pillars. */
const GAP = 2539.65;
const stretch = (c: C): Vec3 | null => {
  const who = foremost(c), p = who?.position;
  if (!p) return null;
  // The gate is open, and what they built beside it still stands. So through the middle of it, and off the bank on this side of all that.
  if (c.id === 'out' && p[0] > 2538 && p[0] < 2566 && p[2] > -391 && p[1] > -30.5 && p[1] < -26) return [2568, -32, -400];
  // A row of pillars stands along the north side of its lane, before the gate and behind it, 3.5 m from one to the next. A car that comes from
  // the bank is led through one gap, squarely, and everybody then along the middle of the lane until the last pillar is behind them.
  if (c.id === 'out' && p[0] < 2550 && p[1] < -28) {
    if (who!.vehicle !== null && p[2] > -410 && p[0] > 2526) return Math.abs(p[0] - GAP) < 1.1 ? [GAP, -31.2, -414] : [GAP, -31, -402.5];
    return Math.abs(p[2] + 412) < 6 && p[0] > 2526 ? [2572, -32, -412.6] : [2534.4, -31.4, -413.4];
  }
  if (c.id === 'out' && p[0] < 2574 && p[1] < -28 && Math.abs(p[2] + 412) < 6) return [2584, -32, -412.6];
  // Up there already, from the ramp or over their own gangway.
  // Low down on it, after all is over, the way is the same as beside it, and stays that (`way/off`): along its edge, and with every step up again, the marker went to and fro.
  if ((onRamp(p) && !(c.id === 'motel' && (c.counters['way/off'] || p[1] < -30.3))) || (p[1] > -21 && p[0] > 2589 && p[0] < LIP + 1 && Math.abs(p[2] - Z) < 5)) return c.id === 'out' ? areas.span.center as Vec3 : rampAt(80);
  if (p[1] > -27 && p[0] < 2606) return [2640, -33, -448];
  // The last landing of the stair lies beside the ramp, as high as it. From there it is one step, and not back down.
  if (c.id === 'out' && p[1] > -21 && p[0] > LIP && p[0] < 2668 && Math.abs(p[2] - Z) < 11) return areas.span.center as Vec3;
  // On foot, below the new bridge: up the workmen's stair. At its foot and on it, simply on.
  if (c.id === 'out' && who!.vehicle === null && p[0] > 2600 && p[0] < (c.counters['way/stair'] ? 2700 : 2668) && p[1] < -19) return (p[1] > -31 && p[2] < -420 && p[2] > -424) || Math.hypot(p[0] - stairFoot[0], p[2] - stairFoot[2]) < 3 ? areas.span.center as Vec3 : stairFoot;
  // Beside the ramp, at its rail: round the foot of it. The marker up on the ramp lay eight metres away and could not be reached from there.
  if (c.id === 'out' && c.counters['way/beside']) return areas.foot.center as Vec3;
  if (inBay(p, c.counters['way/bay'] ? -412.5 : -417)) return [2606, -31.9, -410];
  // It changes where nothing stands beside the road. At the stair a truck went to and fro between the two for a minute and a half.
  // In the last act too: straight at the motel led back into the strip above, and two people went to and fro there for four minutes.
  if (p[0] < 2656 && (c.id === 'out' || c.id === 'motel')) return [2672, -32.2, -410.2];
  // A car goes on along the road until it is past the trees at its edge, and turns to the foot of the ramp there.
  if (c.id === 'out' && who!.vehicle !== null && p[0] < 2702 && p[1] < -28) return [2708, -32.2, -403];
  return p[0] < 2690 && c.id === 'motel' ? [2698, -32.2, -438] : null;
};
/**
 * One of the two cars stands there and waits for whoever is on foot down on the road, as in `onFoot` in road.ts. Not for whoever is on the workmen's stair or up on
 * the new road: when one of four had fallen off the stair and the car stopped for him, the marker called the other three down again from the top, thirteen metres.
 */
const doorOpen = (c: C) => { const p = foremost(c), at = p?.position; return at && p!.vehicle === null && c.id === 'out' && at[1] < -26 && !onStair(...at) && !c.counters['way/door'] ? ride(c, at) : null; };
/** At its door the marker shows where to drive to, and not the door. */
const atDoor = (c: C) => {
  const p = foremost(c), at = p && p.vehicle === null ? ride(c, p.position) : null, d = at ? flat2(at, p!.position) : 99;
  if (d < 4) c.counters['way/door'] = 1;
  else if (d > 9) delete c.counters['way/door'];
};
const flat2 = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Nobody tells stories while the bridge breaks. */
const calmly = (c: C) => !c.big || c.big === 'over';
/** Clear of the stair, with the whole road in front of it. */
const BROUGHT: Vec3 = [2648, -32.2, -409];
/** Whoever is far ahead of the others is caught up with. */
const catchUp = alive('catchUp', (c) => {
  if ((c.id !== 'out' && c.id !== 'motel') || c.elapsed < (c.near('gate', 40) ? 8 : 0.5)) return;
  board(c);
  if (!open(c)) gateFalls(c);
  // Walt has driven it through for them, if they left it behind.
  const t = truck(c);
  if (t && c.id === 'out' && !t.occupants.length && c.counters['truck/brought'] === undefined && clearRoad(c, t.position, BROUGHT) && mark(c, 'truck/brought')) {
    t.position = [...BROUGHT];
    t.yaw = EAST;
    t.speed = 0;
  }
});
/** Back with her: on foot straight home, in a car along the shoulder first, because between the rows there is no way through. */
const homeward = (c: C): Vec3 | string => {
  const who = foremost(c), p = who?.position;
  if (p && who.vehicle !== null && c.counters['way/round'] === undefined) {
    if (c.near(shoulder, 5)) mark(c, 'way/round');
    else if (onDeck(p) && along(p) < -97 && 0.786 * (p[0] - 2575.7) + 0.619 * (p[2] + 424) > -30) return shoulder;
  }
  // Whoever is down once is led home, also if a step in the fight takes him up the bank again. At its edge it went to and fro several times a second.
  const bank = p && p[0] < 2512 && c.counters['way/down'] !== undefined ? null : down(c);
  if (p && p[0] < 2500 && !bank) mark(c, 'way/down');
  return bank ?? (p && who.vehicle !== null && p[0] > 2452 && p[0] < 2512 ? besideTree : 'bar');
};
/** They have a receipt, and there is a boot on it. */
const boot = (c: C) => c.counters['fare/paid'] !== undefined && c.counters['fare/peeps/2'] !== undefined;
/** At the door is there: whoever stood before it, or had come in through a wall, had nothing happen to him until he lifted the bar or stood among them. */
const inPlace = (c: C) => c.inside('dining') || c.used('bar') || (c.id === 'strip' && (!!c.near('bar', 3) || !!c.near('dining', 9)));
/** What the goal says from the road to the moment Harold comes out. */
const PLACE = 'Reach the burger place', HEAR = 'Hear them out', HAROLD = 'Open the walk-in';
const visit = (c: C) => (c.counters['harold/tells/0'] !== undefined ? HAROLD : freed(c) || c.counters['door/asks'] !== undefined ? HEAR : PLACE);
/** Two days of men with lists: they do not open for everybody. One question, and whoever has ever eaten here knows the answer. */
const trusted = (c: C) => {
  if (!listening(c)) return false;
  if (mark(c, 'door/asks')) c.act(cue('door/asks'));
  ([[0.5, lines.doorWho], [4, lines.doorProve], [8.5, lines.doorAnswer], [12.5, lines.doorOpen]] as const).forEach(([at, line], k) => { if (since(c, 'door/asks') >= at && mark(c, 'door/' + k)) c.act(line); });
  return since(c, 'door/asks') > 15.5;
};

/** Lives in every act from the start: the gate can be opened and the people let out in any order. */
/** Start looking for a clear moment at the gate. One player can already be
 * watching the bridge when the others finish pushing the car. Check both
 * outside files as well as the middle, even on the first step of "out". */
const assembly = [5, 12, 19, 26, 33].flatMap((along) => [-3, 0, 3].map((side) => deck(side, along)));
const bridge = (c: C) => {
  if (c.id !== 'gate' && c.id !== 'stall' && c.id !== 'out') return;
  if (c.counters['column/there'] === undefined) {
    // A game that begins on the bridge has no previous view of the empty deck.
    const opening = c.id === 'out' && game(c).s.since <= 1;
    if (!opening && assembly.some((at) => c.near(at, 9) || c.sees(at, 140))) return;
    mark(c, 'column/there');
    for (const x of column) c.act(x);
  }
  if (c.id === 'out') return;
  const a = game(c).s.army, group = a.groups.indexOf('column');
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === group) a.calm[i] = 1;
};
const always: Beat[] = [
  alive('bridge', bridge),
  alive('seated', seated),
  alive('wrecks', wrecks),
  alive('gate', gate),
  alive('trodden', trodden),
  alive('spears', spears),
  alive('remains', remains),
  alive('fires', (c) => { if (c.id === 'line') keepFires(c, fires.line); if (c.id !== 'motel') keepFires(c, fires.strip); if (c.id === 'strip' && !freed(c)) keepFires(c, fires.ahead); if (open(c)) keepFires(c, fires.east); }),
  alive('doors', (c) => { if (!freed(c) && (inPlace(c) || c.counters['door/asks'] !== undefined) && (!['line', 'strip'].includes(c.id) || trusted(c))) free(c); }),
  alive('trap', trap),
  alive('harold', harold),
  alive('spared', spared),
  alive('ines', ines),
  alive('batteries', (c) => batteries(c, () => board(c))),
  alive('fare', fare),
  alive('honoured', honoured),
  alive('stall', stall),
  alive('convoy', convoy),
  alive('load', load),
  alive('strays', strays),
  alive('patrols', through),
  alive('life', life),
  alive('foremost', (c) => {
    const p = foremost(c);
    if (p) c.counters['way/who'] = p.id;
    if (p && inBay(p.position, -417)) c.counters['way/bay'] = 1;
    else if (!p || !inBay(p.position, -412.5)) delete c.counters['way/bay'];
    // Off the ramp, or at the foot of it: from then on the marker leads away from it, until he is really up there again.
    if (c.id !== 'motel' || (p && onRamp(p.position) && p.position[1] > -26.5)) delete c.counters['way/off'];
    else if (p && (!onRamp(p.position) || p.position[1] < -30.3)) c.counters['way/off'] = 1;
  }),
  alive('shy', shy),
  alive('fell', fell),
  alive('offIt', (c) => offIt(game(c))),
  { id: 'met', when: (c) => c.id === 'strip' && since(c, 'freed') > 0.4 && mark(c, 'said/walt1'), actions: [lines.walt1] },
  // She says it beside whoever drives her car, a little before one sees the truck.
  { id: 'sister', when: (c) => c.id === 'out' && !c.big && since(c, 'rode/two') > 2.5 && since(c, 'ramp/told') > 4, actions: [lines.rosa] },
  // Turning their own winch or hanging the chain on is heard on the whole bridge. Bolts only where a second one can watch for them: alone they came out of the dark while both hands were on the chain.
  { id: 'heard', when: (c) => (c.counters.hooked !== undefined || c.work('windlass') > 0.25) && mark(c, 'heard') && (c.players.length === 1 ? c.act(send(['levy', 'manAtArms', 'levy', 'spearman'], 'innLot', 'rush', true)) : crew(c, [wall(6, 2, 'innLot', true)], [takers('lot')], [wall(4, 2, 'frontage')], [riders('innLot')]), true), actions: [{ group: 'fires', pose: 'join' }] },
  { id: 'heard2', when: (c) => since(c, 'heard') > 11 && !open(c) && mark(c, 'heard2') && (crew(c, [takers('lot')]), true), actions: [{ group: 'sleepers', pose: 'join' }] },
  { id: 'heard3', when: (c) => since(c, 'heard') > 24 && !open(c) && mark(c, 'heard3'), actions: [send(['levy', 'levy', 'manAtArms', 'levy'], 'frontage', 'rush')] },
  // The engine counts every phase of a band.
  { id: 'built', gap: 4, when: (c) => !c.big && !!c.counters['band/tollworks/built'] && mark(c, 'said/built'), actions: [lines.built] },
  { id: 'pumps', when: (c) => c.used('pumps') && mark(c, 'pumps'), actions: [
    { blast: 'pumps', radius: 11, kind: 'propane', damage: 260 }, { group: 'stores', pose: 'flee' }, cue('pumps/burn'),
  ] },
];

export default {
  id: '02-toll-road', supplies: 'army', voices,
  // Horses keep out of walls and columns with head and croup, and never squeeze through. See horse.ts.
  firmHorses: true,
  /* The four trees that stood where they built the ramp: cut for it. */ felled: FELLED,
  day: 1,
  contingent: 'household',
  start: starts[0],
  starts,
  yaw: SOUTH,
  areas,
  course,
  set: set as unknown as Mission['set'],
  structures: [barrier, closed, camp, lying, brush],
  cars,
  ladders,
  // Four flat sheets on poles. Ours is in camp.ts.
  heroSets: { 'strip-tapo': { camp: false } },
  objectives: [],
  setup: [
    { weather: 'rain', hour: clock(17, 10) },
    { vehicle: 'pickup', at: truckAt, yaw: SOUTH, tag: 'truck' },
    // What was taken as toll. The keys are in the dining room, but these two belong to people who are there.
    { vehicle: 'suburban', at: [2411, -29.1, -386], yaw: -1.9, tag: 'one' },
    // Turned away from the tree in front of it: straight on, it went through that.
    { vehicle: 'sedan', at: [2403.3, -28.9, -386.6], yaw: -0.85, tag: 'two' },
    { vehicle: 'sedan', at: deck(3.2, 128, -26.4), yaw: SOUTH + 0.7 },
    { vehicle: 'sedan', at: deck(-4.4, 104, -26.1), yaw: SOUTH - 0.5 },
    motelDoors,
    ...people,
    ...ranks.map((at): Action => ({ spawn: { unit: 'manAtArms', at, group: piece(at), yaw: NORTH, pose: 'guard', fixed: true } })),
    { spawn: { unit: 'bearer', at: deck(-3.4, 24), group: 'wallLeft', yaw: NORTH, pose: 'guard', fixed: true } },
    { spawn: { unit: 'bearer', at: deck(3.4, 24), group: 'wallRight', yaw: NORTH, pose: 'guard', fixed: true } },
    ...[-5.4, -3.2, -1.1, 1.1, 3.2, 5.4].map((side): Action => ({ spawn: { unit: 'crossbowman', at: deck(side, 30.2), group: 'bows', yaw: NORTH, pose: 'guard', fixed: true } })),
    ...[-22.5, 0, 6].map((side): Action => ({ spawn: { unit: 'sergeant', at: deck(side, 32.2), group: piece(deck(side, 34)), yaw: NORTH, pose: 'guard', fixed: true } })),
    ...nothingYet,
    ...lifeClosed,
    ...shut,
    ...noCart,
    ...noFare,
    ...noStall,
    ...noHarold,
    ...noTrap,
    ...noTug,
    host(-6, 338, 90), host(6, 338, 90), host(0, 352, 90),
    // One who carries the colours or gives the orders for every thirty.
    ...Array.from({ length: 10 }, (_, i): Action => ({ spawn: { unit: i % 2 ? 'sergeant' : 'bearer', at: deck(-9 + (i % 5) * 4.5, 329 + (i > 4 ? 10 : 0), -28.2), group: 'host', yaw: SOUTH, pose: 'guard', fixed: true } })),
    ...trestle.map((at): Action => ({ spawn: { unit: 'manAtArms', at, group: 'trestle', yaw: EAST, pose: 'guard', fixed: true } })),
    { spawn: { unit: 'bearer', at: [LIP - SPAN - 5.6, TOP, Z], group: 'trestle', yaw: EAST, pose: 'guard', fixed: true } },
    ...[-3, -1.5, 0, 1.5, 3].map((z): Action => ({ spawn: { unit: 'crossbowman', at: [PIER_AT + 1.6, TOP, Z + z], group: 'pier', yaw: EAST, pose: 'guard', fixed: true } })),
    { spawn: { unit: 'sergeant', at: [PIER_AT, TOP, Z], group: 'pier', yaw: EAST, pose: 'guard', fixed: true } },
    // Parked on the ramp, nose up, with room to pass it.
    { vehicle: 'pickup', at: rampAt(73, 2.9), yaw: Math.PI / 2, tag: 'spare' },
    ...lifeSetup,
    { setProp: 'hook', active: false },
    { reward: 'brick', at: deck(6.4, 82, -26) },
    { reward: 'propane', at: deck(5.6, 80, -26) },
    { reward: 'heal', at: 'median' },
    { reward: 'ammo', at: 'toll' },
    { reward: 'leverAction', at: [2380.4, -28.1, -360.4] },
    { reward: 'heal', at: [2374.6, -28.1, -365.6] },
    // The rifle is at the counter. Its box is where the staff were making tea.
    { reward: 'ammo', at: 'kitchen' },
    { reward: 'bottle', at: atReceipts },
    { reward: 'brick', at: [2390.4, -28.2, -352] },
    { reward: 'propane', at: [2391.4, -28.2, -351] },
    { reward: 'propane', at: [2392.6, -28.2, -352.2] },
    { reward: 'brick', at: [2512, -31.1, -417] },
    { reward: 'ammo', at: 'mouth' },
    { reward: 'heal', at: [2572, -31.7, -404.5] },
    { reward: 'ammo', at: 'store' },
    { reward: 'heal', at: [2728, -31.4, -347] },
  ],
  props: [
    // In the doorway itself, at the height of his hands.
    { id: 'bar', at: [DOORWAY.at[0], DOORWAY.at[1] + 1.05, DOORWAY.at[2]], via: 'use', radius: 2.4, says: 'Hold: lift the bar', work: 0.8, actions: [cue('bar/off')] },
    ...loads,
    ...lifeProps,
    ...inesProps,
    ...cartProps,
    ...fareProps,
    ...stallProps,
    ...haroldProps,
    ...trapProps,
    ...tugProps,
    { id: 'hook', at: HOOK, via: 'use', radius: 3, says: 'Hook the chain on', actions: [] },
    { id: 'windlass', at: [2554.6, -30.6, -411], via: 'use', radius: 2.4, says: 'Hold: let the gate down', work: 3, actions: [cue('windlass/turned')] },
    { id: 'pumps', at: [2708.6, -30.6, -373.1], via: 'shot', radius: 1.3, actions: [] },
  ],
  acts: [
    {
      id: 'line',
      goal: 'Get past the bridge',
      region: everywhere,
      beacon: lanes,
      // The first seconds belong to the picture. Whoever drives, shoots or is seen ends them.
      quiet: true,
      arrive: [cue('film/hazard')],
      settle: [...[...PIECES, 'bows'].map((group): Action => ({ group, pose: 'flee' })), tollGate],
      population: [
        { id: 'tent', kind: 'camp', pastime: true, at: 'tents', count: [5, 6, 8, 9], units: ['levy', 'spearman', 'priest', 'levy'] },
        { id: 'west', kind: 'guard', pastime: true, at: [2606, -29.4, -520], count: [3, 4, 5, 6], units: ['spearman', 'levy', 'spearman'] },
        // Close on both sides of the first two hundred metres. They have never seen one of these drive at them.
        { id: 'first', kind: 'looters', pastime: true, at: deck(-10.4, 206, -27.2), count: [3, 3, 4, 4], units: ['levy', 'looter', 'levy'] },
        { id: 'second', kind: 'guard', pastime: true, at: deck(10.2, 176, -27), count: [4, 4, 5, 6], units: ['levy', 'spearman', 'levy', 'priest'] },
        { id: 'third', kind: 'camp', pastime: true, at: deck(-11, 112, -26.3), count: [5, 5, 6, 7], units: ['levy', 'levy', 'manAtArms'] },
        { id: 'jam', kind: 'looters', pastime: true, at: 'jam', count: [3, 3, 4, 5], units: ['looter', 'looter', 'levy'], contingent: 'redBoar' },
        { id: 'bank', kind: 'patrol', pastime: true, at: [2672, -31.5, -470], count: [3, 4, 5, 5] },
        // Down at the burger place, two carts and whoever pushes them, see trap.ts, and the men at the scale. They stand here because of whoever drives in there with the whole car park
        // before his eyes: once the game runs nobody is put where somebody looks, and the place was empty until he had turned his back on it.
        { id: FRONTMEN, kind: 'guard', at: FRONT, count: [3, 4, 5, 5], units: ['levy', 'looter', 'levy'], contingent: 'redBoar' },
        { id: BACKMEN, kind: 'guard', at: BACK, count: [3, 4, 5, 6], units: ['spearman', 'hookman', 'looter', 'levy'], contingent: 'redBoar' },
        { id: POLEMEN, kind: 'guard', at: SIDE, count: [1, 1, 2, 2], units: ['spearman', 'levy'], contingent: 'redBoar' },
        { id: 'clerk', kind: 'guard', at: [2392, -28.6, -377], count: [4, 5, 6, 8], units: ['manAtArms', 'levy', 'spearman', 'crossbowman'] },
      ],
      pressure: { limit: 9, rest: [16, 28], mix: road },
      beats: [
        alive('aboard', aboard),
        // After the warning from behind, give a stationary driver both ways
        // forward. The next cavalry charge stays on its own clock.
        alive('first/turn', (c) => {
          if (c.elapsed > 27 && c.near(truckAt, 12) && standing(c).every(p => along(p.position) > 244) && mark(c, 'said/line')) c.act(lines.idleLine);
        }),
        alive('truck', tough),
        alive('volley', line),
        ...always,
        // Right after the first volley, while there is time to aim for the next one.
        { id: 'lanes', when: (c) => since(c, 'said/volley') > 1.9 && since(c, 'said/volley') < 5, actions: [lines.gap] },
        { id: 'go', when: (c) => c.seen || c.noise > 30 || c.elapsed > 26 || standing(c).some((p) => along(p.position) < 244), actions: [{ director: true }] },
        { id: 'back', gap: 2, when: (c) => c.elapsed > 17, actions: [send(['cavalry', 'cavalry', 'cavalry'], 'behind', 'chase', true), lines.behind] },
        // Nobody stays on this road. The host walks, and it does not stop.
        { id: 'march', when: (c) => c.elapsed > 75, actions: [send(['levy', 'spearman', 'levy', 'levy', 'manAtArms', 'levy', 'levy', 'levy'], 'behind', 'chase', true)] },
        { id: 'march2', when: (c) => c.elapsed > 125, actions: [send(['penitent', 'levy', 'penitent', 'levy', 'levy', 'spearman', 'levy', 'levy'], 'behind', 'chase')] },
        { id: 'brace', when: (c) => riding(c) && !!c.near('wall', 62), actions: [cue('wall/brace')] },
        {
          // A truck in it, or enough of them down. The middle is gone, the sides run or come.
          id: 'broken',
          when: (c) => c.alive('wallMiddle') < FULL.wallMiddle - 2 || PIECES.some((p) => c.alive(p) < FULL[p] * 0.6),
          actions: [cue('wall/broken'), { group: 'wallMiddle', pose: 'flee' }, { group: 'wallRight', pose: 'flee' }, { group: 'bows', pose: 'join' }, { group: 'tent', pose: 'join' }],
        },
        { id: 'left', when: (c) => {
          if (wallHurt(c)) mark(c, 'line/hurt');
          return c.used('nobody') || since(c, 'line/hurt') >= 2;
        }, actions: [{ group: 'wallLeft', pose: 'join' }] },
        // Shot at from far away they do not wait to be shot.
        { id: 'answer', when: (c) => since(c, 'line/hurt') >= 6 && !!c.near('wall', 160), actions: [send(['cavalry', 'cavalry', 'cavalry'], 'wallWest', 'chase', true)] },
        { id: 'beam', when: (c) => {
          const hits = game(c).s.vehicles.filter(v => v.occupants.length && inside(areas.toll, ...v.position));
          if (hits.some(v => v === truck(c))) mark(c, 'truck/holed');
          return hits.length > 0;
        }, actions: [tollGate, cue('toll/broken')] },
        { id: 'through', when: (c) => riding(c) && standing(c).some((p) => onDeck(p.position) && along(p.position) < -6), actions: [lines.over] },
      ],
      nudge: (c) => [...(mark(c, 'said/line') ? [lines.idleLine] : []), send(['cavalry', 'cavalry'], 'behind', 'chase', true)],
      done: (c) => standing(c).some((p) => onDeck(p.position) && along(p.position) < -18) || c.inside('west') || c.inside('under'),
    },
    {
      id: 'strip',
      goal: PLACE,
      region: everywhere,
      // The door, and then his door: one place for each thing the goal says. It named the top of the sign, went from the door to the walk-in and back, and said the same all the time.
      // While they talk and he hears them there is nothing to reach. A mark on them led him forty metres round the house as long as the bar was on.
      beacon: (c) => down(c) ?? shafts(c) ?? (visit(c) === HAROLD ? WALKIN : visit(c) === HEAR && hears(c) ? null : 'bar'),
      // Nobody new comes: those who are here have an idea of their own.
      arrive: [{ director: 'no waves' }, { weather: 'rain', hour: clock(17, 18) }, cue('sign/horn'), { group: 'wallWest', pose: 'flee' }],
      population: [
        { id: 'inn', kind: 'patrol', pastime: true, at: 'innLot', count: [4, 5, 6, 7] },
        { id: 'corner', kind: 'guard', at: 'frontage', count: [3, 4, 5, 5], units: ['pavise', 'crossbowman', 'levy'], contingent: 'redBoar' },
        { id: 'fires', kind: 'camp', pastime: true, at: 'fires', count: [6, 7, 9, 10], units: ['levy', 'spearman', 'levy', 'manAtArms'] },
        { id: 'sleepers', kind: 'stragglers', at: 'sleepers', count: [4, 5, 6, 7] },
        { id: 'gap', kind: 'guard', at: 'gap', count: [2, 2, 3, 3], units: ['spearman', 'levy'] },
      ],
      pressure: { limit: 10, rest: [22, 36], mix: strip },
      beats: [
        ...always,
        alive('visit', (c) => { const { objective } = game(c).s; if (objective?.id === 'strip') objective.goal = visit(c); }),
        { id: 'again', once: false, when: (c) => c.elapsed % 17 > 15, actions: [cue('sign/horn')] },
        // The host stays on its road, out of sight.
        { id: 'host', when: (c) => c.elapsed > 12 && (dismiss(c, 150, 'host'), true), actions: [] },
        { id: 'whose', gap: 3, when: (c) => c.elapsed > 6, actions: [lines.horn] },
        { id: 'afoot', gap: 3, when: (c) => !truck(c), actions: [lines.walked] },
        { id: 'list', gap: 2, when: (c) => !!c.near('clerk', 26) && !c.seen, actions: [lines.clerk] },
        // Four are out of the truck at once and shoot on all sides. So a second side: shields and bows from behind the place.
        { id: 'second', when: (c) => c.players.length > 3 && since(c, 'trap/at') > 2, actions: [wall(4, 2, 'washer', true)] },
        // Several of them have the car park to themselves within ten seconds. Alone, those who are here are enough.
        { id: 'more', when: (c) => c.players.length > 1 && !freed(c) && (loose(c) || c.elapsed > 30), actions: [{ director: true }] },
        // The door is shut behind them. Nobody new comes for one man in a fridge.
        { id: 'inside', when: (c) => freed(c) && c.elapsed > 0.5, actions: [{ director: 'no waves' }] },
      ],
      nudge: (c) => (freed(c) ? [] : [lines.idleStrip, cue('sign/horn')]),
      // Ten of them, and Harold. See harold.ts.
      settle: noHarold,
      done: everybody,
    },
    {
      id: 'ines',
      // At the bar, where he counts them. The goal of the act before is the sign, a good way from there.
      resumeAt: areas.bar.center,
      goal: 'Climb bank to Ines',
      region: everywhere,
      // Who is missing, and where she is: he says it, and only then is there somewhere to go.
      beacon: (c) => (opened(c) ? homeward(c) : since(c, 'said/missing') < 0 && c.elapsed < 14 ? c.person('walt')?.position ?? 'bar' : SEDAN),
      // Nobody comes while somebody creeps. What was after them is called to the bridge.
      quiet: true,
      arrive: [{ director: false }, { weather: 'rain', hour: clock(17, 22) }, ...pickers, { reward: 'brick', at: [2462, -29.4, -346] }],
      population: [
        { id: 'lanterns', kind: 'patrol', pastime: true, at: patrolWay[0], count: [2, 2, 3, 4], units: ['lantern', 'levy', 'spearman'], route: patrolWay },
      ],
      beats: [
        ...always,
        alive('recall', calledOff),
        { id: 'counts', when: (c) => c.elapsed > 4.8, actions: [lines.counts] },
        { id: 'missing', when: (c) => c.elapsed > 7.6 && mark(c, 'said/missing'), actions: [lines.missing] },
        { id: 'knocks', gap: 3, when: (c) => !opened(c) && !c.seen && !!c.near(SEDAN, 24), actions: [lines.knocks] },
        // Whoever was seen before she had opened has the men from the bridge after both of them. An alarm alone they have heard forty times since yesterday.
        { id: 'posse', when: (c) => since(c, 'ines/alarm') > 5 && c.counters['ines/seen'] !== undefined && (crew(c, [send(['levy', 'spearman', 'levy', 'levy'], 'southEnd', 'posse', true)], [takers('southEnd', 'posse')], [send(['levy', 'manAtArms', 'levy'], 'southEnd', 'posse')]), true), actions: [] },
      ],
      nudge: (c) => (opened(c) ? [] : [lines.idleInes]),
      settle: inesProps.map(({ id }): Action => ({ setProp: id, active: false })),
      done: (c) => since(c, 'ines/home') > 1.5,
    },
    {
      id: 'batteries',
      goal: 'Cart batteries to cars',
      region: everywhere,
      beacon: (c) => down(c) ?? loot(c) ?? (there(c) ? (needsBattery(c, 'one') ? HOODS.one : HOODS.two) : cartRolls(c) ? CARS_AT : c.prop('cart/pull')!.position),
      // The sign is dark now, and the cars stand there with their hoods up. Whoever came after Ines loses them in that, and nobody is here:
      // quiet until the wheels turn on the gravel.
      quiet: true,
      arrive: [{ director: false }, { weather: 'rain', hour: clock(17, 26) }, cue('sign/dark'), ...[...CREW, 'posse'].map((group): Action => ({ group, pose: 'flee' })), { reward: 'ammo', at: [2390.6, -28.2, -357] }],
      pressure: { limit: 8, rest: [22, 34], mix: onFoot, mobs: false },
      beats: [
        ...always,
        // Not those whom the wheels have called. They ran as well, and whoever took the cart in the first seconds met nobody at all.
        alive('dark', (c) => scatter(c, [THIEVES, GRABBERS, CLAIM])),
// Somebody alone has both hands on the shafts, and then in an engine: whoever comes for him comes close, and he can see him. From two on one of them watches the road.
        { id: 'heardThem', when: (c) => c.players.length > 1 && (since(c, 'cart/moves') > 1 || c.elapsed > 30), actions: [{ director: true }] },
        // To his face, and he stays where he is until she has.
        // Nor the crossbows at the road: from there they shot him in the back at the hood.
        { id: 'noBolts', when: (c) => c.players.length === 1, actions: [{ group: 'corner', pose: 'flee' }, { group: 'clerk', pose: 'flee' }] },
        { id: 'inesSays', when: (c) => inesAtWalt(c) && !!c.near('dining', 40) && mark(c, 'said/inesHome'), actions: [lines.inesHome] },
        { id: 'dead', gap: 3, when: (c) => c.elapsed > 4 && (since(c, 'said/inesHome') > 3 || c.elapsed > 9), actions: [lines.dead] },
        { id: 'cartSeen', gap: 4, when: (c) => c.elapsed > 8 && c.counters['cart/moves'] === undefined, actions: [lines.cartSeen] },
        // They hear the wheels on the gravel, and want it back: two for the cart, see tug.ts, and from another side those who want to talk to whoever took it.
        { id: 'thieves', when: (c) => since(c, 'cart/moves') > 0.5 && claimants(c, 1, 'spearman', 'porter', 'spearman'), actions: [] },
        // Many hands have it at the cars in ten seconds, and one pair in twenty. Whoever arrives begins eighty metres away at least, so they set out as soon as the act begins, and
        // are there before, and look at it. Alone they were sent when it moved, and came half a minute after it stood at the cars.
        { id: 'pair', when: (c) => c.elapsed > 1.5 && (c.act({ ...send(['looter', 'spearman'], CORNER, THIEVES), quick: 20 } as Action), true), actions: [] },
        // They have let go, and two more have seen that somebody stands there alone with it.
        { id: 'more', when: (c) => since(c, 'tug/over') > 2 && !there(c) && claimants(c, 0, 'spearman', 'porter'), actions: [] },
        { id: 'grabbers', when: (c) => (there(c) || (c.counters['cart/left'] ?? 99) < 6) && (c.act(send(['looter', 'levy'], behind(c), GRABBERS)), claimants(c, 1, 'spearman', 'porter')), actions: [] },
        // Both his hands are in the second engine.
        { id: 'last', when: (c) => (fitted(c, 'one') || fitted(c, 'two')) && !ready(c) && claimants(c, 0, 'spearman', 'porter', 'spearman'), actions: [] },
        // From the road with shields, and then from behind the place.
        { id: 'wheels', when: (c) => since(c, 'cart/moves') > 2 && (crew(c, [], [wall(4, 2, 'frontage', true)], [send(['levy', 'spearman', 'levy'], 'frontage', 'rush')]), true), actions: [] },
        { id: 'behind', when: (c) => since(c, 'cart/there') > 3 && (crew(c, [], [send(['levy', 'manAtArms', 'levy', 'crossbowman'], 'washer', 'rush')]), true), actions: [] },
        { id: 'all', gap: 1, when: (c) => ready(c) && !!(c.vehicle('one')?.health || c.vehicle('two')?.health), actions: [lines.batteriesIn] },
      ],
      // The idle timer can fire while Walt is already pulling. The cart's old
      // position by the fence stops being a useful direction once anyone finds it.
      nudge: (c) => (there(c) || c.counters['cart/grip'] !== undefined || c.counters['cart/moves'] !== undefined || c.counters['cart/walt'] !== undefined ? [] : [lines.idleCart]),
      done: ready,
    },
    {
      id: 'fare',
      goal: 'Stand in the light',
      region: everywhere,
      beacon: (c) => down(c) ?? fareBeacon(c),
      // Two engines have been heard. Those who come now come with a list, and want eight dollars a head. See fare.ts.
      quiet: true,
      arrive: [{ director: false }, { weather: 'rain', hour: clock(17, 28) }, ...['toll', 'rush'].map((group): Action => ({ group, pose: 'flee' })), { reward: 'heal', at: [2405.4, -28.9, -383.6] }],
      beats: [
        ...always,
        alive('engines', scatter),
        { id: 'row', gap: 2, when: (c) => since(c, 'fare/come') > (c.counters['said/mine'] === undefined ? 4.5 : 8.2) && c.counters['fare/broken'] === undefined, actions: [lines.fareRow] },
        { id: 'hide', gap: 1, when: (c) => since(c, 'fare/come') > (c.counters['said/mine'] === undefined ? 8.2 : 11.8) && c.counters['fare/broken'] === undefined && c.counters['fare/counted'] === undefined && bothCars(c), actions: [lines.fareHide] },
      ],
      nudge: (c) => (c.counters['fare/come'] === undefined || c.counters['fare/here'] !== undefined ? [] : [lines.idleFare]),
      done: counted,
    },
    {
      id: 'gate',
      goal: 'Pull the gate down',
      region: everywhere,
      beacon: (c) => down(c) ?? gateBeacon(c),
      quiet: true,
      arrive: [{ director: false }, { weather: 'rain', hour: clock(17, 31) }, ...['toll', 'rush'].map((group): Action => ({ group, pose: 'flee' })), { reward: 'repair', at: [2394, -28.6, -372] }, cue('gate/fires'),
        // What is left of the wall sees no way down to them, and goes to the ramp.
        ...['wallLeft', 'wallMiddle', 'wallRight', 'bows'].map((group): Action => ({ group, pose: 'flee' }))],
      pressure: { limit: 7, rest: [26, 40], mix: under },
      beats: [
        ...always,
        alive('engines', scatter),
        // The road belongs to whoever sits at one of the wheels, until they are close to the gate or take too long.
        { id: 'go', when: (c) => c.elapsed > 50 || c.counters.heard !== undefined || !!c.near('mouth', 30), actions: [{ director: true }] },
        // They know what the chain is for, and that somebody will come for it.
        { id: 'works', when: (c) => c.elapsed > 12 && !!c.near('mouth', 60) && (c.act(builders('innLot', c.players.length > 1)), true), actions: [] },
      ],
      nudge: (c) => (freed(c) ? [] : [lines.idleStrip]),
      done: (c) => since(c, 'gate/down') > 3 && ready(c),
    },
    {
      id: 'stall',
      // Beside the opening, where whoever has pulled the gate down waits for the cars.
      resumeAt: BESIDE,
      goal: 'Push Walt’s car',
      region: everywhere,
      beacon: (c) => down(c) ?? stallBeacon(c),
      // Two cars in a hole one car wide, and those who heard the gate fall. Nobody else: whoever pushes cannot shoot. See stall.ts.
      quiet: true,
      // The box the men at the gate shot from. Whoever has opened it has fired a good deal, and here the game is saved.
      arrive: [{ director: false }, { weather: 'rain', hour: clock(17, 35) }, { reward: 'ammo', at: [2563.4, -31.2, -404.6] }],
      beats: [
        ...always,
        // Alone and with both hands on a bumper: they do not come back before it has rolled a while.
        alive('fallen', (c) => gateLost(c, c.players.length === 1 && since(c, 'stall/at') >= 0 && since(c, 'stall/at') < 16)),
        { id: 'why', gap: 2, when: (c) => since(c, 'stall/at') > 2.8 && rolls(c) < 0, actions: [lines.stallPush] },
        { id: 'sign', gap: 2, when: (c) => since(c, 'stall/at') > 7 && rolls(c) < 0, actions: [lines.stallWhy] },
        // Whoever pushes has his back to the road he came from. Alone, those whom the gate has woken are enough.
        { id: 'behindHim', when: (c) => since(c, 'stall/at') > 6 && (crew(c, [], [takers('innLot')], [wall(4, 2, 'innLot', true)], [send(['levy', 'spearman', 'levy'], 'frontage', 'rush')]), true), actions: [] },
      ],
      nudge: (c) => (c.counters['stall/at'] === undefined ? [] : [lines.idleStall]),
      done: (c) => rolls(c) > 1.5,
    },
    {
      id: 'out',
      goal: 'Block the ramp top',
      // What lies beyond the frontage road, and the ramp over it. The rest belongs to the acts before.
      region: ['east', 'ramp', 'span'],
      // Round the foot and then up its middle. From beside it, the shortest way to the bridge would lead underneath.
      beacon: (c) => sits(c) || isUp(c) ? null : wayOut(c) ?? doorOpen(c) ?? stretch(c) ?? (c.counters['ramp/foot'] !== undefined && c.near('foot', 45) ? rampAt(76) : 'foot'),
      // Nobody new on the road between the gate and the ramp. Those who stand there are enough, and with four it was a fight without an end.
      arrive: [{ director: false }, { weather: 'rain', hour: clock(17, 38) }, { reward: 'ammo', at: [2590, -31.9, -404.4] }, { reward: 'heal', at: [2592.4, -31.9, -404] }, { reward: 'ammo', at: 'corner' }, { reward: 'ammo', at: [2733.6, -32.1, -421] }, { reward: 'ammo', at: [2639.6, -32, -418.4] }, { reward: 'ammo', at: landing }, { reward: 'heal', at: [landing[0], landing[1], landing[2] - 0.8] }, { piece: 'leaf', do: 'start' }, cue('leaf/down')],
      population: [
        { id: 'cornermen', kind: 'guard', pastime: true, at: 'corner', count: [3, 5, 6, 7], units: ['levy', 'levy', 'manAtArms'] },
        { id: 'stores', kind: 'camp', pastime: true, at: 'pumps', count: [4, 7, 8, 10], units: ['levy', 'levy', 'looter', 'priest'] },
        { id: 'shop', kind: 'looters', pastime: true, at: 'store', count: [2, 3, 4, 5], units: ['looter', 'looter', 'crossbowman'], contingent: 'redBoar' },
        // A fixed place, so that they are there from the start. `drive` is seen from the bridge and from the gate, and nobody appears in plain view: they were missing in every third game.
        { id: 'drive', kind: 'patrol', pastime: true, at: [2744, -32.2, -430], count: [2, 4, 5, 6] },
        { id: 'stables', kind: 'horses', at: 'stores', count: [2, 2, 3, 4], contingent: 'orsola' },
      ],
      pressure: { limit: 9, rest: [20, 32], mix: push },
      big,
      beats: [
        ...always,
        // Whoever came here first is followed: they have opened it from inside.
        { id: 'late', when: (c) => c.elapsed > 0.2 && (!open(c) || !freed(c)), actions: [lines.late] },
        catchUp,
        alive('gateLost', (c) => gateLost(c)),
        // The first of them are over already.
        { id: 'down', when: (c) => !c.big, actions: [-2.4, -0.8, 0.8, 2.4].map((side, i): Action => ({ spawn: { unit: i % 2 ? 'manAtArms' : 'levy', at: rampAt(44 + i, side), group: 'down', yaw: EAST, pose: 'guard' } })) },
        // Somebody alone meets half of them, and one rider instead of three.
        // Whoever got to the first box emptied it, and the other walked on with nothing.
        { id: 'boxToo', when: (c) => c.players.length > 1, actions: [{ reward: 'ammo', at: [2590.4, -31.9, -407] }, { reward: 'ammo', at: [2641.4, -32, -418.4] }] },
        { id: 'boxForThree', when: (c) => c.players.length > 2, actions: [{ reward: 'ammo', at: [2591.4, -31.9, -409] }, { reward: 'ammo', at: [2592.4, -31.9, -413] }, { reward: 'ammo', at: [2643, -32, -418.4] }] },
        { id: 'downToo', when: (c) => !c.big && c.players.length > 1, actions: [-2.4, -0.8, 0.8, 2.4].map((side, i): Action => ({ spawn: { unit: i % 2 ? 'levy' : 'manAtArms', at: rampAt(46.5 + i, side), group: 'down', yaw: EAST, pose: 'guard' } })) },
        alive('deck', moment),
        alive('word', (c) => { const { objective } = game(c).s, says = word(c); if (objective?.id === 'out' && says !== undefined) objective.goal = says; }),
        alive('truck', tough),
        alive('shies', shies),
        alive('noRiders', noRiders),
        alive('atDoor', atDoor),
        alive('volley', (c) => (!c.big || c.big === 'groans' || c.big === 'gives' ? exit(c) : ['climb', 'slips', 'hand'].includes(c.big) && across(c))),
        alive('foot', (c) => {
          if (c.near('foot', 9)) mark(c, 'ramp/foot');
          // Stair or ramp: they lie on opposite sides, so whoever has been sent to one of them is not sent to the other for every step to and fro.
          const p = foremost(c);
          if (p && p.vehicle === null && p.position[0] > 2600 && p.position[0] < 2664) c.counters['way/stair'] = 1;
          else if (!p || p.vehicle !== null || p.position[0] > 2700) delete c.counters['way/stair'];
          if (p && !onRamp(p.position) && p.position[1] < -30.6 && p.position[0] > 2690 && p.position[0] < 2722 && Math.abs(p.position[2] - Z) > 4.4 && Math.abs(p.position[2] - Z) < 12) c.counters['way/beside'] = 1;
          else if (!p || onRamp(p.position) || p.position[0] > 2727 || p.position[0] < 2685 || Math.abs(p.position[2] - Z) < 4) delete c.counters['way/beside'];
        }),
        alive('calledUp', calledUp),
        alive('rounds', rounds),
        alive('heldBack', heldBack),
        { id: 'ramp', when: (c) => c.elapsed > 2.5 && freed(c) && mark(c, 'ramp/told'), actions: [lines.ramp] },
        // On the bypass the passenger was never rescued. Someone in the
        // truck can still call the ramp once it clears the roadside trees.
        {
          id: 'ramp/driver',
          when: (c) => !freed(c) && !c.big && c.elapsed > 2.5 && c.tick % 6 === 0 &&
            !!c.sees(rampAt(60), 95) && mark(c, 'said/idleRamp'),
          actions: [lines.idleRamp],
        },
        { id: 'follow', gap: 4, when: (c) => calmly(c) && freed(c) && c.elapsed > 14 && c.counters['ride/two'] === undefined && ['one', 'two'].some((tag) => { const v = c.vehicle(tag); return !!v?.health && Math.abs(v.speed) > 2 && c.near(v.position, 16); }), actions: [lines.follow] },
        { id: 'keys', gap: 4, when: (c) => {
          const spare = c.vehicle('spare');
          return !c.big && freed(c) && !!spare?.health && !spare.occupants.length && !!c.near(spare.position, 48) && !riding(c);
        }, actions: [lines.keys] },
        // Up there with her car after all.
        { id: 'letOut', when: (c) => { const p = foremost(c), tag = p?.vehicle == null ? '' : game(c).s.vehicles[p.vehicle].tag; return !c.big && (tag === 'one' || tag === 'two') && onRamp(p!.position) && p!.position[0] < 2706 && (c.act(tag === 'two' ? lines.letOut : lines.letOutWalt), true); }, actions: [] },
        { id: 'works', when: (c) => c.elapsed > 9 && !c.big && !!c.near('corner', 70), actions: [builders('store')] },
        { id: 'flank', when: (c) => c.elapsed > 26 && !c.big && c.players.length > 1, actions: [wall(5, 2, 'eastMouth', true)] },
        { id: 'chasers', when: (c) => since(c, 'convoy') > 7 && !c.big && !alone(c), actions: [send(['cavalry'], 'eastMouth', 'chase', true)] },
        { id: 'chasersToo', when: (c) => since(c, 'convoy') > 8 && !c.big && c.players.length > 1, actions: [send(['cavalry', 'cavalry'], 'eastMouth', 'chase', true)] },
      ],
      // Once. He knows it then.
      nudge: (c) => (c.big || (!freed(c) && !c.sees(rampAt(60), 95)) || !mark(c, 'said/idleRamp') ? [] : [lines.idleRamp]),
      done: (c) => c.id === 'out' && c.big === 'over',
    },
    {
      id: 'motel',
      goal: 'Reach the lit motel',
      // `between` belongs to this act and not to `out`, because this one begins only when that one is over. With it in `out`, a step past the gate would have ended the act before.
      region: ['court', 'east', 'ramp', 'between'],
      // Only over the ramp. Nobody hears the end of it before he has been on it.
      enter: 'done',
      breath: 35,
      arrive: [{ weather: 'rain', hour: clock(17, 50) }],
      beacon: (c) => (c.id === 'motel' && stretch(c)) || 'court',
      // Quiet as soon as the cars are in. Somebody who hides here before that has them brought to him.
      beats: [
        ...always,
        catchUp,
        alive('home', afterwards),
        // Rest means rest. What is still awake over here has no road any more, and goes.
        { id: 'nobody', when: (c) => c.elapsed > 5, actions: [{ director: false }] },
        // After Walt, and after the friend on the phone, who always rings at about the fourth second.
        { id: 'gone', when: (c) => c.elapsed > 8.2, actions: [lines.gone] },
        alive('back', pullBack),
        // The column stands at the other side of the gap and looks across. Once nobody can see it any more, it is only weight.
        { id: 'column', once: false, when: (c) => c.elapsed % 5 < 0.05 && (dismiss(c, 95, 'column'), false), actions: [] },
        { id: 'exit', when: (c) => c.elapsed > 1.5, actions: [lines.stand] },
        // Everybody is in, and for a moment nobody wants anything. Then the lamp comes across the road.
        { id: 'yard', when: (c) => settled(c) && !!c.near('court', 24) && c.elapsed > 4 && boot(c) && mark(c, 'yard'), actions: [] },
        { id: 'keeps', when: (c) => since(c, 'yard') > 1.5, actions: [lines.keeps] },
        { id: 'keepsIt', when: (c) => since(c, 'yard') > 4.2, actions: [lines.keepsIt] },
        { id: 'scene', when: (c) => settled(c) && !!c.near('court', 24) && (!boot(c) || since(c, 'yard') > 9) && mark(c, 'scene'), actions: [{ director: false }, { weather: 'rain', hour: clock(18, 0) }, cue('film/tray')] },
        // From its first tick to its last: a spear that was on its way already took a quarter of somebody who listened to Rosa.
        alive('calm', (c) => { if (c.counters.scene !== undefined) calm(c); }),
        { id: 'count', when: (c) => since(c, 'scene') > 2.5, actions: [lines.count] },
        { id: 'who', when: (c) => since(c, 'scene') > 7, actions: [lines.outside] },
        { id: 'asks', when: (c) => since(c, 'scene') > 11.5, actions: [lines.tray] },
      ],
      done: (c) => c.id === 'motel' && since(c, 'scene') > 17,
    },
  ],
} satisfies Mission;
