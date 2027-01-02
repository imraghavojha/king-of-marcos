import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { Button, type InputFrame } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import { hidden } from '../../../src/sim/director.ts';
import { withinVehicle } from '../../../src/shared/vehicle.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { unit } from '../../../src/sim/state.ts';
import { enter, hands } from '../../../src/sim/vehicles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, barrier, convoyWay, GATE, HOOK, LEAVES, RING } from './places.ts';
import { onStair } from './flyover.ts';
import { boils, dropHood } from './load.ts';
import { ready } from './cart.ts';
import { threat } from './ines.ts';
import { lines } from './lines.ts';
import { stalled } from './stall.ts';

// Everything with a mind of its own: who sits in the truck at first, the chain, the gate, the cars of the travellers.
// All memory is in the saved counters.
type C = MissionContext;
type Car = ReturnType<typeof host>['s']['vehicles'][number];
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Metres north-east of the toll beam, along the interstate. */
export const along = (p: Vec3) => 0.619 * (p[0] - 2575.7) - 0.786 * (p[2] + 424);
export const onDeck = (p: Vec3) => p[1] > -28.6 && Math.abs(0.786 * (p[0] - 2575.7) + 0.619 * (p[2] + 424)) < 45;

/** They have been in it since this morning. */
export function aboard(c: C) {
  if (c.counters.aboard !== undefined) return;
  c.counters.aboard = c.tick;
  const g = host(c);
  for (const p of g.s.players) enter(g, p);
}
export const truck = (c: C) => {
  const t = c.vehicle('truck');
  return t?.health ? t : undefined;
};
/** Three spears in one second are one too many: a second costs their truck 140 at most, whoever stands in front of it. */
export function spears(c: C) {
  if (c.big) return;
  const n = c.counters, t = truck(c);
  if (t?.health && t.occupants.length) {
    if (n['tough/at'] === undefined || c.tick - n['tough/at'] >= 30 || t.health > n['tough/had']) { n['tough/at'] = c.tick; n['tough/had'] = t.health; }
    else t.health = Math.max(t.health, n['tough/had'] - 140);
  }
}
/** It may lose its hood and its doors in the wall, but not its engine. Later it is a truck like any other. */
export function tough(c: C) {
  if (c.big) return;
  for (const t of host(c).s.vehicles) if (t.health && t.health < 150 && t.occupants.length && (t === truck(c) || c.id === 'out')) t.health = 150;
}
export const riding = (c: C) => c.players.some((p) => p.vehicle !== null);

// ---- The gate
export const open = (c: C) => c.counters['gate/down'] !== undefined;
const ENOUGH = 45,
  REACH = 13.5;
export function gateFalls(c: C) {
  if (!mark(c, 'gate/down')) return;
  c.act({ collapse: barrier.id, panels: LEAVES });
  c.act({ signal: 'gate/falls' });
  // Two leaves of roof beams on whoever of theirs stands under them. Whoever has just hung the chain on gets a shove out of the way, and no more: he did it right.
  const g = host(c), { view: v, hp } = g.s.army, at: Vec3 = [GATE[0] - 2.4, GATE[1] + 0.4, GATE[2]];
  for (let i = 0; i < v.count; i++) {
    const X = v.x[i] - at[0], Z = v.z[i] - at[2], d = Math.hypot(X, Z, v.y[i] + 1 - at[1]);
    if (hp[i] > 0 && d < 4.5) wound(g, i, 90 * (1 - d / 4.5), [(X * 9) / Math.max(0.3, d), 5, (Z * 9) / Math.max(0.3, d)], 'blast');
  }
  c.act({ blast: at, radius: 4.5, damage: 1 });
  for (const id of ['hook', 'windlass']) c.act({ setProp: id, active: false });
  if (c.counters.towing !== undefined) { const v = g.s.vehicles[c.counters.towing]; if (hands.delete(v)) delete v.route; }
  delete c.counters.towing;
  dropHood(c);
  const t = truck(c);
  if (t?.route) delete t.route;
}
/** The first pull takes the small door out of it, and those behind it come through the hole. The chain holds, and from there on one sees the big leaves lean further and further. */
export const jammed = (c: C) => c.counters['gate/jam'] !== undefined && !open(c);
const WICKET = 2, JAM = 390, DRIVES = 1.2, HOOKS = 16;
/** Shares of the pull at which the leaves give by one more hand, see the stage. */
const LEANS = [0.3, 0.55, 0.8];
function jams(c: C) {
  mark(c, 'gate/jam');
  c.counters.strain = 0;
  c.act({ collapse: barrier.id, panels: [WICKET] });
  c.act({ signal: 'gate/jams' });
  for (const group of ['gap', 'fires']) c.act({ group, pose: 'join' });
}
/** Down to the gate, round, and back up to the free end of the chain: [x, z, metres a second]. The other one stops behind it, with its lamps on the gate. */
const LEAD: Record<string, [number, number, number][]> = {
  // A truck comes round in twelve metres, and two posts stand at z -410 in front of the gate. From -420 its nose hit one of them, and it swung round on the spot. South of the
  // lane everything is free, so it takes the turn from there, in one go. A third post at [2518, -423] stays on its right.
  one: [[2431, -396, 11], [2450, -411, 11], [2484, -413, 11], [2514, -418.6, 7], [2527, -423.6, 5], [2535, -425.4, 3.6], [2526, -414, 3]],
  two: [[2431, -396, 11], [2450, -411, 11], [2484, -412, 10], [2504, -410, 7], [2516, -408.5, 3]],
};
const PULLS = (v: { kind: string; health: number }) => v.health > 0 && (v.kind === 'pickup' || v.kind === 'suburban');
/** Anything left that could pull it. */
export const pullers = (c: C) => host(c).s.vehicles.some((v) => PULLS(v) && v.tag !== 'spare');
/** Somebody walks round it to its door, or has the handle in his hand. */
const getsIn = (c: C, v: Car) => host(c).s.players.some((p) => p.health > 0 && p.boards?.car === v.id);
/** Metres from a car at which somebody on foot is still with it, and seconds it waits for one who only stands there. Whoever walks about beside it has five times as long. */
const WITH = 14, IDLES = 12;
/**
 * "Get in the car", and both drove off while he walked round one of them to its door. Before they set out they wait for whoever is on foot beside them, and as long as
 * somebody is getting in the car stands still. Whoever goes ahead to the gate, or sits in another car, holds up nobody.
 */
