import { aboard as rides } from '../aboard.ts';
import { downpour } from './13-rain.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { aloft, areas, FIRST, groups, ids, KERB, queueSlot, RAILS, RAMP, VAN_STOP, type GroupId } from '../../../../content/missions/13-bus-loop/places.ts';
import { aboard, edge, rolling, ROLL, WINCH, WOUND } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';
import { PARKED } from '../siege/roof.ts';
import { counts, life } from './13-life.ts';
import { hall } from './13-hall.ts';

const ROLES = ['roommate', 'student', 'owner', 'neighbour', 'student', 'mechanic', 'roommate', 'prisoner', 'student'];
/** Lamps that hang, and their candela. First the way to the bus in its order, then what lies beside it. */
const WAY: [Vec3, number][] = [
  [[-533, 11.8, 20], 1500], [[-545.4, 11.4, 8.7], 1900], [[-553.9, 11.6, -1.2], 2300], [[-568, 11.6, -1], 2800], [[-571.5, 13, -11], 3300], [[-583, 16.2, -23], 3900],
  // Turn the side lamp around the desk. Straight from the desk to
  // the west doors the end of the partition is at chest height.
  [[-558, 11.6, -2.5], 2450], [[-545.4, 15.9, 8.7], 900], [[-487.4, 7.4, -12.4], 800], [[-534.7, 7.3, -17.4], 800], [[-518.5, 7.6, 10], 900], [[-509, 7.2, -48], 1000],
  [[-512.5, 16.8, 12], 1300], [[-524.9, 16.4, -1.9], 1300], [[-549, 16.4, -26], 1700],
];
/** Oil lamps on the ground: up the steps from the Mall, inside at the doors, below at the stair, and round Jackson from Matthews Street. */
const SET_DOWN: [Vec3, number][] = [
  // The straight line west ended below the porch. Take the outside
  // steps on the south side before turning back towards the entrance.
  [[-474.5, 4.8, 56], 420], [[-484, 5.33, 65], 680], [[-492.5, 8.45, 60], 850],
  // The returning flight has a rail between the landing and the
  // desk. Keep the first lantern on the open end of that rail.
  [[-533.4, 9.56, 19.2], 520], [[-549, 9.56, 7.5], 840], [[-568, 9.56, -1], 700], [[-583, 13.88, -23], 900],
  [[-541, 7.34, 4.7], 700], [[-509.6, 5.12, -47], 420], [[-520, 8.85, -66], 620], [[-535, 13.29, -60.5], 800], [[-549.6, 14.27, -24.4], 520],
];
/** Up the garage, once everybody is in the queue: at its corner, in the door of the stair, one on every flight, and on the roof as far as the wall. */
const UP: [Vec3, number][] = [
  [[-603, 17, -10], 4200], [[-610.4, 16.2, -6.6], 2900], [[-606.6, 16.6, -1.2], 1700], [[-604.6, 16.9, -1.2], 1800], [[-609.6, 19.6, -8.6], 1900], [[-604.6, 20.5, -1.2], 2100], [[-609.6, 23.2, -8.6], 2300], [[-604.6, 24.1, -1.2], 2500], [[-609.6, 26.8, -8.6], 2700],
  [[-610.5, 26.5, -19], 3000], [[-605.5, 26.4, -35], 3600],
];
/** Over the roof from the torn wall to the stair, before its door, which is seen from everywhere up there, and inside over its head. */
const OVER_ROOF: Vec3[] = [[-605.5, 26.4, -35], [-610.5, 26.5, -19], [-612.8, 26.2, -9], [-609.6, 26.8, -8.6]];
/** On the garage's stair, for the way down: the outer corner of the half landing, the corner of the landing below, and beside the head of the next flight. */
const DOWN: Vec3[] = [24.91, 21.29, 17.67].flatMap((y): Vec3[] => [[-605.5, y - 1.81, -2.4], [-611, y - 3.62, -5], [-609.4, y - 3.62, -9.1]]);
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** How far along its way a group is, read from where its first person stands. */
function progress(way: readonly Vec3[], at: Vec3) {
  let best = Infinity, found = 0, sum = 0;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], x = b[0] - a[0], z = b[2] - a[2], long = Math.max(0.01, Math.hypot(x, z)), t = clamp(((at[0] - a[0]) * x + (at[2] - a[2]) * z) / (long * long));
    const off = Math.hypot(a[0] + x * t - at[0], a[2] + z * t - at[2]) + 3 * Math.abs(a[1] + (b[1] - a[1]) * t - at[1]);
    if (off < best) { best = off; found = sum + long * t; }
    sum += long;
  }
  return found;
}
function point(way: readonly Vec3[], d: number): Vec3 {
  for (let i = 1; i < way.length; i++) { const long = Math.max(0.01, flat(way[i - 1], way[i])); if (d <= long) return mix(way[i - 1], way[i], Math.max(0, d) / long); d -= long; }
  return [...way[way.length - 1]];
}
/** What they all look at in the end. */
const TOWER: Vec3 = [-604, 18, -54];

