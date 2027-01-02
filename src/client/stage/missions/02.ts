import { inCans } from '../../combat/seat.ts';
import { along as onRoad } from '../../../../content/missions/02-toll-road/road.ts';
import { WALKIN } from '../../../../content/missions/02-toll-road/harold.ts';
import { UNITS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { cars, QUEUE, STOPPED, WED, WINDOW } from '../../../../content/missions/02-toll-road/cars.ts';
import { areas, barrier, blockAt, BURNT, convoyWay, deck, DOORWAY, fires, HOOK, jam, jamYaw, LOTFIRE, NORTH, RING, truckAt, turnOff, UNDERPASS, wreckAt, wrecks } from '../../../../content/missions/02-toll-road/places.ts';
import { placeOf, things, yawOf } from '../../../../content/missions/02-toll-road/camp.ts';
import { trunks } from '../../../../content/missions/02-toll-road/trunks.ts';
import { CANS, CAR, CAR_YAW, DOORS, DRUM, HOSE, KETTLE, KEYS, PAID, PAID_YAW, PHONES, RECEIPTS, ROOF, SHIELD, towelsAt, TROLLEY, turn, WEDDING, WEDDING_YAW, type Id } from '../../../../content/missions/02-toll-road/life.ts';
import { DRUM_FIRE, HORN, SEDAN, stoppedAt, stoppedYaw, stopped } from '../../../../content/missions/02-toll-road/ines.ts';
import { CARS_AT, HOODS } from '../../../../content/missions/02-toll-road/cart.ts';
import { SPOT } from '../../../../content/missions/02-toll-road/fare.ts';
import { FRONT } from '../../../../content/missions/02-toll-road/trap.ts';
import { stacks } from '../../../../content/missions/02-toll-road/load.ts';
import { LIP, onSpan, PIER_AT, rampAt, SPAN, TOP, WRECK, Z } from '../../../../content/missions/02-toll-road/flyover.ts';
import { parkingBounds } from '../../../shared/parked.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';
import { along, embrace, since } from '../meet.ts';
import { board, TELL, type Ride } from './toll-board.ts';
import { pushers } from './toll-push.ts';

// Ten past five in heavy rain: slate blue, and it gets dark while they are at it. Everything warm in the picture is a headlight, a fire or a
// lantern somebody has carried here, and every one of them is a decision. Nobody has mains, except the motel.
const FIRE = 0xff8a36, HEAD = 0xffe9c8, TAIL = 0xff2a18, CANDLE = 0xffa24a, AMBER = 0xff9a20, HOOKMAN = UNITS.indexOf('hookman');
const ROLES = ['neighbour', 'student', 'owner', 'roommate', 'neighbour', 'mechanic', 'student', 'roommate'];
const LOST = ['wreck/one', 'wreck/two'];
/** Where they run from a wreck: back along the road they came and off it, as long as the gate stands, and on to the motel once it is down. */
function waysOut(f: Frame, at: Vec3, lost: number): Ride['ways'] {
  const down = f.has('gate/falls') ? f.age('gate/falls') : f.is('out', 'motel', 'complete') ? Infinity : -1, flat = (p: Vec3) => Math.hypot(p[0] - at[0], p[2] - at[2]);
  // Its cars stand in the road: on from the first point that lies clearly before them.
  const on = { since: Math.min(lost, down - 2), way: convoyWay.filter((p) => p[0] > at[0] + 5) }, back = convoyWay.filter((p) => p[0] < at[0] - 5 && flat(p) < 60).slice(-1);
  return down >= lost ? [on] : [{ since: lost, way: back }, ...(down > 2 ? [on] : [])];
}
const near = (f: Frame, at: Vec3, far: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < far);
const flicker = (f: Frame, k: number) => 1 + 0.16 * Math.sin(f.t * 9.1 + k * 2.4) + 0.09 * Math.sin(f.t * 23 + k);
function fire(f: Frame, key: string, at: Vec3, cd = 1500, radius = 12) {
  // The flames are the simulation's. This is the drum around them and the light they throw.
  inCans([at], 0.865);
  f.put(key + 'can', 'tollBrazier', at, { yaw: at[0], ground: true });
  f.light(key, f.at(at, 0, 1.3), cd * flicker(f, at[0]), radius, FIRE);
}
/** An iron lantern standing or hanging somewhere. Small on purpose: it lights a hand and a face, not a road. */
function lantern(f: Frame, key: string, at: Vec3, cd = 210, radius = 5.5, pulled?: string) {
  f.put(key, 'tollLantern', at, { pulled });
  f.light(key + 'candle', f.at(at, 0, 0.18), cd * flicker(f, at[2]), radius, CANDLE);
}
/** Where the lamps of a car of this list sit, before and behind. */
const lamps = (k: number) => { const [, , front, back] = parkingBounds[cars[k].model]; return [front + 0.1, back - 0.1] as const; };
/** Four lenses that blink together, as long as the battery lasts. `slow`: this one is nearly empty. */
function hazards(f: Frame, key: string, at: (x: number, y: number, z: number) => Vec3, yaw: number, k: number, slow = false, ends: readonly [front: number, back: number] = [-2.23, 2.25]) {
  const beat = Math.sin(f.t * (slow ? 4.1 : 6.3) + k * 1.7);
  if (beat < 0 || (slow && Math.sin(f.t * 0.9 + k) < -0.3)) return;
  for (const [n, [x, z]] of ([[-0.72, ends[0]], [0.72, ends[0]], [-0.72, ends[1]], [0.72, ends[1]]] as const).entries()) f.put(key + 'lens' + n, 'tollBlinker', at(x, 0.72, z), { yaw });
  for (const z of [ends[0] - 0.25, ends[1] + 0.25]) f.light(key + z, at(0, 0.75, z), slow ? 260 : 520, 7.5, AMBER);
}
/** Turns a vehicle's place into a function of metres: right, up, forward is minus. It may stand on its nose. */
/** How far somebody on the seat of a car goes down until nobody sees him from outside. */
const LOW = 0.35;
const frame = (v: { position: Vec3; rotation: readonly number[] }) => ({
  at: (x: number, y: number, z: number): Vec3 => {
    const [a, b, c, w] = v.rotation, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
    return [v.position[0] + x + w * tx + b * tz - c * ty, v.position[1] + y + w * ty + c * tx - a * tz, v.position[2] + z + w * tz + a * ty - b * tx];
  },
});
/** The three leaves of the gate: middle, and which model. Their panels stand in places.ts. */
const LEAF = [[-414.6, 'tollLeaf'], [-409.8, 'tollLeaf'], [-406.1, 'tollWicket']] as const;

/** How far the big leaves have come over since the small door went: one sees at every jerk how much of it is left. */
const leaning = (f: Frame) => [1, 2, 3].reduce((lean, k) => lean + 0.1 * clamp(f.age('gate/leans/' + k) / 0.5), 0.11 * clamp(f.age('gate/jams') / 0.4));

/** The two carts of the car park, see trap.ts of the mission. They stand across the way of whatever they have shut in, and one of them lies on its side in the end. */
function box(f: Frame) {
  const ends = ['front', 'back'].map((id) => f.s.props?.find((p) => p.id === 'trap/' + id)?.position);
  if (!ends[0] || !ends[1]) return;
  const middle = mix(ends[0], ends[1], 0.5), car = f.has('trap/roll') ? [...f.s.vehicles].filter((v) => v.kind !== 'horse').sort((a, b) => Math.hypot(a.position[0] - middle[0], a.position[2] - middle[2]) - Math.hypot(b.position[0] - middle[0], b.position[2] - middle[2]))[0] : undefined;
  const open = f.has('trap/open'), across = car && !open ? face(car.position, frame(car).at(0, 0, -1)) + Math.PI / 2 : 0.2;
  for (const [k, at] of (ends as Vec3[]).entries()) {
    const over = f.has(k ? 'trap/back' : 'trap/over') ? clamp(f.age(k ? 'trap/back' : 'trap/over') / 0.7) : 0, lifted = !k && f.has('trap/lifted') ? clamp(f.age('trap/lifted') / 1.2) : 0;
    f.put('trapCart' + k, 'tollCart', [at[0], at[1] + 0.45 * over, at[2]], { yaw: across + 0.5 * over, roll: 1.5 * over * over, pitch: 0.42 * lifted, ground: !over });
    // The one in front is meant to be seen from the road.
    if (!k && !over) lantern(f, 'trapLamp', f.at(at, 0, 1.62, 0, across), 700, 9);
  }
  if (!car || !f.has('trap/hook') || f.has('trap/slack') || open) return;
  // From the tailgate to whoever holds the other end.
  const v = f.s.soldiers, tail = frame(car).at(0.5, 0.75, 2.5);
  let who = -1, least = 9;
  for (let i = 0; i < v.count; i++) if (v.unit[i] === HOOKMAN) { const d = Math.hypot(v.x[i] - tail[0], v.z[i] - tail[2]); if (d < least) { least = d; who = i; } }
  if (who < 0) return;
  const hand: Vec3 = [v.x[who], v.y[who] + 1.05, v.z[who]], end = mix(hand, tail, clamp(f.age('trap/hook') / 0.35)), yaw = face(hand, end);
  // The same links as at the gate. One hangs a metre down from its place, so it is turned up until it points along the line.
  const flat = Math.hypot(end[0] - hand[0], end[2] - hand[2]), n = Math.max(1, Math.ceil(Math.hypot(flat, end[1] - hand[1])));
  for (let i = 0; i < n; i++) f.put('trapRope' + i, 'towLength', mix(hand, end, i / n).map((x, k) => x + (k === 1 && i ? 0.012 * Math.sin(f.t * 47 + i) : 0)) as Vec3, { yaw, pitch: Math.atan2(flat, hand[1] - end[1]) });
  f.put('trapHook', 'towHook', end, { yaw });
}

/** Seconds until somebody who kneels down at a door is down there. */
const LOWERS = 0.8;
/** Ten small things that go on without anybody, see life.ts of the mission. Its clock is the tick, and so is this one. Soldiers draw themselves. */
function living(f: Frame) {
  const seen = (at: Vec3, far = 95) => near(f, at, far), t = (id: Id) => turn(id, f.t), has = (id: Id, what: string) => f.has(`life/${id}/${what}`), used = (id: Id) => has(id, 'used'), spoiled = (id: Id) => has(id, 'spoiled');
  const phase = f.t % 1;

  // Somebody's stocking has been in the soup. He holds it up, looks round and hangs it back.
  if (f.is('line') && seen(deck(-4, 15.4)) && !f.has('down/pot')) {
    const u = t('stocking'), pot = deck(-4, 15.4, -25.61), tip = used('stocking') ? clamp(f.age('life/stocking/used') / 0.5) : 0;
    if (!tip && !spoiled('stocking')) {
      if (u > 12.5 && u < 25) { const line = deck(-5.4, 14.7, -24.1), hand = f.at(deck(-3.35, 16, -25.61), 0, 1.75); f.put('stocking', 'tollStocking', u < 18.5 ? hand : mix(hand, line, clamp((u - 18.5) / 2.5)), { yaw: 0.6 + 0.2 * Math.sin(f.t * 3) }); }
      else f.put('stocking', 'tollStocking', deck(-5.4, 14.7, -24.1), { yaw: NORTH + 0.08 * Math.sin(f.t * 1.7) });
    }
    if (tip && f.age('life/stocking/used') < 14) for (let i = 0; i < 4; i++) f.put('spilt' + i, 'steam', f.at(pot, 0.7 * Math.cos(i * 1.6), 0.4 + 0.25 * i, 0.7 * Math.sin(i * 1.6)), { size: 2 + 0.4 * i });
  }
  // Four people were playing cards here. The kettle does not know that they have run.
  if (f.is('line') && seen(KETTLE)) {
    if (spoiled('kettle')) f.put('kettleAll', 'tollScrap', KETTLE, { yaw: 1, ground: true });
    else {
      const u = t('kettle'), sings = !used('kettle') && u > 30 && u < 42, at = f.at(KETTLE, 0, 0, 0);
      f.put('kettleAll', 'tollKettle', at, { ground: true });
      f.put('kettlePot', 'tollKettlePot', f.at(at, used('kettle') ? 0.2 : -0.35 + (sings ? 0.006 * Math.sin(f.t * 60) : 0), used('kettle') ? 0.02 : 0.18, used('kettle') ? 0.5 : 0));
      f.light('stove', f.at(at, -0.35, 0.45), used('kettle') ? 60 : 130 * flicker(f, 4), 3, 0x9ab4ff);
      if (!used('kettle')) f.put('kettleSteam', 'steam', f.at(at, -0.15 + 0.1 * phase, 0.55 + 0.2 * phase), { size: sings ? 1.5 : 0.35 + u * 0.012 });
    }
  }
  // He has paid. The wipers are the only thing here that hurries.
  if (seen(PAID) && f.is('strip', 'ines', 'batteries', 'fare', 'gate')) {
    const car = f.s.vehicles.find((v) => v.health > 0 && Math.hypot(v.position[0] - PAID[0], v.position[2] - PAID[2]) < 0.6);
    f.put('receipts', 'tollReceipts', RECEIPTS, { yaw: 0.5, ground: true });
    if (!used('receipt') && !spoiled('receipt')) lantern(f, 'receiptLamp', f.at(RECEIPTS, -0.2, 0.7, 0.1), 330, 5);
    if (car && !car.occupants.length) {
      const { at } = frame(car), swing = 0.55 + 0.62 * Math.sin(f.t * 4.2);
      for (const x of [-0.52, 0.12]) f.put('wiper' + x, 'tollWiper', at(x, 0.93, -1.02), { yaw: PAID_YAW, pitch: -0.95, roll: swing });
      f.light('paidBeam', at(0, 0.8, -4.5), 1500, 13, HEAD);
      // Losing the receipt frightens him. He still occupies the same seat when we look back.
      f.actor('driver', 'office', at(-0.36, 0.02, 0.2), spoiled('receipt') ? 'cower' : 'sit', PAID_YAW);
    }
  }
  // A shield that has to be clean by tomorrow, and a machine that is stronger than the man.
  if (seen(HOSE) && f.is('strip', 'ines', 'batteries', 'fare', 'gate')) {
    const u = t('wash'), on = !spoiled('wash') && !used('wash') && u < 19, slips = clamp((u - 16) / 1.5), away = spoiled('wash') || used('wash');
    f.put('washer', 'tollWasher', [2349, -28.34, -373.2], { yaw: 0.4, ground: true });
    f.put('washed', 'tollShield', away ? f.at(SHIELD, 0.3, 0.05) : f.at(SHIELD, 0.5 * slips, 0.25 * (1 - slips)), { yaw: -2.6, pitch: away || slips >= 1 ? 1.5 : 0.12 + slips * 1.3 });
    if (on) for (let i = 0; i < 5; i++) { const k = (i + (f.t * 5) % 1) / 5; f.put('jet' + i, 'steam', mix(f.at(HOSE, 0.25, 1.05), f.at(SHIELD, 0, 0.7), k), { size: 0.16 + 0.34 * k }); }
    if (on) f.put('jetSpray', 'spume', f.at(SHIELD, -0.1, 0.5), { size: 0.7 });
    f.light('washLight', f.at(HOSE, 0.6, 2.6, 0.8), 620, 8, 0xdfe9ff);
  }
  // Everybody's telephones, in one crate. One of them rings.
  if (seen(PHONES) && f.is('strip', 'ines', 'batteries', 'fare', 'gate') && !spoiled('phones')) {
    const u = t('phones'), rings = !used('phones') && u < 14, on = rings && (u % 2) < 1.35, k = Math.floor(f.t / 40);
    f.put('phones', 'tollPhones', PHONES, { yaw: 0.2, ground: true });
    if (on) { const at = f.at(PHONES, 0.14 * Math.sin(k * 5), 0.41, 0.1 * Math.cos(k * 3)); f.put('ringing', 'tollPhoneLit', at, { yaw: k * 1.7 + 0.05 * Math.sin(f.t * 90) }); f.light('ringLight', f.at(at, 0, 0.35), 260, 5.5, 0xb9d4ff); }
    if (used('phones') && f.age('life/phones/used') < 4) f.light('ringLight', f.at(PHONES, 0, 0.7), 320, 6, 0xb9d4ff);
  }
  if (seen(DRUM) && f.is('strip', 'ines', 'batteries', 'fare', 'gate')) { f.put('drum', 'tollDrum', DRUM, { yaw: 0.4, ground: true }); lantern(f, 'drillLamp', f.at(DRUM, 0.7, 0, -0.4), 420, 8); }
  // Under the bridge, where it is dry: a car that was on its way from a church.
  if (seen(WEDDING) && f.is('strip', 'ines', 'batteries', 'fare', 'gate', 'stall', 'out')) {
    const rattles = f.recent('life/wedding/rattle', 2.5) || (t('wedding') > 33 && t('wedding') < 34.5), shake = rattles ? 0.05 * Math.sin(f.t * 40) : 0;
    const { at, yaw, health } = f.car(WED), cans = f.at([0, 0, 0], CANS[0] - WEDDING[0], 0, CANS[2] - WEDDING[2], yaw - WEDDING_YAW);
    f.put('weddingCar', health > 0 ? 'sedan' : 'tollWreck', at, { yaw });
    if (health > 0) f.put('wedding', 'tollWedding', at, { yaw });
    f.put('cans', 'tollCans', [at[0] + cans[0], CANS[1] + (rattles ? Math.abs(shake) : 0), at[2] + cans[2]], { yaw: yaw + shake, ground: true, ...(spoiled('wedding') && { roll: 0.2 }) });
    if (health > 0) f.light('weddingDome', f.at(at, 0, 1.05, 0.2, yaw), 150, 3.4, 0xffd9a0);
  }
  // Two who have found out what the button does.
  if (seen(CAR) && (f.has('gate/falls') || f.is('out'))) {
    const u = t('window'), held = used('window') || (u > 9 && u < 20), high = held ? 0.24 : 0.2 + 0.2 * Math.sin(u * 1.4), { at: car, yaw, health } = f.car(WINDOW), at = (x: number, y: number, z: number) => f.at(car, x, y, z, yaw), age = f.age('life/window/used');
    f.put('windowCar', health > 0 ? 'sedan' : 'tollWreck', car, { yaw });
    if (health > 0) f.put('pane', 'tollPane', at(-0.8, 0.86 + high - 0.2, 0.05), { yaw });
    f.put('fob', 'tollFob', KEYS, { ground: true });
    if (used('window') && age < 9 ? age % 0.7 < 0.35 : false) hazards(f, 'windowHazard', at, yaw, 1.5707 - f.t * 6.3);
    if (health > 0) f.light('windowDome', at(0, 1.05, 0.2), 210, 4, 0xffd9a0);
  }
  if (!f.is('out', 'motel', 'complete')) return;
  // Two nights on a roof with a flashlight: three short ones for "come", and without a pause for "not now".
  if (seen(ROOF, 170)) {
    const u = t('roof'), ducks = f.recent('life/roof/ducks', 15), warns = f.recent('life/roof/warns', 8), calls = u > 14 && u < 17 && u % 1 < 0.5, points = used('roof');
    const on = !ducks && (points || (warns ? f.t % 0.36 < 0.18 : calls)), look = points ? face(ROOF, areas.pumps.center) : face(ROOF, areas.corner.center);
    f.put('watch', 'tollWatch', f.at(ROOF, -0.9, 0, 0.8), { yaw: look, far: 150 });
    f.actor('watcher', 'resident', ducks ? f.at(ROOF, -0.5, 0, 0.5) : f.at(ROOF, 0.2, 0, -0.5), ducks ? 'lie' : on || calls || warns ? 'point' : u > 24 ? 'sit' : 'shawl', look);
    if (on) { const hand = f.at(ROOF, 0.2, 1.35, -1.05, look); f.put('watchFlash', 'tollPhoneLit', hand, { pitch: 1.57, yaw: look, size: 1.3, far: 200 }); f.light('watchBeam', f.at(ROOF, 0, 1.2, -3, look), points ? 1600 : 1100, 15, HEAD, 200); }
  }
  // Eleven rooms, and every evening each of them gets clean towels. So it is evening.
  if (seen(TROLLEY)) {
    f.put('trolley', 'tollTrolley', TROLLEY, { yaw: 0.7, ground: true });
    // Whoever frightens her off stops her clock: what lies at the doors by then stays there, and no more comes.
    const gone = spoiled('towels'), w = towelsAt(gone ? f.t - f.age('life/towels/spoiled') : f.t), { at, does, door } = w, down = does === 'puts' ? clamp((w.into - LOWERS) / 0.7) : 0;
    const yaw = does === 'walks' ? face(w.from, w.to) : -2.5, pile = w.done ? 0 : DOORS.length - door, lie = (i: number) => f.at(DOORS[i], 0.2, 0.02, 0.55);
    for (let i = 0; i < 6 - DOORS.length - (used('towels') ? 1 : 0); i++) f.put('towel' + i, 'tollTowel', f.at(TROLLEY, 0.05, 0.88 + i * 0.058, 0, 0.7), { yaw: 0.7 + 0.06 * Math.sin(i * 5) });
    for (let i = 0; i < (w.done ? DOORS.length : door + (down >= 1 ? 1 : 0)); i++) f.put('given' + i, 'tollTowel', lie(i), { yaw: 0.6 + i, ground: true });
    if (gone) return;
    f.actor('keeperOfRooms', 'janitor', at, does === 'walks' ? (pile ? 'carry' : 'walk') : does === 'knocks' ? 'bang' : does === 'puts' ? 'tend' : 'listen', yaw, { ground: true });
    // She has the pile before her. At the door it comes down with her, one stays there, and she gets up with the others.
    const held = f.at(at, 0.1 * (1 - +(does === 'walks')), 1.05, -0.34, yaw), low = does === 'puts' ? clamp(w.into / LOWERS) * (1 - clamp((w.into - 2.6) / 0.8)) : 0;
    for (let i = 0; i < pile - (down >= 1 ? 1 : 0); i++) f.put('inHand' + i, 'tollTowel', i === pile - 1 && down > 0 ? mix(f.at(held, 0, -0.5 + i * 0.058, 0), lie(door), down) : f.at(held, 0, -0.5 * low + i * 0.058, 0), { yaw });
  }
}

/** People who are still out here, tools/characters/people. Drawing only: nobody of them is in anybody's way. */
function stranded(f: Frame) {
  // The first car of the queue. It turns over and does not catch, somebody pushes, and somebody waits beside it with a child at the hand.
  if (f.is('line') && near(f, wreckAt[0], 90)) {
    const { at: car, yaw } = f.car(QUEUE), on = (x: number, z: number, y = 0) => f.at(car, x, y, z, yaw), side = deck(-5.6, 213.4, wreckAt[0][1]);
    f.actor('stranded/turns', 'neighbour', on(-0.36, 0.2, 0.02), 'start', yaw);
    // When the riders come up behind the pickup, the man at the boot
    // waves to the cab, then points across the gap as the driver calls it.
    const boot = on(0.25, 2.78), truck = f.s.vehicles[0];
    const distance = truck ? Math.hypot(truck.position[0] - truckAt[0], truck.position[2] - truckAt[2]) : Infinity;
    const signal = clamp(f.t - 23) * clamp((33 - f.t) / 1.5) * clamp((44 - distance) / 30);
    const point = clamp((f.t - 26) / 1.25);
    const pose = signal === 0 ? 'push' : signal < 1 ? 'wait' : point === 0 ? 'wave' : point === 1 ? 'point' : 'wait';
    const cab = face(boot, truckAt), look = cab + (face(boot, deck(2.8, 206)) - cab) * point;
    f.actor('stranded/pushes', 'roommate', boot, pose, yaw + (look - yaw) * signal, { ground: true });
    f.actor('stranded/waits', 'student', side, 'lead', face(side, on(-0.4, 2.2)), { ground: true });
    f.light('strandedDome', on(0, 0.2, 1.1), 150, 3.6, 0xffd9a0);
  }
  // Half way to the car that is not empty: two behind a boot, small, on the side away from the fire. Whoever goes from car to car comes past them.
  if (f.is('strip', 'ines') && near(f, stoppedAt[12], 60)) {
    const { at: car, yaw } = f.car(STOPPED + 12), at = (x: number, z: number) => f.at(car, x, 0, z, yaw);
    f.actor('stranded/hides', 'resident', at(-0.3, -2.75), 'hide', yaw + Math.PI, { ground: true });
    f.actor('stranded/small', 'child', at(0.28, -2.6), 'cower', yaw + Math.PI + 0.3, { ground: true });
  }
}

/** Past Walt and past the end of the counter, from Rosa's table to the door. */
const TO_DOOR: Vec3[] = [[2374.4, -28.1, -363], [2376.6, -28.1, -362.3], [2378.4, -28.1, -361.3], [2386.4, -28.1, -360]];
/** She has counted ten all day. Rosa meets her half way, and they go to the table together. Drawing only: for the simulation Rosa has never got up, tools/characters/people. */
function reunited(f: Frame) {
  const who = (id: string) => f.notes.find((n) => n.key === 'person:' + id), rosa = who('rosa'), ines = who('ines'), teo = who('teo');
  if (!f.has('ines/home') || !f.is('ines', 'batteries', 'fare') || !rosa || !ines || f.age('ines/home') > 30) return;
  if (Math.hypot(rosa.position[0] - TO_DOOR[0][0], rosa.position[2] - TO_DOOR[0][2]) > 0.6) return;
  if (teo && f.age('ines/home') < 14) { teo.pose = 'mouth'; teo.yaw = face(teo.position, ines.position); }
  const seat: Vec3 = [...ines.position], up = along(TO_DOOR, 2.2 * Math.max(0, f.age('ines/home') - 0.4)), apart = Math.hypot(up.at[0] - ines.position[0], up.at[2] - ines.position[2]);
  // The car can stop on the far side of the lot. Wait at the door
  // until Ines reaches it. They cannot meet through the wall.
  const age = f.age('ines/home'), met = since(f, 'reunited', apart < 2.4 && age < 14);
  if (met < 0) {
    const path = age < 14 ? up : along([...TO_DOOR].reverse(), (age - 14) * 1.35);
    rosa.position = path.at; rosa.yaw = path.yaw; rosa.pose = path.end ? 'wait' : age < 14 ? 'run' : 'walk';
    return;
  }
  // Where Rosa has got to at that moment, not where she would be by now.
  rosa.position = along(TO_DOOR, 2.2 * Math.max(0, f.age('ines/home') - met - 0.4)).at;
  const left = embrace(f, 'reunited/hug', rosa, ines, 6);
  if (left <= 0) return;
  const back = (from: Vec3, to: Vec3) => [from, ...TO_DOOR.slice(1, 3).reverse().filter((p) => p[0] < from[0] - 0.3), to];
  for (const [n, to, pace, late] of [[ines, seat, 1.35, 0], [rosa, TO_DOOR[0], 1.35, 0.9]] as const) {
    const go = along(back([...n.position], to), pace * Math.max(0, left - late));
    n.position = go.at;
    n.pose = go.end || left < late ? 'wait' : 'walk';
    n.yaw = go.end ? face(to, n === ines ? TO_DOOR[0] : seat) : go.yaw;
  }
}

/** She is the sixth vehicle of the setup. */
const HERS = 5;
/** The queue that came from the south, the one car in it that is not empty, and later the cart with everybody's batteries. */
function missing(f: Frame) {
  const up = f.is('strip', 'ines', 'batteries'), opened = f.has('ines/open'), alarm = opened && !f.has('ines/home') && f.age('ines/open') < 40;
  if (near(f, stoppedAt[11], 170)) {
    // The cars are parked cars, and draw themselves. Here are only their lights, and what lies beside them.
    if (up) for (const [k, home] of stoppedAt.entries()) {
      const { at, yaw, health } = f.car(STOPPED + k), left = stoppedYaw(k), on = (x: number, y: number, z: number) => f.at(at, x, y, z, yaw), stuck = k === HORN && f.has('horn/stuck') && f.age('horn/stuck') < 14;
      if (stuck) hazards(f, 'stoppedHazard' + k, on, yaw, 2.2 * f.t, false, lamps(STOPPED + k));
      else if (k % 5 === 1 && health > 0) hazards(f, 'stoppedHazard' + k, on, yaw, k, k % 2 === 0, lamps(STOPPED + k));
      // What was in it, on the road beside it. Further along somebody has begun to sort.
      if (k % 4 === 2) f.put('takenOut' + k, stopped[k][0] > -8 ? 'tollSorted' : 'tollLuggage', f.at(home, k % 3 ? 2.6 : -2.6, 0, 1, left), { yaw: left + k, ground: true, far: 90 });
    }
    if (up) {
      fire(f, 'queueFire', DRUM_FIRE, 1500, 12);
      for (const [k, at] of ([[-17.4, -121.6], [1.1, -112.9], [-12.6, -146], [6.3, -156]] as const).entries()) {
        const p = deck(at[0], at[1], -25.98 + (at[1] + 100) * 0.0075);
        f.put('queueCrook' + k, 'tollCrook', p, { yaw: NORTH + k * 1.9, ground: true });
        lantern(f, 'queueLamp' + k, f.at(p, 0, 1.62, -0.34, NORTH + k * 1.9), 420, 7);
      }
    }
  }
  // Her own car: a reading light, and the alarm once she has opened it.
  const hers = f.s.vehicles[HERS];
  if (hers?.health > 0 && near(f, hers.position, 110)) {
    const { at } = frame(hers), nose = at(0, 0, -1), yaw = Math.atan2(hers.position[0] - nose[0], hers.position[2] - nose[2]);
    if (alarm) hazards(f, 'inesAlarm', at, yaw, 1.4 * f.t);
    if (!f.has('ines/afoot') && !f.has('ines/home') && !f.is('fare', 'gate', 'stall', 'out', 'motel', 'complete')) {
      const beside = hers.occupants.length > 0;
      f.actor('person:ines', 'neighbour', at(beside ? 0.36 : -0.36, 0.02, 0.2), 'sit', yaw);
      f.light('inesDome', at(0, 1.05, 0.2), 190, 4, 0xffd9a0);
    }
  }
  // Every boarding cue survives a reload. Only the last one after she
  // stepped out owns her seat, wherever she left the original sedan.
  if (f.has('ines/afoot') && !f.has('ines/home') && !f.s.people?.some(p => p.id === 'ines')) {
    let latest = f.cues.get('ines/afoot')!, ride = -1;
    for (let i = 0; i < f.s.vehicles.length; i++) {
      const at = f.cues.get('ines/in/' + i);
      if (at !== undefined && at > latest) { latest = at; ride = i; }
    }
    const other = f.s.vehicles[ride];
    if (other?.health > 0 && near(f, other.position, 110)) {
      const seat = frame(other), front = seat.at(0, 0, -1);
      f.actor('person:ines', 'neighbour', seat.at(0.36, 0.02, 0.2), 'sit', Math.atan2(other.position[0] - front[0], other.position[2] - front[2]));
    }
  }
  const cart = f.s.props?.find((p) => p.id === 'cart/pull')?.position;
  if (cart && f.is('strip', 'ines', 'batteries', 'fare', 'gate') && near(f, cart, 90)) {
    // It follows whoever has the shafts.
    const hands = [...f.s.players.map((p) => p.position), ...(f.s.people ?? []).map((p) => p.position)].filter((p) => Math.hypot(p[0] - cart[0], p[2] - cart[2]) < 2.2).sort((a, b) => Math.hypot(a[0] - cart[0], a[2] - cart[2]) - Math.hypot(b[0] - cart[0], b[2] - cart[2]))[0];
    f.put('batteries', 'tollBatteries', cart, { pulled: 'cart/pull', yaw: f.has('cart/moves') && !f.has('cart/there') ? face(cart, hands ?? CARS_AT) : f.has('cart/there') ? 2.6 : 0.7, ground: true });
    // One of them has been taken off it: under his arm, on the ground where he dropped it, or at the fence.
    const loose = f.s.props?.find((p) => p.id === 'battery/loose');
    if (loose && f.is('batteries') && f.has('battery/taken') && !f.has('battery/home')) f.put('stolen', 'battery', loose.position, { yaw: 0.8, size: 1.1, ground: loose.active });
    if (f.is('batteries')) lantern(f, 'cartLamp', f.at(cart, 0, 1.02, 0), 420, 6, 'cart/pull');
  }
  // They stand there with their mouths open until somebody has put back what was in them.
  if (f.is('batteries')) for (const [k, id] of (['one', 'two'] as const).entries()) if (!f.has('battery/' + id)) {
    const v = f.s.vehicles[k + 1];
    if (!(v?.health > 0)) continue;
    const { at } = frame(v), nose = at(0, 0, -1), yaw = Math.atan2(v.position[0] - nose[0], v.position[2] - nose[2]);
    f.put('openHood' + id, 'openHood', at(0, k ? 0.86 : 1.02, k ? -0.95 : -1.1), { yaw });
    if (f.has('cart/there')) f.light('hoodLight' + id, f.at(HOODS[id], 0, 1.1), 420, 5, 0xffe9c8);
  }
}

export const tollRoad: Score = (f) => {
  living(f);
  missing(f);
  stranded(f);
  reunited(f);
  // Their winch is of no use once the gate lies in the road, and that is in every snapshot: whoever joins later sees it down as well.
  const late = f.is('motel', 'complete'), down = f.has('gate/falls') || !f.active('windlass'), since = f.has('gate/falls') ? f.age('gate/falls') : 99;
  const outside = f.has('people/out') || f.is('fare', 'gate', 'stall', 'out') || late, broken = f.has('deck/trestle') || late;

  const dead = f.has('stall/dies') && !f.has('stall/starts') && !late;
  // ---- Cars. Lights first: they are half of the picture.
  for (const [k, v] of f.s.vehicles.entries()) {
    // On the hanging span the engine is dead and the lamps are not. They shine on what is under it.
    const hangs = f.has('deck/trestle') && !f.has('deck/boom') && onSpan(v.position);
    if (v.health <= 0 && !hangs) continue;
    const { at } = frame(v), used = hangs || v.occupants.length > 0 || k === 0 || (k <= 2 && !(k === 1 && dead) && (f.has('convoy/go') || f.is('fare', 'stall', 'out', 'motel')));
    if (hangs && Math.sin(f.t * 31) + Math.sin(f.t * 7.3) > 1.55) continue;
    // It has died in the opening: the last of the battery that ran the sign goes into four small lamps, and its hood steams.
    if (k === 1 && dead) { const nose = at(0, 0, -1); hazards(f, 'stallLamps', at, Math.atan2(v.position[0] - nose[0], v.position[2] - nose[2]), k, true); f.put('stallSteam', 'steam', at(0, 1, -1.5), { size: 1.1 }); continue; }
    if (!used) {
      // Left in a hurry: hazards, and one of them is dying.
      if (k > 2 && k !== HERS && Math.hypot(v.position[0] - PAID[0], v.position[2] - PAID[2]) > 1) { const nose = at(0, 0, -1); hazards(f, 'hazard' + k, at, Math.atan2(v.position[0] - nose[0], v.position[2] - nose[2]), k, k % 2 === 1); }
      continue;
    }
    f.light('beam' + k, at(0, 0.95, -7.5), 3600, 24, HEAD);
    f.light('beamNear' + k, at(0, 0.9, -3.2), 700, 7, HEAD);
    f.light('tail' + k, at(0, 0.85, 3), v.driveSpeed !== undefined && Math.abs(v.driveSpeed) < 1 ? 340 : 120, 6, TAIL);
  }

  let busy: Set<number> | undefined;
  if (f.is('stall', 'out') && f.has('stall/all') && f.age('stall/starts') <= 2.5 && f.s.vehicles[1]) {
    busy = pushers(f, frame(f.s.vehicles[1]).at, ROLES);
  }
  // The clerk counts in the light of two cars and one lantern, and it is in his way.
  const purse = f.s.props?.find((p) => (p.id === 'fare/pay' || p.id === 'fare/paper') && p.active)?.position;
  if (purse) f.light('fareLight', purse, 380, 5, CANDLE);
  // "Stand in the light": so there is one, where he is to stand, and from the first moment. It was as dark there as everywhere else.
  if (f.is('fare')) for (const x of [-1.1, 1.1]) f.light('farePool' + x, f.at(SPOT, x, 2.6, 0.9), 17000, 10, HEAD, 60);

  // ---- What it carries: in three heaps by the scale, or one of them on a truck and the others left behind.
  for (const [id, model, up, back] of [['doors', 'tollDoors', 0.42, -2.72], ['chest', 'tollChest', 0.78, 1.5], ['gas', 'tollGas', 0, 0]] as const) {
    const lies = f.s.props?.find((p) => p.id === 'load/' + id)?.position;
    if (!f.has('load/' + id)) {
      if (near(f, stacks[id], 90)) f.put('heap' + id, model, stacks[id], { yaw: 0.5, ground: true });
      // The one of the bottles stands in front of them: on their other side is the chest, and it stood in that.
      if (f.active('load/' + id)) lantern(f, 'heapLight' + id, id === 'gas' ? [stacks.gas[0] + 0.1, -28.76, stacks.gas[2] + 0.6] : [stacks[id][0] - 0.75, -28.76, stacks[id][2] + 0.35], 420, 4);
      continue;
    }
    // The bottles in the bed are drawn by whoever draws bottles.
    const v = lies && id !== 'gas' ? f.s.vehicles.find((q) => Math.hypot(q.position[0] - lies[0], q.position[1] - lies[1], q.position[2] - lies[2]) < 3) : undefined;
    if (!v || v.health <= 0) continue;
    const { at } = frame(v), nose = at(0, 0, -1), yaw = Math.atan2(v.position[0] - nose[0], v.position[2] - nose[2]);
    f.put('load' + id, id === 'doors' ? 'tollRam' : model, at(0, up, back), { yaw, pitch: Math.asin(clamp((nose[1] - v.position[1] + 1) / 2) * 2 - 1) });
  }
  // An engine that has had enough: steam from under the hood until somebody has poured something in, and a little after that.
  if (f.has('truck/steam') && f.age('truck/cool') < 4) {
    const hood = f.s.props?.find((p) => p.id === 'hood')?.position, k = f.has('truck/cool') ? 1 - f.age('truck/cool') / 4 : 1;
    if (hood) for (let i = 0; i < 3; i++) f.put('steam' + i, 'steam', [hood[0] + (i - 1) * 0.35, hood[1] + 0.35 + i * 0.3, hood[2] + 0.1 * Math.sin(f.t + i)], { size: (1.3 + i * 0.5) * k + 0.05 });
  }

  // ---- The queue on the interstate. Hazards, two that burn, one on its side, and flares somebody put out in time.
  if (f.is('line')) {
    for (const k of wreckAt.keys()) {
      const { at, yaw, health } = f.car(QUEUE + k), burns = BURNT.includes(k);
      if (burns) f.light('burning' + k, f.at(at, 0, 2, 0), 5200 * flicker(f, k), 24, FIRE);
      else if (k % 3 === 0 && k !== 6 && health > 0) hazards(f, 'queueHazard' + k, (x, y, z) => f.at(at, x, y, z, yaw), yaw, k, k === 3, lamps(QUEUE + k));
    }
    // The first wreck hides the lane from the cab. A second taper on
    // the opposite shoulder brings the driver back towards the middle.
    // Continue past the fire and between the two abandoned cars. The
    // lights used to stop beside the wreck, leaving only the pickup's
    // headlights behind and a burning car on the wrong shoulder.
    const last = Math.max(...f.s.players.filter(p => p.health > 0).map(p => onRoad(p.position)));
    const flares = [[5.2, 165], [4.5, 171], [3.8, 177.5], [-6.8, 237], [-4.2, 221], [2.8, 206],
      [2, 146], [-1.5, 127], [1.2, 108], [1, 83], [0, 56]];
    for (const [k, [side, along]] of flares.entries()) {
      const at = deck(side, along, -25.6 - (along - 40) * 0.0098), spit = 0.75 + 0.25 * Math.sin(f.t * 37 + k * 5) * Math.sin(f.t * 23 + k);
      f.put('flare' + k, 'tollFlare', at, { yaw: NORTH + 1.2 + k, ground: true });
      // Leave the embers in place. A walker still behind the cab needs
      // the whole taper until they too have passed it.
      const burn = clamp((last - along + 12) / 12);
      f.light('flareLight' + k, f.at(at, 0, 0.35), (110 + 1040 * burn) * spit, 11, 0xff3524);
      f.put('flareSmoke' + k, 'steam', f.at(at, 0.1 * Math.sin(f.t + k), 0.7), { size: 0.9 });
    }
  }
  // ---- Off the bridge. The same red lights go on, one after the other, down the bank to the sign. Straight on it burns.
  if (f.is('strip') && !f.has('people/met')) {
    for (const [k, at] of turnOff.entries()) {
      if (!near(f, at, 150)) continue;
      const spit = 0.75 + 0.25 * Math.sin(f.t * 37 + k * 5);
      f.put('turnOff' + k, 'tollFlare', at, { yaw: 1.2 + k, ground: true });
      f.light('turnOffLight' + k, f.at(at, 0, 0.35), 1500 * spit, 12, 0xff3524, 160);
      f.put('turnOffSmoke' + k, 'steam', f.at(at, 0.1 * Math.sin(f.t + k), 0.7), { size: 0.9 });
    }
    for (const [k, [at]] of fires.ahead.entries()) if (k % 2 === 0) f.light('ahead' + k, f.at(at, 0, 2), 5200 * flicker(f, k), 24, FIRE, 160);
  }
  // ---- And under the bridge, when the gate is down: the same lights along the kerb, out to where the sky begins again. It was a black hole between two fires that lead nowhere.
  if (f.is('out')) for (const [k, x] of [2531, 2543, 2556, 2571, 2588].entries()) {
    const at: Vec3 = [x, -31.3 - 0.0175 * Math.max(0, x - 2551), UNDERPASS + 3.4];
    if (!near(f, at, 110)) continue;
    const spit = 0.75 + 0.25 * Math.sin(f.t * 37 + k * 5);
    f.put('outFlare' + k, 'tollFlare', at, { yaw: 1.6 + k, ground: true, far: 120 });
    f.light('outFlareLight' + k, f.at(at, 0, 0.8), 6500 * spit, 15, 0xff3524, 130);
    f.put('outFlareSmoke' + k, 'steam', f.at(at, 0.1 * Math.sin(f.t + k), 1), { size: 1.6 });
  }
  // ---- The trees they cut for the ramp, beside it.
  if (near(f, trunks[1].at, 260)) for (const t of trunks) f.put('trunk' + t.id, t.look, t.at, { yaw: t.yaw, ground: true, far: 210 });
  // ---- Their camp, and what they have put across the lanes. The list is the mission's own, and says also what has been run over.
  if (!late && near(f, areas.tents.center, 260)) for (const t of things) {
    const at = placeOf(t), yaw = yawOf(t), flat = f.has('down/' + t.id);
    if (flat) f.put('camp' + t.id, t.look.startsWith('tollTent') ? 'tollFallen' : 'tollScrap', at, { yaw, ground: true, far: 150 });
    else f.put('camp' + t.id, t.look, at, { yaw, ground: true, far: t.look === 'tollLuggage' || t.look === 'tollSorted' ? 110 : 210 });
    if (flat) continue;
    if (t.look === 'tollTentA' || t.look === 'tollTentC') lantern(f, 'in' + t.id, f.at(at, 0.25, 0.1, 0.2, yaw), 330, 4.6);
    if (t.look === 'tollCrook') lantern(f, 'on' + t.id, f.at(at, 0, 1.62, -0.34, yaw), 300, 7);
    if (t.look === 'tollDesk') lantern(f, 'on' + t.id, f.at(at, 0.98, 0.82, 0.1, yaw), 300, 5);
  }

  // ---- The line on the bridge
  if (f.is('line', 'strip')) {
    for (const [k, [x, z]] of ([[-8.8, 31.4], [8.8, 31.4], [-27, 31.4], [-14.4, 31.4]] as const).entries()) fire(f, 'wallFire' + k, deck(x, z), 2300, 15);
    // Four fires along the wall, and the one that marks the way through hangs four metres up. The chain of flares used to end
    // twenty metres before it: two more, in the gap itself and under the beam. They go down behind the last of them like the others.
    const last = Math.max(...f.s.players.filter((p) => p.health > 0).map((p) => onRoad(p.position)));
    for (const [k, along] of [30, 6].entries()) {
      const at = deck(0, along, -25.6);
      f.put('gapFlare' + k, 'tollFlare', at, { yaw: NORTH + 0.7 + k, ground: true });
      f.light('gapFlareLight' + k, f.at(at, 0, 0.35), (110 + 1500 * clamp((last - along + 4) / 6)) * (0.75 + 0.25 * Math.sin(f.t * 37 + k) * Math.sin(f.t * 23 + k)), 11, 0xff3524);
    }
    f.light('beamFire', deck(0, 2, -21.6), 1900 * flicker(f, 3), 16, FIRE);
    for (const side of [-1, 1]) f.put('tollFlag' + side, 'flag', deck(side * 3.6, 0, -22.2), { yaw: NORTH, size: 1.5 });
    f.light('tentFire', deck(-4, 15.4, -24.9), 900 * flicker(f, 2), 9, FIRE);
    f.put('potSteam', 'steam', deck(-4, 15.4, -24.5), { size: 1.1 });
  }
  // Rows of cars nobody will ever move again. Only those somebody could see.
  if (near(f, jam[16], 190)) for (const [k, p] of jam.entries()) if (near(f, p, 150)) {
    f.put('jam' + k, k % 3 ? 'tollWreck' : 'sedan', p, { yaw: jamYaw + Math.PI / 2 + ((k * 37) % 7) * 0.03, ground: true });
    f.put('block' + k, 'tollBlock', blockAt[k], { yaw: jamYaw + Math.PI / 2, far: 190 });
  }

  if (near(f, FRONT, 130) && f.is('line', 'strip', 'ines', 'batteries', 'fare', 'gate')) box(f);

  // ---- The strip: one sign, and people behind glass
  // The horn sounds as the truck clears the toll beam, still 215 m
  // from the sign. Keep its light in range through the turn off the bank.
  if (!f.has('sign/dark') && f.is('line', 'strip', 'ines') && near(f, areas.sign.center, 260))
    f.light('sign', f.at('sign', 0, 0.4, 2.6), 5200, 34, 0xf3efe6, 250);
  if (near(f, areas.bar.center, 190)) {
    f.light('dining', [2377.6, -25.6, -363], 1500, 11, 0xffe2b8);
    f.light('diningDoor', [2388.6, -25.8, -358.6], 1300, 9, 0xffd7a0);
    // The kitchen staff left in the middle of a break. The kettle cools while the cars wait.
    const pot = f.at('kitchen', 0.53, 0, -0.25);
    f.put('tea/pot', 'tollKettlePot', pot, { yaw: 0.4, far: 25 });
    if (f.is('strip', 'ines', 'batteries')) {
      f.put('tea/steam', 'steam', f.at(pot, 0.18, 0.17, -0.08), { size: 0.55, far: 25 });
    }
    fire(f, 'lotFire', LOTFIRE, 1500, 12);
    f.put('scale', 'table', areas.clerk.center, { yaw: 0.6, ground: true });
    f.put('list', 'ledger', f.at('clerk', 0, 0.82, 0), { yaw: 0.6 });
    lantern(f, 'clerkLamp', f.at('clerk', 0.4, 0.82), 420, 6);
    // Two lengths of railing, one on the other, from jamb to jamb: nobody gets over, under or past them (his hands reach 1.94 m). They hang like a gate at the inner edge of one jamb:
    // lifted off the sill they swing into the room, away from whoever pushes, and stay flat against the wall in there.
    const jamb = f.at(DOORWAY.at, 1.1, 0, -0.16, DOORWAY.yaw);
    const gate = f.handled('barAcross', 'rail', {
      use: 'bar', done: !f.active('bar'), hold: [[-0.95, 0.95, 0], [0.95, 0.95, 0]], rail: true, round: [1, 0, 0], part: 0.035, seconds: 1.4,
      pose: (k) => { const yaw = DOORWAY.yaw - Math.PI * k; return { position: f.at(jamb, -1.1, 0.03 * clamp(k / 0.02) * clamp((1 - k) / 0.04), 0.16, yaw), yaw }; },
    });
    f.put('barAbove', 'rail', f.at(gate.position, 0, 1.07), { yaw: gate.yaw });
    // Phones by size, shoes by size. Somebody has a system.
    for (let i = 0; i < 3; i++) f.put('sorted' + i, 'tollSorted', [2396.25 + i * 4.1, -28.8, -372.4 + (i % 2) * 0.5], { yaw: Math.PI + i * 0.09, ground: true });
  }
  // Harold. Shut until somebody has asked him, then ajar, with the cold coming out of it. He keeps the buns to the end.
  if (f.is('line', 'strip', 'ines', 'batteries')) {
    const said = f.age('harold/knocked'), out = f.age('harold/out'), ajar = !f.is('line', 'strip') || out >= 0, [x, y, z] = WALKIN;
    f.put('walkin', 'tollWalkin', ajar ? [x - 0.5, y, z + 0.45] : [x, y, z], { yaw: Math.PI + (ajar ? 1.2 : 0), ground: true });
    if (said > 11 && said < 26) f.put('coldAir', 'steam', [x, y + 0.5, z - 0.5], { size: 0.9 });
    if (ajar && !outside) {
      const t = f.is('strip') || out < 7 ? clamp(out / 6) : 1, at = mix([x + 0.3, y, z - 0.7], [2374.8, -28.1, -360.6], t), yaw = face([x, y, z], [2374.8, -28.1, -360.6]);
      f.actor('harold', 'janitor', at, 'carry', yaw, { ground: true });
      f.put('buns', 'tollBuns', f.at(at, 0, 1.02, -0.44, yaw), { yaw });
    }
  }
  // They wait at the tables, and run for the cars as soon as somebody opens.
  // Whoever begins at the gate has never opened to them, and they sit in their cars all the same: these drove off with nobody at the wheel.
  const out = f.has('people/out') || !f.has('aboard/walt') ? f.age('people/out') : 60;
  if (out >= 0 || (!outside && near(f, areas.bar.center, 190))) board(f, ROLES, out, f.s.vehicles.slice(1, 3).map((v, k) => (v.health > 0 || f.has(LOST[k]) ? { at: frame(v).at, full: v.occupants.length > 0, near: near(f, v.position, TELL), ...(!(v.health > 0) && { lost: f.age(LOST[k]), ways: waysOut(f, v.position, f.age(LOST[k])) }) } : undefined)), busy);
  // Whoever sits at a wheel sits up, and has a name: what Walt and Rosa say comes out of their own cars.
  for (const [key, id] of [['held0', 'walt'], ['held4', 'rosa']]) {
    const n = f.has('aboard/' + id) && !f.s.people?.some((p) => p.id === id) ? f.notes.find((q) => q.key === key && q.pose === 'sitDuck') : undefined;
    if (n) { n.key = 'person:' + id; n.pose = 'sit'; }
  }

  // ---- The gate
  if (near(f, areas.gate.center, 170)) {
    for (const [k, p] of barrier.panels.entries()) if (k > 2) {
      const [x, , z] = p.center;
      f.put('wreck' + k, k % 3 ? 'tollWreck' : 'sedan', [x, -31.7, z], { yaw: ((k * 13) % 5) * 0.05, ground: true });
      // On top of each other, and no two rows alike: a burned one, one on its side, one the wrong way round.
      f.put('wreckTop' + k, k % 3 === 1 ? 'tollCarSide' : k % 3 ? 'tollWreck' : 'sedan', [x + 0.15, k % 3 === 1 ? -30.45 : -30.35, z + 0.2], { yaw: Math.PI + ((k * 7) % 5) * 0.06, roll: k % 2 ? 0.05 : 0.02, pitch: 0.02 });
      // In the gaps between them, and leaning against them: whatever the road had.
      if (k !== 5) f.put('patch' + k, k % 2 ? 'tollPallets' : 'tollPatch', [x - 1.05, -31.6, z + 2.1], { yaw: 1.57, ground: true });
      f.put('brush' + k, k % 2 ? 'tollTree' : 'tollRail', [x - 1.75, k % 2 ? -31.7 : -31.65, z + (k % 2 ? 0.3 : -0.4)], { yaw: 1.57 + ((k * 5) % 4) * 0.08, roll: k % 2 ? 0.16 : 0, ground: true });
    }
    if (!late) {
      fire(f, 'gateFireA', [2571, -31.7, -401.5], 2600, 17);
      fire(f, 'gateFireB', [2556.8, -31.6, -418.5], 1700, 13);
      fire(f, 'gapFire', [2555.2, -31.9, -428.6], 1200, 10);
    }
    if (!down) {
      f.put('winch', 'gateWindlass', [2554.6, -31.2, -411], { yaw: 1.57, size: 1.15 });
      f.light('winchLight', [2555.4, -29.9, -411], 620, 6, 0xffc27a);
    }
  }
  // The chain, link by link: slack on the road, or tight between the ring and whatever pulls.
  const hooked = f.has('chain/on') && !(f.has('chain/off') && f.age('chain/off') <= f.age('chain/on')) && !down;
  const puller = hooked ? [...f.s.vehicles].filter((v) => v.health > 0).sort((a, b) => Math.hypot(a.position[0] - RING[0], a.position[2] - RING[2]) - Math.hypot(b.position[0] - RING[0], b.position[2] - RING[2]))[0] : undefined;
  if (!down && near(f, HOOK, 90)) {
    let end: Vec3 = f.at(HOOK, 0, 0.12);
    if (puller) { const { at } = frame(puller), a = at(0, 0.6, 2.6), b = at(0, 0.6, -2.6); end = Math.hypot(a[0] - RING[0], a[2] - RING[2]) < Math.hypot(b[0] - RING[0], b[2] - RING[2]) ? a : b; }
    const long = Math.hypot(end[0] - RING[0], end[2] - RING[2]), tight = f.recent('chain/taut', 3), sag = puller ? (tight ? 0.02 : clamp((13 - long) / 8) * 0.9) : 0.95, links = 14;
    for (let i = 0; i <= links; i++) {
      const t = i / links, p = mix(RING, end, t), low = Math.min(p[1], p[1] - sag * Math.sin(Math.PI * Math.min(1, t * 1.15))), u = (i + 1) / links, next = mix(RING, end, u), deep = Math.min(next[1], next[1] - sag * Math.sin(Math.PI * Math.min(1, u * 1.15)));
      if (i < links) f.put('link' + i, 'towLength', [p[0], Math.max(-31.25, low), p[2] + (tight ? 0.03 * Math.sin(f.t * 60 + i) : 0)], { yaw: face(RING, end), pitch: Math.atan2(Math.hypot(next[0] - p[0], next[2] - p[2]), Math.max(-31.25, low) - Math.max(-31.25, deep)), size: Math.hypot(next[0] - p[0], next[2] - p[2], Math.max(-31.25, low) - Math.max(-31.25, deep)) });
    }
    // The hook is what is seen of it, on the road or in the eye of whatever pulls.
    const point = face(RING, end);
    f.put('hookEnd', 'towHook', f.at(end, 0, puller ? -0.03 : -0.15, -0.3, point), { yaw: point });
    if (f.active('hook')) { f.light('hookLight', f.at(HOOK, 0, 0.9), 900, 6, 0xffd08a); }
  }
  // The leaves, standing: beams on end with a fire behind every gap. They lean the way the chain pulls, let go, and lie in the road for the rest of the mission.
  if (near(f, areas.gate.center, 170)) for (const [k, [z, model]] of LEAF.entries()) {
    // The small door goes first and by itself. The other two have caught in one another, and lean.
    const lies = down || (k === 2 && f.has('gate/jams')), fell = k === 2 && f.has('gate/jams') ? f.age('gate/jams') + 0.24 : since;
    const t = lies ? clamp((fell - k * 0.12) / 1.5) : 0, strain = lies ? 0 : f.has('gate/jams') ? leaning(f) + (f.recent('chain/taut', 2) ? 0.012 * Math.sin(f.t * 45) : 0) : f.recent('chain/taut', 2) ? 0.05 + 0.015 * Math.sin(f.t * 45) : 0;
    // Once it is down it bounces, once.
    const jump = lies && fell - k * 0.12 > 1.5 ? 0.07 * Math.max(0, 1 - Math.abs((fell - k * 0.12 - 1.72) / 0.22)) : 0;
    f.put('leaf' + k, model, [2551 - 0.3 * t, -31.35 + 0.12 * t, z], { yaw: 1.57, pitch: -(strain + t * t * t * 1.54 - jump) });
  }
  if (down && since > 1.5 && since < 3) for (const [k, [z]] of LEAF.entries()) f.put('gateSpray' + k, 'spume', [2548.4, -31.3, z], { size: 2.2 });

  // ---- East of the bridge
  if (f.has('gate/falls') || f.is('out', 'motel', 'complete')) {
    if (!f.has('pumps/burn')) { f.light('canopy', [2708.6, -27.4, -373.1], 3600, 18, 0xdfe9ff); fire(f, 'storeFire', [2700, -31.7, -384], 1400, 12); }
    else f.light('pumpsBurn', [2708.6, -29.6, -373.1], 9000 * flicker(f, 5), 34, FIRE);
    f.light('motelSign', [2741, -26.2, -432], 4200, 26, 0xffdf9e);
    f.light('motelYard', [2749, -28.6, -449], 2600, 16, 0xffe0ae);
    f.light('motelDoor', [2756.4, -29.4, -460.4], 1500, 9, 0xffe0ae);
    f.light('lounge', [2765, -29.3, -470], 1700, 12, 0xffdca0);
    // The new exit. Two fires on the pier, a lamp on every second post of the trestle, and the wall between them is black.
    if (near(f, [LIP, TOP, Z], 210)) {
      for (const side of [-1, 1]) fire(f, 'pierFire' + side, [PIER_AT - 1.6, TOP, Z + side * 3.6], 2300, 16);
      if (!broken) for (const [k, x] of [1, 6, 11].entries()) for (const side of [-1, 1]) lantern(f, `post${k}${side}`, [LIP - SPAN - x, TOP + 0.98, Z + side * 3.7], 260);
      // Work lights at the foot, on a stand, pointing up it. This is the way.
      for (const side of [-1, 1]) f.light('foot' + side, rampAt(76, side * 4.2).map((v, i) => v + (i === 1 ? 2.2 : 0)) as Vec3, 1500, 15, HEAD);
      f.light('half', rampAt(34, 4.1).map((v, i) => v + (i === 1 ? 1.2 : 0)) as Vec3, 900, 12, 0xff9a20);
    }
    // What is left of it burns under the bridge that is not there any more.
    const boom = f.age('deck/boom');
    if (boom >= 0 || late) {
      f.put('deckWreck', 'tollWreck', WRECK, { yaw: 1.2, roll: 0.16, ground: true });
      f.put('deckBlaze', 'blaze', [WRECK[0], WRECK[1] + 0.6, WRECK[2]], { size: 2.6, far: 220 });
      f.light('deckFire', [WRECK[0], WRECK[1] + 3, WRECK[2]], (boom >= 0 && boom < 0.5 ? 26000 : 8200) * flicker(f, 7), 38, FIRE, 220);
    }
    f.actor('lamp', 'owner', [2744.5, -32, -437.5], late ? 'wait' : 'wave', face([2744.5, -32, -437.5], convoyWay[10]), { ground: true });
  }
  if (f.has('convoy/in') || late) for (let i = 0; i < 9; i++) {
    const a = i * 1.9, r = 2.2 + (i % 4) * 0.8;
    f.actor('safe' + i, ROLES[i % ROLES.length], [2750.4 + Math.cos(a) * r * 0.7, -32, -450.5 + Math.sin(a) * r], i % 4 === 0 ? 'hide' : 'wait', a + 2.6, { ground: true });
  }

  if (f.has('harold/out') && (f.has('convoy/in') || late)) {
    const at: Vec3 = [2747.6, -32, -447.4], yaw = face(at, areas.tray.center);
    f.actor('harold', 'janitor', at, 'carry', yaw, { ground: true });
    f.put('buns', 'tollBuns', f.at(at, 0, 1.02, -0.44, yaw), { yaw });
  }

  // ---- One man with a tray
  if (f.has('film/tray')) {
    const t = clamp((f.age('film/tray') - 4) / 7), from: Vec3 = [2722, -32.2, -409], to = areas.tray.center, at = mix(from, to, t), yaw = face(from, to);
    f.actor('steward', 'cook', at, 'carry', yaw, { ground: true });
    f.put('stewardTray', 'tray', f.at(at, 0, 1.12, -0.42, yaw), { yaw });
    f.put('stewardCup', 'tinMug', f.at(at, 0.08, 1.16, -0.42, yaw));
    f.put('stewardCloth', 'foldedTowel', f.at(at, -0.42, 1.12, -0.1, yaw), { yaw });
    lantern(f, 'stewardLamp', f.at(at, 0.45, 0.72, -0.1, yaw), 700, 6);
  }
  if (f.has('film/tray')) f.light('tapo', [2650, -26, -348], 5200, 30, 0x9a5cff);
};