function staysFor(c: C, v: Car, id: string): boolean {
  const n = c.counters, key = 'lead/waits/' + id, seen = 'lead/seen/' + id, passed = c.tick - (n[seen] ?? c.tick - 1);
  n[seen] = c.tick;
  if (getsIn(c, v)) { if (n['lead/at/' + id] !== undefined) n['lead/at/' + id] += passed; return true; }
  if (n['lead/' + id] !== undefined && v.position[0] > 2427) return false;
  const by = host(c).s.players.filter((p) => p.health > 0 && p.vehicle === null && flat(p.position, v.position) < WITH);
  if (!by.length) return false;
  // They sit in the cars 45 s after the first set out for them at the latest, see seated(). What has gone by since then counts as well.
  n[key] = (n[key] ?? Math.max(0, since(c, 'boarding') - 46) * 30) + passed * (by.some((p) => Math.hypot(p.velocity[0], p.velocity[2]) > 0.5) ? 0.2 : 1);
  if (n[key] >= IDLES * 30) return false;
  if (n['lead/at/' + id] !== undefined) n['lead/at/' + id] += passed;
  return true;
}
/**
 * They go ahead, and whoever is with them only has to follow two pairs of red lamps. Nobody has to know what opens a gate: Walt turns round in front of it and backs up to
 * the chain. They wait for whoever is far behind. In a car somebody has taken from them they come along.
 */