// The ballroom group crosses the row of canopy posts to reach the kerb.
// Bend each path past the outside of the last post. The two parabolas
// meet with the same tangent so nobody has to turn on the spot.
function roundPost(from: Vec3, slot: Vec3, t: number): Vec3 {
  if (t >= 1) return slot;
  const at = mix(from, slot, t), crossing = (-576.9 - from[0]) / (slot[0] - from[0]);
  if (crossing <= 0 || crossing >= 1) return at;
  const u = t < crossing ? t / crossing : (1 - t) / (1 - crossing);
  at[2] += u * (2 - u) * (-36.18 - mix(from, slot, crossing)[2]);
  return at;
}

// Two of the nine from the ballroom are sheltering on the half landing.
// Once someone reaches the top they run a stride apart and rejoin their
// own group by its open east door. The same two take their seats later.
const lobby = (u: number, v: number, y: number): Vec3 => {
  const s = Math.sin(-0.7876061084), c = Math.cos(-0.7876061084);
  return [-531.91 + u * c - v * s, y, -14.62 - u * s - v * c];
};
const shelter = [lobby(8.25, -20.06, 7.34), lobby(8.25, -21.95, 7.34), lobby(8.25, -26.2, 9.56),
  lobby(8.25, -27.55, 9.56), lobby(5.1, -27.55, 9.56), lobby(5.1, -26.2, 9.56),
  lobby(5.1, -21.95, 11.915), lobby(5.1, -20.8, 11.915), lobby(7.72, -20.8, 11.915),
  lobby(7.72, -21.95, 11.915), lobby(7.72, -26.2, 14.27), lobby(7.72, -27.2, 14.27),
  lobby(14, -27.2, 14.27), lobby(14, -5, 14.27),
  // In at the door, and to their friends by the aisle: straight on he ran through two rows of chairs.
  lobby(10.4, -5, 14.27), lobby(10.4, -7.5, 14.27), lobby(-0.5, -7.5, 14.27)];
/** In a split party another player may find the ballroom first. The
 * students still have to cover the distance to it before joining the line.
 * Return how far they can have run beyond their places in the room. */
function upstairs(f: Frame, i: number, key: string, home: Vec3) {
  const call = f.age('vault/call'), found = f.age('found/ballroom');
  if (call < 0 && !f.is('rain') && !f.has('film/rain')) return Infinity;
  const first = i === 1, wait = first ? 0 : 0.8;
  const seconds = Math.max(0, Math.max(f.age('vault/west'), found) - wait);
  // Even at the slower pace they have covered both routes by now.
  if (seconds > 42) return Infinity;
  const way = [lobby(first ? 6.1 : 5.05, -20.06, 7.34), ...shelter, home];
  const d = seconds * 3.45 + Math.min(seconds, Math.max(0, found)) * 1.1;
  const left = way.reduce((r, p, k) => k ? r - flat(way[k - 1], p) : r, d);
  if (left >= 0) return left;
  const at = point(way, d), next = point(way, d + 0.35);
  const pose = d > 0 ? 'run' : first && call > 0.6 && call % 6 < 2 ? 'beckon' : 'huddle';
  const to = d > 0 ? next : first ? lobby(5.05, -20.06, 7.34) : FLIGHT[0];
  f.actor(key, 'student', at, pose, face(at, to));
  return left;
}