function leads(c: C) {
  if (c.id !== 'gate' || !c.counters.seated || c.elapsed < 1) return;
  const g = host(c), n = c.counters;
  for (const [k, id] of CARS.entries()) {
    const v = c.vehicle(id), way = LEAD[id], leg = 'lead/' + id;
    if (!v?.health || v.held !== undefined || n.towing === v.id || n['led/' + id] !== undefined) continue;
    if (v.occupants.length) { if (v.route) delete v.route; delete n[leg]; n['lead/waits/' + id] = 0; delete n['lead/seen/' + id]; continue; }
    // Somebody has driven it there for him: it stands at the chain, and stays there. It used to turn round for another lap, away from whoever had just got out with the hook in sight.
    if (!k && flat(v.position, HOOK) < 8.5 && Math.abs(v.position[1] - HOOK[1]) < 3 && n[leg] === undefined) { delete v.route; v.speed *= 0.6; if (Math.abs(v.speed) < 0.5) { v.speed = 0; mark(c, 'lead'); mark(c, 'led/' + id); } continue; }
    if (staysFor(c, v, id)) {
      delete v.route;
      v.speed *= 0.7;
      if (id === 'two' && c.elapsed > 5 && mark(c, 'said/getIn/gate')) c.act(lines.getIn);
      continue;
    }
    if (k && since(c, 'lead') < 1.6) continue;
    if (n[leg] === undefined) {
      if (mark(c, 'lead')) c.act({ signal: 'convoy/go' });
      // From wherever somebody has left it.
      n[leg] = v.position[0] < 2427 ? 0 : Math.max(0, way.findIndex(([x]) => x > v.position[0] + 4));
      n['lead/at/' + id] = c.tick;
    }
    // Their own truck stands at the chain already: he stays behind it.
    const theirs = !k && g.s.vehicles.some((w) => w !== v && PULLS(w) && flat(w.position, HOOK) < 9), last = theirs ? 3 : way.length - 1, i = Math.min(n[leg], last), [x, z, pace] = way[i], d = Math.hypot(v.position[0] - x, v.position[2] - z);
    // Round in front of the gate with its tail to it, and near enough for the chain: a truck comes round in eleven metres and not on one spot.
    const round = !k && i === last && !theirs && flat(v.position, HOOK) < 7.5 && Math.abs(v.position[1] - HOOK[1]) < 3 && Math.sin(v.yaw) > 0.75;
    if (round || d < (i < 4 && i < last ? 6.5 : 2.8)) {
      if (i < last) { n[leg] = i + 1; continue; }
      delete v.route;
      v.speed *= 0.6;
      if (theirs) continue;
      if (Math.abs(v.speed) < 0.5) { v.speed = 0; mark(c, 'led/' + id); }
      continue;
    }
    // As beyond the gate, keep steering if anyone can see either end.
    if (!theirs && c.tick - n['lead/at/' + id] > 75 * 30) {
      const [X, Z] = k ? way[last] : [2537.2, -413];
      const at: Vec3 = [X, g.world.groundHeight(X, Z, -30), Z];
      if (clearRoad(c, v.position, at) && !taken(c, v, at) && hidden(g, ...v.position) && hidden(g, ...at)) {
        v.position = at;
        v.yaw = k ? -Math.PI / 2 : Math.PI / 2;
        v.speed = 0;
        delete v.route;
        n[leg] = last;
        mark(c, 'led/' + id);
        continue;
      }
    }
    v.route = [[x, HOOK[1], z]];
    v.waypoint = 0;
    v.cruise = i < 5 && !c.near(v.position, 32) ? Math.min(pace, 3.5) : pace;
    const front = k ? c.vehicle('one') : undefined;
    if (front?.health && i < last && flat(front.position, v.position) < 11) { v.cruise = 0; v.speed *= 0.9; }
  }
}
/** Nothing is left with a hitch. Their own winch is behind the gate, and if nobody finds it one of the eleven has gone through the gap. */
function noCars(c: C) {
  if (c.id !== 'gate' || pullers(c)) { delete c.counters['gate/noCars']; return false; }
  c.counters['gate/noCars'] ??= c.tick;
  return since(c, 'gate/noCars') > 40;
}
/** Its nose is at the ring, and the way out is behind it. */
const backs = (v: Car) => Math.sin(v.yaw) * (v.position[0] - RING[0]) + Math.cos(v.yaw) * (v.position[2] - RING[2]) > 0;
/** Walt's hands and feet while he backs away from the ring: straight, with an eye on whoever stands behind him. */
function away(c: C, v: Car): InputFrame {
  const turned = v.yaw - Math.atan2(v.position[0] - RING[0], v.position[2] - RING[2]), off = Math.atan2(Math.sin(turned), Math.cos(turned)), sin = Math.sin(v.yaw), cos = Math.cos(v.yaw);
  const behind = host(c).s.players.some((p) => {
    const x = p.position[0] - v.position[0], z = p.position[2] - v.position[2], back = x * sin + z * cos;
    return p.vehicle === null && p.health > 0 && back > 0 && back < 5 && Math.abs(x * cos - z * sin) < 1.5 && Math.abs(p.position[1] - v.position[1]) < 2;
  });
  // As he does forwards: three seconds of patience, and then he creeps, and pushes nobody over.
  if (!behind) delete c.counters['gate/behind']; else mark(c, 'gate/behind');
  const fast = !behind ? 2.4 : since(c, 'gate/behind') > 3 ? 0.9 : 0;
  return { seq: 0, moveX: Math.max(-1, Math.min(1, -off * 2)), moveY: v.speed > -fast ? (fast ? -1 : v.speed > 0.1 ? -1 : 0) : v.speed < -fast - 0.6 ? 1 : 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
}
export function gate(c: C) {
  if (open(c)) return;
  const g = host(c),
    { counters } = c,
    base = g.world.panelBase(barrier.id);
  if (c.used('windlass') || noCars(c)) return gateFalls(c);
  leads(c);
  if (base !== undefined && LEAVES.some((i) => !(g.world.hp[base + i] > 0) && !(i === WICKET && jammed(c)))) return gateFalls(c);
  // Something nobody steers, with a tank in the bed. What hit the gate is gone in the same tick.
  let loose = 0;
  for (const v of g.s.vehicles) if (v.runaway && flat(v.position, GATE) < 16 && v.speed > 5 && g.s.tanks.some((t) => t.on === v.id)) loose = v.id + 1;
  const was = counters.loose ?? 0;
  if (was && !g.s.vehicles[was - 1].health) return gateFalls(c);
  counters.loose = loose;

  // The chain. It can be used as soon as something strong enough stands next to its free end, and not on the bridge above it.
  const road = g.world.groundHeight(HOOK[0], HOOK[2], HOOK[1] + 1.5),
    near = g.s.vehicles.find((v) => v.health > 0 && (v.kind === 'pickup' || v.kind === 'suburban') && flat(v.position, HOOK) < 9 && Math.abs(v.position[1] - road) < 3 && Math.abs(v.speed) < 3),
    hook = c.prop('hook')!;
  if (counters.towing === undefined) {
    if (counters.offered && !hook.active && near) {
      counters.towing = near.id;
      counters.strain = 0;
      counters.hooked = c.tick;
      delete counters.offered;
      c.act({ signal: 'chain/on' });
      if (mark(c, 'said/hooked')) c.act(lines.hooked);
      return;
    }
    // He stands there with his hitch at the chain, and the light is on the ring. After a while he gets out and does it himself.
    if (hook.active && near?.tag === 'one' && !near.occupants.length) mark(c, 'hook/waits');
    if (hook.active && since(c, 'hook/waits') > HOOKS) { c.act({ setProp: 'hook', active: false }); c.act(lines.waltHooks); return; }
    if (!!near !== hook.active) c.act({ setProp: 'hook', active: !!near });
    counters.offered = near ? 1 : 0;
    return;
  }
  const v = g.s.vehicles[counters.towing];
  if (!v.health) {
    // It burns, and the chain lies on the road again.
    delete counters.towing;
    dropHood(c);
    c.act({ signal: 'chain/off' });
    return;
  }
  // Whoever has looked under the hood has done it, whether it pulls just then or not. Or the marker stays there, all four stand round the truck, and it cannot drive off.
  if (counters.steam !== undefined && counters.cooled === undefined) boils(c, v.id);
  // Nobody at the wheel? Somebody who has sat in that burger place for two days will do it, but he leaves it to them first. Not once he has sat there already, or has hung it on himself.
  if (!v.occupants.length && !v.runaway && since(c, 'hooked') > (v.tag === 'one' ? DRIVES : 8) && !v.route) {
    v.route = [[2466, -30.6, -411]];
    v.waypoint = 0;
    v.cruise = 6;
    if (mark(c, 'said/walt')) c.act(lines.waltDrives);
  } else if (v.occupants.length && v.route) delete v.route;
  // The chain hangs on whichever end stands at the ring, and he pulls with that one. Nose to the gate he used to go forwards all the same, and pushed whoever had just hooked it on before
  // him for half a minute, against the gate, with a slack chain.
  if (v.route) { if (backs(v)) hands.set(v, { frame: away(c, v) }); else hands.delete(v); } else hands.delete(v);
  const d = flat(v.position, RING);
  if (d <= REACH) {
    counters.strain = Math.max(0, (counters.strain ?? 0) - 0.5);
    return;
  }
  const k = REACH / d,
    driver = v.occupants.length ? g.s.kit[g.playerIndex(v.occupants[0])]?.frame : undefined;
  const pulls = !!v.runaway || !!v.route?.length || (!!driver && (Math.abs(driver.moveY) > 0.2 || !!(driver.buttons & Button.sprint)));
  // Off the end of the chain nothing moves. The wheels do.
  v.position[0] = RING[0] + (v.position[0] - RING[0]) * k;
  v.position[2] = RING[2] + (v.position[2] - RING[2]) * k;
  if (Math.abs(v.speed) > 1.4) v.speed = Math.sign(v.speed) * 1.4;
  if (!pulls) return;
  if (!counters.strain) c.act({ signal: 'chain/taut' });
  if (!jammed(c) && (counters.strain ?? 0) >= ENOUGH * 0.6 && boils(c, v.id)) {
    counters.strain = ENOUGH * 0.6;
    v.speed = 0;
    return;
  }
  counters.strain = (counters.strain ?? 0) + 1;
  g.s.noise = Math.max(g.s.noise, 40);
  if (jammed(c)) {
    LEANS.forEach((share, k) => { if (counters.strain >= JAM * share && mark(c, 'gate/leans/' + k)) c.act({ signal: 'gate/leans/' + (k + 1) }); });
    // He sees it lean before it falls. Once it falls nobody says anything: that is a sound of its own.
    if (counters.strain >= JAM - 54 && freed(c) && mark(c, 'said/falls')) c.act(lines.falls);
    if (counters.strain >= JAM) gateFalls(c);
  }
  else if (counters.strain >= ENOUGH) jams(c);
}

// ---- The travellers
/** Where they wait, as a point of their way. */
const HOLD = 7;
export const CARS = ['one', 'two'] as const;
const PEOPLE = { walt: 'one', rosa: 'two', teo: 'two' } as const;
export const settled = (c: C) => CARS.every((id) => c.counters['home/' + id] !== undefined);
export const freed = (c: C) => c.counters.freed !== undefined;
/** Somebody has come in to them. They stay where they are: one is missing, and the cars do not start. */
export function free(c: C) {
  if (!mark(c, 'freed')) return;
  c.act({ signal: 'people/met' });
  if (c.prop('bar')?.active) c.act({ setProp: 'bar', active: false });
}
/** Out of the dining room and to the cars that are theirs. */
export function board(c: C) {
  if (!mark(c, 'people/board')) return;
  free(c);
  c.act({ signal: 'people/out' });
  for (const [id, car] of Object.entries(PEOPLE)) {
    const v = c.vehicle(car);
    if (v) c.act({ person: id, to: v.position, pace: 'run' });
  }
}
/** Everybody has a seat, and takes it. They used to stand beside the two cars until the gate lay in the road, and one waited for them to get in. */
export function seated(c: C) {
  const n = c.counters, g = host(c);
  if (n.seated !== undefined || !['fare', 'gate', 'stall', 'out'].includes(c.id) || (c.id === 'fare' && n['fare/over'] === undefined && n['fare/broken'] === undefined)) return;
  mark(c, 'boarding');
  let left = 0;
  for (const [id, car] of Object.entries({ ...PEOPLE, ines: 'one' })) {
    const h = c.person(id), v = c.vehicle(car);
    if (!h) continue;
    // To the door on his own feet: from three metres away he was on the seat in one step. Not for ever, and sooner once nobody sees him.
    const t = since(c, 'boarding'), waits = t < 7 || (t < 45 && !hidden(g, ...h.position));
    // Whoever has somebody standing in his way at the door gets in past him: Ines stood a metre beside hers until she was gone before the player's eyes.
    if (v?.health && !withinVehicle(v, h.position[0], h.position[2], t < 10 ? 0.75 : 1.4) && waits) { left++; if (!g.s.errands[id] && c.tick % 20 === 0) c.act({ person: id, to: v.position, pace: 'run' }); continue; }
    delete g.s.errands[id];
    g.s.people = g.s.people.filter((p) => p.id !== id);
    c.act({ signal: 'aboard/' + id });
  }
  if (!left) mark(c, 'seated');
}
/** One of their cars is a wreck. Whoever sits in it gets out and runs: the picture needs to know since when (stage/missions/toll-board.ts). */
export function wrecks(c: C) {
  if (c.counters['people/board'] === undefined && c.counters.seated === undefined) return;
  for (const id of CARS) { const v = c.vehicle(id); if (v && !v.health && mark(c, 'wreck/' + id)) c.act({ signal: 'wreck/' + id }); }
}
/** Nearest point of the travellers' way between the gate and where they wait: the cars stay on it, also for somebody who stands up on the bank. */
function onWay(p: Vec3): Vec3 {
  let best: Vec3 = convoyWay[5], least = Infinity;
  for (let i = 5; i < HOLD; i++) {
    const a = convoyWay[i], b = convoyWay[i + 1], X = b[0] - a[0], Z = b[2] - a[2], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * X + (p[2] - a[2]) * Z) / (X * X + Z * Z))), at: Vec3 = [a[0] + X * t, a[1] + (b[1] - a[1]) * t, a[2] + Z * t], d = flat(at, p);
    if (d < least) { least = d; best = at; }
  }
  return best;
}
/** Seconds one of them stands there with the door open, twice as long for somebody who still has to defend himself beside it, and metres from the ramp at which nobody needs a car any more. */
const waits = (c: C) => (c.players.some((p) => p.health > 0 && threat(c, p.position, 14)) ? 60 : 30), NEAR = 45;
const onFoot = (p: C['players'][number]) => p.health > 0 && p.vehicle === null && p.position[1] < -26 && flat(p.position, areas.foot.center as Vec3) > NEAR;
/**
 * Beyond the gate three hundred metres of road lie open, and whoever had pushed the car walked them, ridden down from behind. So the cars stop: Rosa beside whoever
 * is on foot, and Walt as well if there are several of them. Whoever gets in drives. Where this car goes for that, or nothing if it has nobody to stop for.
 */
function stopsFor(c: C, id: string): Vec3 | null {
  const n = c.counters, up = c.players.filter(onFoot);
  if (c.id !== 'out' || c.big || !up.length || n['ride/' + id] !== undefined && since(c, 'ride/' + id) > waits(c) || n['rode/' + id] !== undefined || (id === 'one' && up.length < 2)) return null;
  const v = c.vehicle(id)!;
  // Their own truck, or somebody at a wheel, is nearer: then they do not need her.
  if (up.every((p) => host(c).s.vehicles.some((w) => w !== v && w.health > 0 && w.held === undefined && !(CARS as readonly string[]).includes(w.tag ?? '') && flat(w.position, p.position) < 14))) return null;
  const who = [...up].sort((a, b) => flat(a.position, v.position) - flat(b.position, v.position))[id === 'one' && up.length > 1 ? up.length - 1 : 0];
  const at = onWay(who.position);
  return up.length > 1 ? abreast(c, at, id === 'one' ? LANE : -LANE) : at;
}
/** Metres from the middle of the road at which each of them aims, so that both have room beside the same two people, and whoever stands between them stands beside one of them. With
 * 1.8 there was not a metre between the two hulls. */
const LANE = 2.7;
/** That place so far to one side of the travellers' way, if a car fits there. */
function abreast(c: C, at: Vec3, side: number): Vec3 {
  const ahead = onWay([at[0] + 3, at[1], at[2]]), back = onWay([at[0] - 3, at[1], at[2]]), x = ahead[0] - back[0], z = ahead[2] - back[2], long = Math.hypot(x, z) || 1;
  const X = at[0] - (z / long) * side, Z = at[2] + (x / long) * side, w = host(c).world, y = w.groundHeight(X, Z, at[1] + 0.8);
  return Math.abs(y - at[1]) < 0.6 && [-2, 0, 2].every((k) => !w.blocked(X + (x / long) * k, y, Z + (z / long) * k, 1.05, 1.4)) ? [X, y, Z] : at;
}
/** The one that stands there for them. For whoever is on foot this is the marker. */
export const ride = (c: C, from: Vec3): Vec3 | null => {
  if (c.id !== 'out' || c.big) return null;
  return CARS.map((id) => ({ id, v: c.vehicle(id) })).filter(({ id, v }) => v?.health && !v.occupants.length && c.counters['ride/' + id] !== undefined && c.counters['rode/' + id] === undefined && since(c, 'ride/' + id) < waits(c) && flat(v.position, from) < 45)
    .map(({ v }) => v!.position).sort((a, b) => flat(a, from) - flat(b, from))[0] ?? null;
};
/** Somebody alone and on foot out there. */
export const alone = (c: C) => c.players.length === 1 && !riding(c);
/** Nobody is ridden down who has nothing but his feet. The horses that are out anyway shy at the two engines, and the rider with them. */
export function noRiders(c: C) {
  if (c.id !== 'out' || c.big || !alone(c) || c.tick % 5) return;
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (v.unit[i] === unit.cavalry && a.hp[i] > 0 && !v.pose[i]) { if (hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]); else pose(g, i, 'flee'); }
}
/** A car somebody has left in the road, up to thirteen metres ahead, and the place beside it where one gets past, if there is one. */
function leftThere(c: C, v: { id: number; position: Vec3; yaw: number }): { far: number; round?: Vec3 } | undefined {
  const g = host(c), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  let found: { far: number; round?: Vec3 } | undefined;
  for (const o of g.s.vehicles) {
    const dx = o.position[0] - v.position[0], dz = o.position[2] - v.position[2], far = dx * fx + dz * fz, side = dx * rx + dz * rz;
    if (o.id === v.id || o.kind === 'horse' || far <= 0 || far > 13 || far >= (found?.far ?? 99) || Math.abs(side) > 1.9 || Math.abs(o.position[1] - v.position[1]) > 2) continue;
    const round = [side > 0 ? -1 : 1, side > 0 ? 1 : -1].map((s): Vec3 => {
      const at: Vec3 = [o.position[0] + rx * s * 3, o.position[1], o.position[2] + rz * s * 3];
      at[1] = g.world.groundHeight(at[0], at[2], at[1] + 1);
      return at;
    }).find((at) => Math.abs(at[1] - o.position[1]) < 0.7 && [-2.2, 0, 2.2].every((k) => !g.world.blocked(at[0] + fx * k, at[1], at[2] + fz * k, 1.05, 1.4)) && !g.s.vehicles.some((q) => q !== o && q.id !== v.id && Math.hypot(q.position[0] - at[0], q.position[2] - at[2]) < 3));
    found = { far, round };
  }
  return found;
}
/** Another car stands there already. */
const taken = (c: C, v: { id: number }, at: Vec3) => host(c).s.vehicles.some((o) => o.id !== v.id && flat(o.position, at) < 5 && Math.abs(o.position[1] - at[1]) < 2);
/** Recover an unattended car only beyond both ends of the stretch that
 * anyone in the crew has just travelled. A turn of the head changes nothing. */