function crowd(f: Frame, id: GroupId) {
  const lead = f.s.people?.find((p) => p.id === id);
  if (!lead) return;
  // Where each of them hides, and where he is when the first one has come `d` metres. He leaves his own place when it is his turn, and is on the way two metres later.
  const { way, people } = groups[id], d = progress(way, lead.position), going = f.has('found/' + id), there = f.has('queue/' + id), low = f.recent('queue/down', 2.9) && f.age('queue/down') > 0.25;
  // The first person is drawn by common(), the others by this.
  for (let i = 1; i < people; i++) {
    const role = ROLES[(i + FIRST[id]) % ROLES.length], key = id + i;
    const a = (i / people) * 6.28, r = 1.1 + ((i * 5) % 3) * 0.42;
    // The aisle narrows at the partition beside the beckoning student.
    const home = id === 'ballroom' && i === 2 ? f.at(way[0], 0.05, 0, 0.7) : f.at(way[0], Math.cos(a) * r, 0, Math.sin(a) * r);
    const covered = id === 'ballroom' && (i === 1 || i === 4) ? upstairs(f, i, key, home) : Infinity;
    if (covered < 0) continue;
    const follow = d - i * 0.95 - ((i * 13) % 5) * 0.14, back = Math.min(covered, follow), runs = Math.max(0, back);
    const line = point(way, runs), ahead = point(way, runs + 0.6), yaw = face(line, ahead);
    // File down the outside flight behind the leader. Fan out again on
    // the pavement, once both feet have cleared the bottom rail.
    const width = id === 'jackson' ? clamp((line[2] + 65.8) / 2) : 1;
    const on = mix(home, f.at(line, (i % 2 ? 0.28 : -0.28) * width, 0, 0, yaw), clamp(back / 2.2));
    if (there && covered >= follow) {
      const slot = queueSlot(id, i), age = Math.min(f.age('queue/' + id), (covered - follow) / 4.55);
      // The two abreast take turns going round the post. Those at the
      // back have less ground to cover and keep pace with those in front.
      const t = clamp(id === 'ballroom' ? (age - (i % 2 ? 0 : 2 / 30)) / 4.2 : age * 3.6 / Math.max(1, flat(on, slot)));
      const at = id === 'ballroom' ? roundPost(on, slot, t) : mix(on, slot, t);
      const facing = t >= 1 ? 0 : id === 'ballroom' ? face(at, roundPost(on, slot, t + 0.01)) : face(on, slot);
      f.actor(key, role, at, t < 1 ? 'run' : low ? 'hide' : f.recent('tower/falls', 9) && f.age('tower/falls') > 2.4 + (i % 5) * 0.35 && i % 3 === 0 ? 'wave' : 'wait', t < 1 ? facing : f.has('tower/comes') || f.has('tower/falls') ? face(slot, TOWER) : face(slot, KERB[0]) + ((i * 37) % 7) * 0.09 - 0.3, { ground: true });
    } else if (going && back > 0) f.actor(key, role, on, 'run', back < 2.2 ? face(home, point(way, 2.2)) : yaw, { ground: true });
    else if (i === 2 && f.is('queue') && !going)
      f.actor(key, role, home, 'beckon', face(home, way[1]), { ground: true });
    else f.actor(key, role, home, i % 3 === 2 ? 'wait' : 'hide', a + 1.57, { ground: true });
  }
}