export function clearRoad(c: C, from: Vec3, to: Vec3) {
  const { trail } = host(c).s.acts;
  const away = (p: Vec3) => flat(p, from) > 90 && flat(p, to) > 90;
  return c.players.every(p => away(p.position) && (trail?.[p.id] ?? []).every(away));
}
/** Seconds the ones at the motel wait for a car that comes no nearer, and then for its people, who run the rest. */
const PATIENCE = 20, RUN = 8;
/**
 * The last scene waits for both cars. One of them could stand for ever: still dead in the gate, wedged behind something, or with somebody at its wheel who looked at the rain
 * while the other three stood in the yard. As soon as anybody is there, a car that comes no nearer is left, and its people run.
 */
function comesOn(c: C) {
  if (c.id !== 'motel') return;
  const n = c.counters, there = !!c.near('court', 24);
  for (const id of CARS) {
    if (n['home/' + id] !== undefined) continue;
    if (n['left/' + id] !== undefined) { if (since(c, 'left/' + id) > RUN) n['home/' + id] = c.tick; continue; }
    const v = c.vehicle(id), far = v ? Math.round(flat(v.position, areas.court.center)) : 0;
    if (!there || n['near/' + id] === undefined || far < n['near/' + id] - 2) { n['near/' + id] = far; n['nearer/' + id] = c.tick; }
    else if (since(c, 'nearer/' + id) > PATIENCE && mark(c, 'left/' + id)) {
      c.act({ signal: 'convoy/afoot' });
      if (mark(c, 'said/lost')) c.act(lines.lost);
    }
  }
}
export function convoy(c: C) {
  comesOn(c);
  if (!open(c) || !ready(c)) return;
  // Not before the last of them sits in it, see seated(): the gate can fall while one is still on his way to the door, and he was gone from the road before everybody's eyes. Nobody waits for those whom nobody sees.
  if (c.counters.convoy === undefined && c.counters.seated === undefined && since(c, 'boarding') >= 0 && since(c, 'boarding') < 46 && Object.keys({ ...PEOPLE, ines: 1 }).some((id) => { const h = c.person(id); return !!h && !hidden(host(c), ...h.position); })) return;
  const g = host(c),
    { counters } = c;
  if (mark(c, 'convoy')) {
    if (mark(c, 'lead')) c.act({ signal: 'convoy/go' });
    // They are in the cars now, and drawn there.
    for (const id of [...Object.keys(PEOPLE), 'ines']) {
      delete g.s.errands[id];
      g.s.people = g.s.people.filter((h) => h.id !== id);
    }
  }
  for (const [k, id] of CARS.entries()) {
    const v = c.vehicle(id),
      home = 'home/' + id;
    if (counters[home] !== undefined) continue;
    if (!v) {
      // It went onto the deck, and has another name since then. Its people walk.
      if (c.id === 'motel') counters[home] = c.tick;
      continue;
    }
    // It has died in the gate, and moves as fast as somebody pushes it.
    if (k === 0 && stalled(c)) { counters['stuck/' + id] = c.tick; continue; }
    // The one behind it is held as well. It has not been stuck all that time: let go, both were put on the same place of the road.
    if (v.held !== undefined) { counters['stuck/' + id] = c.tick; continue; }
    if (!v.health) {
      // They run what is left of it.
      if (mark(c, 'afoot/' + id)) {
        c.act({ signal: 'convoy/afoot' });
        if (mark(c, 'said/lost')) c.act(lines.lost);
      }
      if (since(c, 'afoot/' + id) > 14) counters[home] = c.tick;
      continue;
    }
    // One of the players took it. Then it is wherever they are.
    if (v.occupants.length) {
      delete v.route;
      // Where he leaves it, it finds the way again from there.
      delete counters['leg/' + id];
      if (c.id === 'out' && counters['ride/' + id] !== undefined) mark(c, 'rode/' + id);
      if (flat(v.position, areas.court.center) < 16) counters[home] = c.tick;
      continue;
    }
    // Not while somebody has its door in his hand.
    if (getsIn(c, v) && counters.towing !== v.id) { delete v.route; v.speed *= 0.7; counters['stuck/' + id] = c.tick; continue; }
    // The engine has caught but the helpers are still climbing back in.
    // A player at the wheel has already taken over above.
    if (k === 0 && c.id === 'stall' && counters['stall/over'] !== undefined &&
        counters['stall/all'] !== undefined) {
      counters['stuck/' + id] = c.tick;
      continue;
    }
    const stop = v.runaway || counters.towing === v.id ? null : stopsFor(c, id);
    if (stop) {
      const d = flat(v.position, stop), [X, , Z] = v.position, still = Math.hypot(X - (counters['x/' + id] ?? 0), Z - (counters['z/' + id] ?? 0)) < 1.5;
      // Walt has a lane of his own beside them and goes on until he is in it: from four metres before it there was hardly a metre between him and her. And whoever brakes for the
      // people themselves has arrived: she stood six metres before them for seven seconds and said nothing.
      const beside = id === 'one' && c.players.filter(onFoot).length > 1, waiting = d < 9 && Math.abs(v.speed) < 0.4 && counters['car/waits/' + v.id] !== undefined;
      const drives = d > (beside ? 2.2 : 4.5) && !waiting && !(counters['ride/' + id] !== undefined && d < 9);
      if (!still || !drives) { counters['x/' + id] = X; counters['z/' + id] = Z; counters['stuck/' + id] = c.tick; }
      // At the gate keep steering while a friend waits beside the car.
      else if (c.tick - (counters['stuck/' + id] ??= c.tick) > 120) {
        const at = [9, 15, 21].map((far) => {
          const k = Math.min(1, far / d);
          return onWay([X + (stop[0] - X) * k, stop[1], Z + (stop[2] - Z) * k]);
        }).find(q => !taken(c, v, q) && clearRoad(c, v.position, q));
        if (at) {
          v.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 2), at[2]];
          v.speed = 0;
        }
        counters['stuck/' + id] = c.tick;
      }
      if (drives) { const round = leftThere(c, v)?.round; v.route = [round ?? stop]; v.waypoint = 0; v.cruise = round || d < 16 ? 5 : 11; if (round && v.speed > 5.5) v.speed *= 0.9; continue; }
      delete v.route;
      v.speed *= 0.7;
      if (mark(c, 'ride/' + id)) c.act({ signal: 'convoy/stops/' + id });
      if (since(c, 'ramp/told') > 4.4 && (id === 'two' || counters['ride/two'] === undefined) && mark(c, 'said/getIn')) c.act(lines[id === 'two' ? 'getIn' : 'getInWalt']);
      continue;
    }
    if (since(c, 'convoy') < 2 + k * 3 || v.runaway || counters.towing === v.id) continue;
    const step = 'leg/' + id;
    if (counters[step] === undefined) {
      let best = 0;
      convoyWay.forEach((p, i) => { if (flat(p, v.position) < flat(convoyWay[best], v.position)) best = i; });
      counters[step] = best;
      counters['stuck/' + id] = c.tick;
    }
    let i = counters[step];
    // They wait beside the road until nothing comes down that ramp any more.
    const last = c.id === 'motel' ? convoyWay.length - 1 - k : HOLD - k;
    if (flat(convoyWay[i], v.position) < 7 && i < last) counters[step] = ++i;
    if (i >= last && c.id !== 'motel') {
      if (flat(convoyWay[last], v.position) < 7) {
        delete v.route;
        v.speed *= 0.8;
        counters['stuck/' + id] = c.tick;
        continue;
      }
      i = last;
    }
    if (i >= last && flat(convoyWay[last], v.position) < 7) {
      counters[home] = c.tick;
      delete v.route;
      v.speed = 0;
      c.act({ signal: 'convoy/in' });
      continue;
    }
    // Never on top of the one in front, and not far ahead of the people who came for them.
    const front = k ? c.vehicle(CARS[k - 1]) : undefined,
      close = front?.health && counters['home/' + CARS[k - 1]] === undefined && flat(front.position, v.position) < (stalled(c) ? 15 : 11);
    // And not into the back of somebody who runs the same way on foot: it used to push him along in front of it.
    const ahead = Math.min(99, ...c.players.map((p) => {
      const dx = p.position[0] - v.position[0], dz = p.position[2] - v.position[2], on = -dx * Math.sin(v.yaw) - dz * Math.cos(v.yaw);
      return p.health > 0 && p.vehicle === null && on > 0 && Math.abs(dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw)) < 1.7 && Math.abs(p.position[1] - v.position[1]) < 2 ? on : 99;
    }));
    // Somebody has left a car in the way. They drive round it. Where that is too narrow they stop behind it, and after six seconds they push it aside, at a walk.
    const parked = close ? undefined : leftThere(c, v), held = !!parked && !parked.round && parked.far < 8, key = 'blocked/' + id;
    if (held) counters[key] ??= c.tick; else delete counters[key];
    const waits = held ? c.tick - counters[key] : 0;
    const lost = c.id !== 'stall' && !c.near(v.position, 55);
    v.route = [[...(parked?.round ?? convoyWay[i])]];
    v.waypoint = 0;
    v.cruise = close || ahead < 6 || (held && waits < 180) ? 0 : held ? 2 : ahead < 11 ? 3.5 : parked || lost ? 4 : 8.5;
    // Letting go of the pedal was not enough: from this speed it rolled on for fifteen metres, into the one in front.
    if ((ahead < 5 || close || (parked && v.speed > (held ? 2 : 4.5))) && v.speed > 0) v.speed *= 0.86;
    const x = 'x/' + id, z = 'z/' + id, t = 'stuck/' + id;
    if (close || ahead < 6 || (waits < 420 && Math.hypot(v.position[0] - (counters[x] ?? 0), v.position[2] - (counters[z] ?? 0)) > 1.5)) {
      counters[x] = v.position[0];
      counters[z] = v.position[2];
      counters[t] = c.tick;
    } else if (c.tick - counters[t] > 180) {
      delete counters[key];
      const next = Math.min(i + 1, last), to = !taken(c, v, convoyWay[i]) ? convoyWay[i] : !taken(c, v, convoyWay[next]) ? convoyWay[next] : undefined;
      if (!to || !clearRoad(c, v.position, to)) continue;
      v.position = [to[0], g.world.groundHeight(to[0], to[2], to[1] + 2), to[2]];
      v.speed = 0;
      counters[t] = c.tick;
    }
  }
}
/** The car furthest behind that is still on its way. */
export function convoyAt(c: C): Vec3 | null {
  for (const id of [...CARS].reverse()) {
    const v = c.vehicle(id);
    if (v?.health && c.counters['home/' + id] === undefined && !v.occupants.length) return v.position;
  }
  return null;
}
/** It is over: whoever is still after them gives up. Nobody dies during the last scene. */
export function calm(c: C) {
  dismiss(c, 45);
  for (const group of new Set(host(c).s.army.groups)) if (group) c.act({ group, pose: 'flee' });
  host(c).s.missiles.length = 0;
}
/** Who ran from the shield wall runs as far as he can, and that was the motel: eight of them crouched in a heap where it is supposed to be quiet. */
const WALL = ['wallLeft', 'wallRight', 'wallMiddle', 'wallWest', 'bows', 'tent'];
export function remains(c: C) {
  if ((c.id !== 'out' && c.id !== 'motel') || c.tick % 60) return;
  // Out of sight at the start of it, and from the motel on nobody of them is left over there at all.
  for (const group of WALL) dismiss(c, c.id === 'out' ? 60 : 30, group);
}
const LEAVING = poses.indexOf('flee');
/**
 * The road they wanted is gone. Whoever is not at arm's length already lets go of them and runs, and at eighty metres in this rain
 * he is gone. Fear alone is not enough: one in six kneels down from it and stays there, and a horse runs on the spot.
 */
export function pullBack(c: C) {
  if (c.id !== 'motel' || c.elapsed < 1) return;
  letGo(c);
}
/** A horn on the bridge: everybody back to the wall that has just been driven through. What is left at the burger place are those who write and those who count. */
export function calledOff(c: C) {
  if (c.elapsed < 1 || c.elapsed > 16) return;
  if (mark(c, 'called/off')) { c.act({ signal: 'host/recall' }); c.act(lines.recall); }
  letGo(c);
}
/** The first seconds of an act in which nobody is after them any more: the sign goes dark and they are lost from sight, or two engines catch, and everybody has seen this morning what comes after that. */
export function scatter(c: C, but: readonly string[] = []) {
  if (c.elapsed > 0.5 && c.elapsed < 14) letGo(c, Infinity, (group) => !but.includes(group));
}
/** The gate lies in the road. Whoever stood there to keep it shut has nothing left to do here, and does not want to be asked about it. */
export function gateLost(c: C, still = false) {
  // Those at the ramp and the pumps, on the other side, know nothing of it.
  if (open(c) && c.elapsed > 0.5 && (c.elapsed < 14 || still)) letGo(c, 2600);
}
/**
 * The column on the bridge is being counted. A shot wakes them, and they all came down the bank: thirty-eight of them for four players, and nobody had written that.
 * Now three may go and one more for each player, those nearest to them. The others stand to be counted again, and who is down there too many runs back.
 */