// The guide is on the landing before the crew arrives. Leave the middle
// of the stairs to the players, then wait beside the way to the desk.
const FLIGHT: Vec3[] = [[-541.3, 7.34, 5.3], [-541.5, 7.34, 6.84], [-544.5, 9.56, 9.85], [-545.26, 9.56, 10.45], [-548.2, 9.56, 9.6]];
function guide(f: Frame) {
  const call = f.age('vault/call'), lead = f.age('vault/lead'), light = f.age('vault/light');
  const d = Math.max(0, lead) * 3.25, at = point(FLIGHT, d), next = point(FLIGHT, d + 0.45);
  const going = lead >= 0 && flat(at, next) > 0.01, above = lead >= 0 && !going;
  const to: Vec3 = going ? next : above ? f.at('desk') : [-547.61, 5.12, 8.17];
  const calls = call >= 0 && f.is('rain');
  const pose = going ? 'run' : !calls ? 'wait' : above ? (lead % 6 < 2 ? 'point' : 'wait') : (call % 5 < 2 ? 'beckon' : 'wave');
  f.actor('vaultGuide', 'student', at, pose, face(at, to), { far: 65 });
  if (!calls) return;
  const on = clamp(call * 4), glow = light < 0 ? 0 : clamp(light * 4);
  const echo = f.age('vault/echo'), reply = echo < 0 || echo > 2.4 ? 0 : Math.sin(Math.PI * echo / 2.4) ** 2;
  f.light('vaultLanding', [-541.2, 8.75, 5.6], on * (1900 + 650 * glow + 1800 * reply), 8, 0xffdc99);
  f.light('vaultHead', [-545.4, 10.5, 9.6], on * (1150 + 1500 * glow), 8, 0xffeac0);
}