export function heldBack(c: C) {
  if (c.big || c.tick % 10) return;
  const g = host(c), a = g.s.army, v = a.view, column = a.groups.indexOf('column'), awake: [number, number][] = [];
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] !== column || !(a.hp[i] > 0) || v.pose[i]) continue;
    let near = Infinity;
    for (const p of c.players) if (p.health > 0) near = Math.min(near, Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i], p.position[1] - v.y[i]));
    awake.push([near, i]);
  }
  awake.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  // Somebody at arm's length goes on fighting, or he would be shot in the back.
  for (const [near, i] of awake.slice(3 + c.players.length)) if (near > 8) pose(g, i, v.y[i] > -29.5 ? 'guard' : 'flee');
}
/** Whoever has nothing left to shoot with for eight seconds is called to one of the two cars: there are crates in it, one for each of them. Once in forty seconds, and never while one still lies close by. */
export function rounds(c: C) {
  const n = c.counters, dry = c.big ? [] : c.players.filter((p) => p.health > 0 && p.ammo === 0 && p.reserve === 0), empty = dry[0];
  if (!empty || host(c).s.pickups.some((q) => q.reward === 'ammo' && flat(q.position, empty.position) < 14)) { delete n['rounds/empty']; return; }
  n['rounds/empty'] ??= c.tick;
  if (c.tick - n['rounds/empty'] < 240 || (n['rounds/last'] !== undefined && c.tick - n['rounds/last'] < 1200)) return;
  const near = ['one', 'two'].map((tag) => c.vehicle(tag)).filter((v) => !!v && v.health > 0 && flat(v.position, empty.position) < 70).sort((a, b) => flat(a!.position, empty.position) - flat(b!.position, empty.position))[0];
  if (!near) return;
  const [x, y, z] = near.position, d = Math.max(1, flat(near.position, empty.position)), t = 2.6 / d;
  n['rounds/last'] = c.tick;
  dry.forEach((_, k) => c.act({ reward: 'ammo', at: [x + (empty.position[0] - x) * t + 0.7 * k, y + 0.1, z + (empty.position[2] - z) * t] }));
  c.act({ signal: 'rounds/out' });
  c.act(lines.rounds);
}
/** The two ways up onto the deck begin here: the ramp, and the workmen's stair under it. Twenty metres and no more: across the road from the stair the builders raise their breastwork. */
const STAIR: Vec3 = [2637, -32, -423];
export const below = (c: C) => !!c.near('foot', 26) || c.players.some((p) => {
  const [x, y, z] = p.position;
  return p.health > 0 && p.vehicle === null && (onStair(x, y, z) || (y < -28 && Math.hypot(x - STAIR[0], z - STAIR[2]) < 20));
});
/** One or two at the foot of either. The men from the houses are wanted on the deck, where everybody is counted before it goes on. Those at the ramp itself stay, and so do the ones on the bridge: of the column only the squad down on the road goes, and of those at the corner only who has followed somebody away from it. */
export function calledUp(c: C) {
  if (c.big || c.players.length > 2 || !below(c) && since(c, 'ramp/called') < 0) return;
  if (mark(c, 'ramp/called')) { c.act({ signal: 'ramp/called' }); c.act(lines.called); }
  // For as long as they stand there. The houses of every act so far still wake at a noise.
  if (since(c, 'ramp/called') < 14 || below(c)) letGo(c, Infinity, (group, x, y) => group.endsWith('/street') || group === 'works' || group === 'toll' || (group === 'column' && y < -29.5) || (group === 'cornermen' && x < 2700));
}
function letGo(c: C, west = Infinity, whom?: (group: string, x: number, y: number) => boolean) {
  const g = host(c), a = g.s.army, v = a.view, column = a.groups.indexOf('column');
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.x[i] > west || (v.pose[i] && v.pose[i] !== LEAVING) || v.engine[i] || (whom ? !whom(a.groups[a.group[i]] ?? '', v.x[i], v.y[i]) : a.group[i] === column)) continue;
    let near = Infinity;
    for (const p of c.players) near = Math.min(near, Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]));
    if (near > 80) { c.retire(v.id[i]); continue; }
    // Not all in one tick: that would be a lot to send. Somebody cornered still hits back.
    if ((c.tick + i) % 20) { if (near > 6 && !v.pose[i]) a.panic[i] = Math.max(a.panic[i], 40); continue; }
    if (c.elapsed > 6 && near > 20 && hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
    else if (near > 6 && !v.pose[i]) pose(g, i, 'flee');
  }
}
/** No horse goes up a scaffold. Two steps, and it shies and bolts with whoever sits on it. Before, riders came up behind people who were one step from the top. */
export function shies(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (v.unit[i] === unit.cavalry && a.hp[i] > 0 && !v.pose[i] && onStair(v.x[i], v.y[i], v.z[i])) pose(g, i, 'flee');
}
/** Men so far behind that nobody will meet them again. Hundreds of them are only weight. */
export function dismiss(c: C, far: number, group?: string) {
  const a = host(c).s.army, v = a.view, only = group === undefined ? -1 : a.groups.indexOf(group);
  for (let i = 0; i < v.count; i++)
    if (a.hp[i] > 0 && (group === undefined || a.group[i] === only) && c.players.every((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) > far)) c.retire(v.id[i]);
}
const WALKS = poses.indexOf('patrol');
/** The town sends two patrols down the same street, and one overtakes the other by walking through it. While nobody looks, one of the two goes. */
export function through(c: C) {
  if (c.tick % 15) return;
  const g = host(c), a = g.s.army, v = a.view, walk: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] === WALKS) walk.push(i);
  for (let k = 1; k < walk.length; k++) {
    const i = walk[k];
    if (walk.some((j, n) => n < k && a.hp[j] > 0 && Math.abs(v.x[i] - v.x[j]) < 0.4 && Math.abs(v.z[i] - v.z[j]) < 0.4 && Math.abs(v.y[i] - v.y[j]) < 0.6) && hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
  }
}
/** Awake on the interstate, and everybody they want is down on the other roads: they find no way, and walk against the rail for ever. */
export function strays(c: C) {
  if (c.tick % 60 || c.players.some((p) => p.position[1] > -28.5)) return;
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++)
    if (a.hp[i] > 0 && !v.pose[i] && v.y[i] > -27.4 && v.y[i] < -24 && v.x[i] < 2590 && onDeck([v.x[i], v.y[i], v.z[i]]) && c.players.every((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) > 26)) c.retire(v.id[i]);
}