export const busLoop: Score = (f) => {
  const bus = f.s.vehicles.filter((v) => v.kind === 'bus' && v.health > 0).at(-1), [x, y, z, w] = bus?.rotation ?? [0, 0, 0, 1], yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
  const gone = f.is('out', 'counted', 'complete'), blink = Math.sin(f.t * 6.6) > 0;
  // On its way out it goes over banks: whoever sits in it and what lies there tips with it, and he who stands keeps his feet on its floor. At the kerb it stands nearly level, and who is outside stands upright.
  const tips = bus && gone ? rides(bus.position, bus.rotation) : null, turned = (turn = 0) => tips?.turned(turn) ?? { yaw: yaw + turn };
  const bay = (dx: number, dy: number, dz: number) => tips?.at(dx, dy, dz) ?? f.at(bus?.position ?? (gone ? VAN_STOP : areas.bus.center), dx, dy, dz, yaw);

  // ---- What shows the way: a lit thing behind every dark one
  // The west doors are beyond the desk. Once the last walker is
  // inside, the porch and the lamps on the way in draw them back out.
  const rain = f.is('rain');
  guide(f);
  downpour(f);
  hall(f);
  const last = rain ? Math.max(...f.s.players.filter(p => p.health > 0).map(p => p.position[0])) : Infinity;
  const ahead = (x: number) => 0.12 + 0.88 * clamp((last - x + 10) / 8);
  f.light('porchFire', f.at('porch', 0, 0.9), (1500 + Math.sin(f.t * 9) * 260) * ahead(f.at('porch')[0]), 11, 0xff9440);
  // From here on the way leads away from the bus. It puts its own lights out, and the garage is the bright thing. Whoever is still
  // inside the building is led out of it: what lies beside the way there is almost dark.
  const up = f.is('tower') && !f.has('tower/comes');
  const group = f.is('queue') && f.s.objective?.goal;
  if (group === 'Lead them away' && f.s.objective?.target) {
    // The cleared pavement stays bright as the stop sign comes off its foot.
    f.light('signSpace', f.at(f.s.objective.target, 0, 1.8), 1300, 9, 0xffdb97);
  } else if (group === 'Reach the ballroom') {
    f.light('westEntry', [-555.4, 16.1, -27], 1600, 9, 0xe8f0ff);
    f.light('westTurn', [-557.9, 16.2, -12], 1300, 8, 0xe8f0ff);
  } else if (group === 'Jackson, second floor') {
    f.light('barrierGap', [-550.2, 15.3, -43], 1200, 9, 0xffcd8a);
    f.light('outsideStair', [-555.3, 16.1, -66.2], 1500, 9, 0xffcd8a);
    f.light('sheetDoor', [-550.3, 20, -71.2], 1200, 8, 0xffcd8a);
  }
  if (up || group === 'Search the garage roof') for (const [i, [at, cd]] of UP.entries()) f.light('up' + 'abcdefghijkl'[i], at, cd, i ? 8 : 16, i ? 0xdfe6ea : 0xfff0d2);
  // And down again, as long as somebody is up there: with the bus gone people went over the wall. Lamps over the roof, on the
  // stair oil lamps in the corners, each seen from the landing above it. What the last of them has passed is dark, or it draws him back.
  // Between the cars it is almost dark meanwhile.
  const roof = gone ? f.s.players.filter(aloft).map((p) => p.position) : [];
  if (gone) {
    for (const [i, at] of OVER_ROOF.entries()) f.light('roof' + i, at, roof.some((p) => p[1] > 24 && (i === 3 || p[2] < at[2] - 2)) ? 2600 + i * 400 : 0, 8, 0xdfe6ea);
    for (const [i, at] of DOWN.entries()) f.lamp('down' + i, f.at(at, 0, 0.05), roof.some((p) => at[1] < p[1] + 0.6), 3200 + i * 200);
  }
  f.lamp('upperWalk', [-510, 7.91, 42], !(up || gone), 1050 * ahead(-510));
  // Below the desk the back wall hides the Vault stairs. Light both
  // turns from the food court, then the bottom of the flight.
  if (f.is('rain')) {
    f.light('vaultTables', [-546, 5.92, -6.5], 920, 7, 0xffc98a);
    f.light('vaultCorner', [-554.5, 5.92, -1], 1200, 7, 0xffc98a);
    f.light('vaultFoot', [-547.61, 5.92, 8.17], 1450, 7, 0xfff0d2);
  }
  // From the far tables of the food court not one lamp was in sight, in any act, and people went round the chairs. Two over the
  // aisle, the one behind the last of them out, and from the second one sees the lamp on the stairs, which then burns as well.
  const eating = f.s.players.filter(({ health, position: [x, y, z] }) => health > 0 && x > -540 && x < -470 && z > -25 && z < 12 && y > 4 && y < 7);
  if (eating.length) {
    f.light('aisle0', [-505, 7.2, -6], eating.some((p) => p.position[0] > -508) ? 900 : 0, 9, 0xffc98a);
    f.light('aisle1', [-532, 7.2, -7], 1300, 9, 0xfff0d2);
  }
  // One lamp at each decision, the next always in sight of the last, and brighter: over the Mall's steps, the porch, the desk, the
  // west doors, up to the loop. What lies beside that way (the shop, the food court, the booths, upstairs) is lit, but dimmer.
  for (const [i, [at, cd]] of WAY.entries()) {
    const now = up || gone ? (i < 5 ? cd : i === 5 ? 0 : i < 12 ? 250 : [600, 900, 700][i - 12]) : rain ? (i <= 6 ? cd * ahead(at[0]) : 230) : Math.min(cd, 1900);
    // The one over the stairs hangs just under their upper landing. Whoever lies dead up there threw a black star on the ceiling of the hall.
    if (!f.s.lightsOut && now > 0) f.put('way' + i, 'light', at, { cd: now, radius: 11, color: i % 3 === 2 ? 0xfff0d2 : 0xffc98a, ...(i === 7 && { shadow: false }) });
  }
  for (const [i, [at, cd]] of SET_DOWN.entries()) f.lamp('floor' + i, f.at(at, 0, i < 3 ? 0 : 0.05), !(up || gone) || (i > 2 && i < 6) || (i === 7 && !!eating.length), i === 7 && eating.length ? 1700 : rain && i > 7 ? 170 : i < 7 ? cd * ahead(at[0]) : cd);
  for (const [i, at] of ([[-616.1, 15.8, -26.4], [-616.1, 19.4, -26.4], [-616.1, 23, -26.4], [-640.9, 15.8, -54], [-640.9, 19.4, -54], [-640.9, 23, -54]] as Vec3[]).entries()) f.light('garage' + i, at, roof.length ? 90 : up || gone ? 700 : 1900, 9, 0xdfe6ea);
  f.put('deskTable', 'table', f.at('desk', 0.45));
  f.lamp('deskWick', f.at('desk', 0.45, 0.8), true, 700 * ahead(-553.4));
  // Whoever is still in the ballroom when they call from the garage has nothing left in there to go by. The doors on its
  // west side, and the walk behind them, until the last one is out.
  if (f.is('tower') && f.s.players.some(({ health, position: [x, y, z] }) => health > 0 && x > -556 && x < -522 && z < -6 && z > -34 && y > 13 && y < 17)) {
    f.light('ballroomOut', [-552, 16.2, -23.2], 1100, 8, 0xffd9a0);
    f.light('ballroomWalk', [-566, 16, -23.8], 1500, 9, 0xffd9a0);
  }
  if (!gone) {
    // A torch in the ballroom, one in Jackson, and a car alarm on the roof.
    // The torch itself is round the corner from the head of the stairs. Its
    // spill in the open doorway says which of the two ways they are.
    if (f.is('queue') && !f.has('found/ballroom')) f.light('ballroomDoor', [-545.6, 16.1, -8.6], 1000, 8, 0xe8f0ff);
    if (!f.has('found/ballroom')) f.light('torch', [-537.5, 15.6, -13.4], 2300 + Math.sin(f.t * 1.7) * 900, 9, 0xe8f0ff);
    if (!f.has('found/jackson')) { f.light('jacksonLamp', [-547.5, 20.4, -84.3], 1500, 8, 0xffc27a); f.put('sheetSign', 'sheet', [-551.5, 19.6, -70.2], { yaw: 0.8 }); for (const [i, [x, y, z, long]] of ([[-550.8, 18.07, -70.92, 2.08], [-552.2, 16.82, -69.48, 3.33]] as const).entries()) f.put('sheetPole' + i, 'pole', [x, y, z], { size: long / 3.76 }); }
    if (!f.has('found/deck')) f.light('alarm', [-622, 26.2, -29.5], blink ? 5200 : 0, 18, 0xffa030);
  }
  // The horn starts the exit. The people on the kerb are still there until
  // their own group boards out of sight of the whole crew.
  if (!gone || f.is('out')) for (const id of ids) crowd(f, id);

  for (const [i, r] of RAMP.entries()) f.put('rampRail' + i, 'deckRail', r.at, { yaw: r.yaw });
  for (const [i, r] of RAILS.entries()) f.put('stairRail' + i, 'flightRail', f.at(r.at, 0, 1.85), { yaw: -r.yaw });

  // A group collected by the sister is never also seated in the bus.
  const byVan = ids.filter(id => f.has('van/' + id)).reduce((n, id) => n + groups[id].people, 0);
  // ---- The bus
  if (bus) {
    const lit = !f.is('counted', 'complete');
    for (const side of [-1, 1]) {
      f.light('head' + side, bay(side * 0.94, 0.91, -5.8), !lit || up ? 0 : 900, 14, 0xffe5c2);
      f.light('hazard' + side, bay(side * 1.1, 1, 5.3), gone ? 90 : blink && !up ? 700 : 0, 7, gone ? 0xff3322 : 0xff9a20);
    }
    if (f.is('out') && !bus.occupants.length) f.light('driverDoor', bay(1.85, 1.9, -4.3), 1800, 6, 0xffda90);
    f.light('busStrip', bay(0, 2.5, 0), up ? 60 : 220, 5, 0xffe8c5);
    if (!gone) counts(f) || f.actor('driver', 'mechanic', bay(1.95, 0, -4.4), f.recent('queue/down', 2.9) ? 'hide' : 'wave', yaw - 1.47, { ground: true });
    // Everybody has got out, but for one: asleep in the back, his bag on the seat in front of him.
    else if (f.is('complete') && byVan < 18) {
      f.actor('asleep', 'student', bay(-0.93, 0.63, 1.2), 'sit', yaw - 0.2, turned(-0.2));
      f.put('bag', 'bag', bay(-0.9, 1.06, 0.38), { yaw: yaw + 0.4, roll: 0.1 });
      f.light('busBack', bay(-0.3, 2.3, 0.6), 420, 4, 0xffe2b8);
    } else {
      // He has given up his seat, and stands between them with one hand on the rail.
      if (f.is('out')) f.actor('driver', 'mechanic', bay(0.05, 0.63, -3.7), f.recent('door/on', 3) ? 'hide' : f.recent('bus/wreck', 2) ? 'hide' : 'wait', yaw + Math.PI + 0.3 * Math.sin(f.t * 0.7));
      for (const id of ids) {
        if (f.has('van/' + id) || (f.is('out') && f.s.people?.some(p => p.id === id))) continue;
        for (let j = 0; j < groups[id].people; j++) {
          const i = FIRST[id] + j;
          // Leave the number-card passenger her seat in the eighth row.
          const seat = i < 15 ? i : i + 1;
          f.actor('rider' + i, ROLES[i % ROLES.length], bay(seat % 2 ? 0.93 : -0.93, 0.63, -2.9 + 0.82 * (seat >> 1)), 'sit', yaw, turned());
        }
      }
    }
  }

  life(f, bay, turned());

  // ---- The tower: a fire basket under its roof, and the cable once it hangs
  const came = f.age('tower/creak'), stands = !f.has('tower/falls') && !gone;
  if (stands) {
    const docked = f.has('tower/bridge') && f.age('tower/bridge') > 2.3, foot = came < ROLL ? rolling(Math.max(0, came)) : rolling(ROLL), top: Vec3 = docked ? aboard(0, 13.6, 0.8) : [foot[0], foot[1] + 13.6, foot[2]];
    f.light('towerFire', top, 1500 + Math.sin(f.t * 11) * 260, 15, 0xff822e, 220);
    if (docked && !f.has('bridge/tips')) {
      // When nobody crossed, the petrol fire flares up the loaded corner
      // post before the tilt. The cable stays slack and drops away.
      if (f.has('big/taut') && !f.has('hook/taut')) {
        const flare = clamp(f.age('big/taut') / 0.7);
        f.put('burningPost', 'blaze', aboard(2.05, 11.5, -2.35), { size: 1 + 1.6 * flare });
        f.put('burningJoint', 'sparks', aboard(2.05, 13.8, -2.35), { size: flare });
      }
      // Firelight reflected off the stone at the near end, behind the crossing.
      const firePower = 1 + 36 * clamp(f.age('tower/bridge') - 2.3) * (f.has('hook/taut') ? clamp(1 - f.age('hook/taut')) : 1);
      f.light('bridgeFire', edge(12.8, -0.7, 27.4), (420 + Math.sin(f.t * 9) * 80) * firePower, 10, 0xffb47b, 120);
      f.put('towerBlaze', 'blaze', aboard(-1.7, 12, 2), { size: 0.5 });
    }
    // While he winds, the eye hangs up under the roof and shakes. Then it comes down on its chain, past where it belongs and back.
    const loose = f.age('winch/free');
    if (f.has('winch/turns') && !f.has('hook/taut') && !(loose > 0.55)) {
      const at = aboard(0, loose < 0 ? WOUND + 0.05 * Math.sin(f.t * 5) : WOUND - (WOUND - 13.1) * clamp(loose / 0.45) ** 2, 2.1);
      f.light('winchLight', f.at(aboard(...WINCH), 0, 1.55), 1300, 5, 0xff9448);
      f.light('eyeLight', at, 160, 3, 0xff6a3a);
    }
    if (f.active('eye') && !(loose >= 0 && loose <= 0.55)) { f.light('eyeLight', f.at('eye', 0, 0.2), 900 + 300 * Math.sin(f.t * 5), 5, 0xffd27a); }
  }
  // The roof as people left it, and what burns in the field between the garage and the houses. The rest is in stage/siege.
  for (const [i, c] of PARKED.entries()) f.put('deckCar' + i, 'sedan', edge(c.a, c.o, 24.915), { yaw: 2.352 + c.turn, far: 90 });
  if (came >= 0 || f.has('tower/falls')) for (const [i, [a, o, y, size]] of ([[-5, 21, 13.8, 1.7], [33, 30, 13.2, 2.1], [8, 47, 13.6, 1.5]] as const).entries()) f.put('fieldFire' + i, 'blaze', edge(a, o, y + 0.5), { size, far: 170 });
  // The stairs burn behind them: from here on there is one way.
  if (f.has('tower/comes') && !gone) for (const [i, at] of ([[-609.3, 21.4, -7.6], [-607, 23, -3.4], [-622, 22.6, -33]] as Vec3[]).entries()) f.put('stairFire' + i, 'blaze', at, { size: 2.2 - i * 0.3 });
  if (bus && !gone) {
    // Thrown up from the bus: a chain that somebody only has to hang in.
    const nose = bay(0, 0.55, -5.9), hung = f.has('hook/taut') && !f.has('tower/falls'), waits = f.active('eye');
    if (hung || waits) { const end = aboard(0, 13.1, 2.4), slack = hung ? 0.1 : 1.6; for (let k = 0; k <= 13; k++) { const t = k / 13, p = mix(nose, end, t); f.put('cable' + k, 'chain', f.at(p, 0, -slack * Math.sin(Math.PI * t)), { yaw: face(nose, end), pitch: 1.57 - Math.atan2(end[1] - nose[1], Math.hypot(end[0] - nose[0], end[2] - nose[2])), size: 0.9, far: 120 }); } }
  }
  // The lobby at the end: whoever was in the bus, and a towel for the next one.
  if (f.is('complete')) {
    // Eleven are inside, six file past the driver, one still sleeps.
    const poses = ['wait', 'hide', 'wave', 'hide', 'wait', 'hide', 'wait', 'wait', 'wait', 'wave', 'hide'] as const;
    for (const [k, [px, pz, turn]] of ([[-408.2, 262.4, 0.4], [-406.9, 259.6, 2.2], [-411.8, 260.4, -1], [-409.4, 258.2, 0.9], [-413.6, 264, -2.2], [-407.4, 264.6, 1.4], [-412.6, 257.4, -0.6], [-410.4, 266, 3], [-410.6, 262.3, 0.2], [-408.8, 260.6, 2], [-411.8, 264.4, -1.3]] as const).entries())
      f.actor('safe' + k, ROLES[k % ROLES.length], [px, -6.86, pz], poses[k], turn, { ground: true });
    // Those collected separately arrive on the hall side of the van.
    // Even a bus at the far end of the bend cannot make anybody walk faster.
    const van = f.s.vehicles.find(v => v.kind === 'suburban' && v.health > 0);
    const stop = van && flat(van.position, VAN_STOP) < 5 ? van.position : VAN_STOP;
    const door: Vec3 = [-414.5, -6.9, 236];
    for (let k = 0; k < 6; k++) {
      const t = f.elapsed - 3.4 - k * 1.1;
      // The film is in the lobby by 9.6. Gone any earlier, they were still in the picture, and whoever vanishes there is kept and crouches.
      if (t <= 0 || f.elapsed >= 12) continue;
      const from = !bus || k < byVan ? f.at(stop, 0.6, 0, 1.7) : bay(-2.1, 0, -4.6);
      const at = mix(from, door, clamp(t * 1.65 / Math.max(1, flat(from, door))));
      f.actor('down' + k, ROLES[(k + 3) % ROLES.length], at, 'walk', face(from, door), { ground: true });
    }
    if (!bus || byVan === 18) {
      // With no ride left he has fallen asleep beside his bag at the pickup.
      const at: Vec3 = [-420.8, -4.4, 222.25];
      f.actor('asleep', 'student', at, 'asleep', -0.2, { ground: true });
      f.put('bag', 'bag', f.at(at, 0.65, 0, -0.35), { yaw: 0.4, ground: true });
      f.light('vanBack', f.at(at, 0, 1.9, -0.6), 420, 4, 0xffe2b8);
    }
  }
  // Tower Hall is awake.
  if (gone) for (const [k, at] of ([[-409.6, -4.7, 261.7], [-412.5, -0.5, 262.2], [-411.4, -4.4, 243], [-406.6, -4.6, 257], [-411.8, -4.6, 264.6]] as Vec3[]).entries()) f.light('hall' + k, at, k === 1 ? 2600 : 6500, 13, 0xffd9a0);
};
