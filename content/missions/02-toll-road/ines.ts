import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { CompiledBuilding } from '../../../src/shared/city.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { lure } from '../../../src/sim/lure.ts';
import { anim as A } from '../../../src/sim/state.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, deck, NORTH, panel } from './places.ts';
import { lines } from './lines.ts';

// One of the eleven is missing. Ines has sat locked in her car since yesterday, in the queue that came from the south, and two men knock
// at her window and are very polite about it. Four ways to her: from car to car while they warm their hands, behind a horn that sticks at
// the other end, straight down the middle with a receipt, or loud. And then she opens the door, and the alarm goes off.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** The road south of the bridge falls a little. */
const south = (side: number, along: number): Vec3 => deck(side, along, -25.98 + (along + 100) * 0.0075 - (side > 6 ? 0.1 : 0));
export const SEDAN = south(9, -150);
/** Cars that stand where the queue stopped: [metres across, metres along, turn]. Southbound on the left, northbound on the right, the shoulder stays free. */
export const stopped: [number, number, number][] = [
  [-25, -108, 0.04], [-25.4, -117, -0.06], [-24.6, -128, 0.1], [-25, -140, 0], [-19.4, -112, 0.05], [-19.8, -123, -0.12], [-19.2, -133, 0.03], [-19.6, -147, 0.08], [-19.4, -160, -0.04],
  [-11.6, -127, 1.1],
  [-5.4, -110, 0.02], [-5, -121, 0.14], [-5.6, -134, -0.05], [-5, -147, 0.03], [-5.4, -159, 0], [-0.9, -115, -0.08], [-1, -128, 0.05], [-0.9, -152, 0.04], [3.4, -108, 0], [3.2, -120, -0.1], [3.6, -131, 0.06],
];
export const stoppedAt = stopped.map(([side, a]) => south(side, a));
/** Which way each of them faces. */
export const stoppedYaw = (k: number) => NORTH + (stopped[k][0] < -15 ? Math.PI : 0) + stopped[k][2];
export const southQueue: CompiledBuilding = {
  id: 20006, name: 'The other queue', hero: false, enterable: false, min: [2440, -30, -400], max: [2530, -24, -280],
  panels: stoppedAt.map(([x, y, z], i) => ({ ...panel(x, y + 0.62, z, [2.1, 0.66, 0.85], 'metal', 'metalSheet', 9000), yaw: stoppedYaw(i) + Math.PI / 2 })),
};
/** The one whose horn sticks. */
export const HORN = 0;
/** Where the two warm their hands, with their backs to her. */
export const DRUM_FIRE = south(2.2, -141);
const KNOCK = [south(7, -150.3), south(6.6, -148.9)], WARM = [south(3.1, -142.3), south(4, -141.6)];
/** Seconds: at the window, on the way, at the fire, and back. */
export const ROUND = { knocks: 15, goes: 22, warm: 35, back: 42 } as const;
export const roundAt = (seconds: number) => { const t = seconds % ROUND.back; return t < ROUND.knocks ? 'knocks' : t < ROUND.goes ? 'goes' : t < ROUND.warm ? 'warm' : 'back'; };

export const CREW = ['knock', 'trunks', 'seats', 'lanterns'] as const;
const man = (unit: UnitId, at: Vec3, looksAt: Vec3, group: string, pose: 'guard' | 'work' = 'work'): Action => ({ spawn: { unit, at, group, yaw: Math.atan2(at[0] - looksAt[0], at[2] - looksAt[2]), pose, fixed: true } });
/** Who goes through the cars. They look into them, and not at the bank. */
export const pickers: Action[] = [
  man('levy', KNOCK[0], SEDAN, 'knock', 'guard'), man('porter', KNOCK[1], SEDAN, 'knock', 'guard'),
  man('looter', south(-17.2, -124.4), south(-19.8, -124.4), 'trunks'), man('looter', south(-19.4, -119.8), south(-19.8, -123), 'trunks'),
  man('looter', south(1.2, -115), south(-0.9, -115), 'seats'), man('porter', south(-3, -117.4), south(-0.9, -115), 'seats'),
];
export const patrolWay: Vec3[] = [south(-13.5, -112), south(-13.5, -140), south(-13.5, -164), south(6.4, -165), south(6.4, -128), south(6.4, -106)];
export const props = [
  { id: 'ines/window', at: [SEDAN[0], SEDAN[1] + 1.7, SEDAN[2]] as Vec3, via: 'use' as const, radius: 3.7, work: 1.6, actions: [] as Action[] },
  { id: 'horn/stuck', at: [stoppedAt[HORN][0], stoppedAt[HORN][1] + 1.7, stoppedAt[HORN][2]] as Vec3, via: 'use' as const, radius: 3.2, work: 0.5, actions: [] as Action[] },
];
export const closed: Action[] = [{ vehicle: 'sedan', at: SEDAN, yaw: NORTH, tag: 'ines' }, ...props.map(({ id }): Action => ({ setProp: id, active: false }))];

export const opened = (c: C) => c.counters['ines/open'] !== undefined;
export const inesHome = (c: C) => c.counters['ines/home'] !== undefined;
/** She stands in front of him. */
export const inesAtWalt = (c: C) => { const a = c.person('ines'), b = c.person('walt'); return !!a && !!b && inesHome(c) && flat(a.position, b.position) < 4.5; };
const DOOR = areas.bar.center as Vec3, TABLE: Vec3 = [2375.8, -28.1, -361.2];
/** Nobody drives it as long as somebody sits in it who will not open. */
const LOCKED = 90;

/** Men who are up, near a place. */
export function threat(c: C, at: Vec3, metres: number) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.abs(v.x[i] - at[0]) < metres && Math.abs(v.z[i] - at[2]) < metres && Math.abs(v.y[i] - at[1]) < 2.5) return true;
  return false;
}
/** Somebody with a receipt who walks like somebody with a receipt. */
export const paid = (c: C) => c.counters['life/receipt/used'] !== undefined && c.counters['life/receipt/void'] === undefined && !c.players.some((p) => p.health > 0 && Math.hypot(p.velocity[0], p.velocity[2]) > fit(6.2));

/** What they see, and what they do as long as they see nothing. */
function posts(c: C) {
  const g = host(c), a = g.s.army, v = a.view, codes = CREW.map((id) => a.groups.indexOf(id)), pass = paid(c), t = c.tick / 30, does = roundAt(t);
  if (c.counters['life/receipt/used'] !== undefined && c.noise > 24 && c.near(south(-6, -135), 75)) mark(c, 'life/receipt/void');
  let k = 0, up = false;
  for (let i = 0; i < v.count; i++) {
    const group = a.group[i], n = codes.indexOf(group);
    if (n < 0 || group < 0 || !(a.hp[i] > 0)) { if (n === 0 && group >= 0) k++; continue; }
    if (!v.pose[i]) { up = true; if (n === 0) k++; continue; }
    // Rain in their eyes, and a lantern in front of them. Whoever has paid is nobody's business at all.
    if (pass) a.wits[i] = 0;
    else if (c.tick % 6 === 0 && a.wits[i] < 80) a.wits[i] = Math.max(0, a.wits[i] - 3);
    if (n !== 0) continue;
    const me = k++ % 2;
    if (a.wits[i] >= 25 || a.startle[i] || a.flinch[i] || g.s.lures.some((l) => l.slot === i)) continue;
    const to = does === 'knocks' || does === 'back' ? KNOCK[me] : WARM[me], look = does === 'knocks' || does === 'back' ? SEDAN : DRUM_FIRE, dx = to[0] - v.x[i], dz = to[2] - v.z[i], way = Math.hypot(dx, dz);
    if (way > 0.1) {
      const step = Math.min(way, 1.5 / 30);
      v.x[i] += (dx / way) * step; v.z[i] += (dz / way) * step; v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
      v.anim[i] = A.walk; v.phase[i] = (v.phase[i] + 0.033) % 1; v.yaw[i] = Math.atan2(-dx, -dz);
      continue;
    }
    // He knocks, waits as long as one waits, and knocks again.
    const anim = does === 'knocks' ? (me === 0 && t % 5 < 1.6 ? A.operate : A.idle) : A.idle;
    if (v.anim[i] !== anim) v.phase[i] = 0;
    v.anim[i] = anim; v.phase[i] = (v.phase[i] + 0.024) % 1; v.yaw[i] = Math.atan2(v.x[i] - look[0], v.z[i] - look[2]);
  }
  if (up && !opened(c) && mark(c, 'ines/seen')) c.act({ signal: 'ines/seen' });
}
/** Everybody up, whatever they were doing. */
const wake = (c: C) => CREW.forEach((group) => c.act({ group, pose: 'join' }));

function stepsOut(c: C, at: Vec3) {
  const g = host(c), x = at[0] - 0.786 * 1.9, z = at[2] - 0.619 * 1.9;
  delete c.counters['ines/in'];
  c.act({ person: 'ines', kind: 'neighbour', at: [x, g.world.groundHeight(x, z, at[1] + 1.2), z] });
  c.act({ signal: 'ines/afoot' });
  if (mark(c, 'said/inesWalks')) c.act(lines.inesWalks);
}
function arrives(c: C) {
  if (!mark(c, 'ines/home')) return;
  delete c.counters['ines/in'];
  const g = host(c), h = c.person('ines');
  delete g.s.errands.ines;
  if (!h) c.act({ person: 'ines', kind: 'neighbour', at: TABLE });
  else if (flat(h.position, DOOR) < 9) c.act({ person: 'ines', to: TABLE, pace: 'walk' });
  else { h.position = [...TABLE]; h.mode = 'wait'; }
  const v = c.vehicle('ines');
  if (v?.held === LOCKED) delete v.held;
  c.act({ signal: 'ines/home' });
}
/** Metres a second at seventy-four, with somebody's horn behind her. */
const RUNS = 2.7, BESIDE = 24;
/** She is in a car, or on foot on her way back. Either way she arrives, also if nobody goes with her. */
function onTheWay(c: C) {
  const g = host(c), n = c.counters, inside = n['ines/in'];
  if (inside !== undefined) {
    const v = g.s.vehicles[inside - 1];
    if (!v?.health) return stepsOut(c, v?.position ?? SEDAN);
    if (flat(v.position, DOOR) < 27 && Math.abs(v.speed) < 9) return arrives(c);
    if (v.occupants.length) n['ines/driven'] = c.tick;
    else if (since(c, 'ines/open') > 5 && !(since(c, 'ines/driven') >= 0 && since(c, 'ines/driven') < 4)) stepsOut(c, v.position);
    return;
  }
  const h = c.person('ines');
  if (!h) return stepsOut(c, SEDAN);
  if (flat(h.position, DOOR) < 4) return arrives(c);
  const ride = g.s.vehicles.find((v) => v.health > 0 && v.occupants.length > 0 && Math.abs(v.speed) < 3 && flat(v.position, h.position) < 5.5 && Math.abs(v.position[1] - h.position[1]) < 2);
  if (ride) {
    n['ines/in'] = ride.id + 1; n['ines/driven'] = c.tick;
    delete g.s.errands.ines;
    g.s.people = g.s.people.filter((p) => p.id !== 'ines');
    c.act({ signal: 'ines/in/' + ride.id });
    return;
  }
  const e = g.s.errands.ines;
  if (!e) { if (c.tick % 30 === 0 || h.mode !== 'wait') c.act({ person: 'ines', to: DOOR, pace: 'run' }); return; }
  // She waits for whoever came for her, and ducks when one of them is at arm's length. Not for ever.
  const waits = !c.near(h.position, BESIDE) && (n['ines/waits'] = (n['ines/waits'] ?? 0) + 1) < 900, ducks = threat(c, h.position, 1.8) && (n['ines/ducks'] = (n['ines/ducks'] ?? 0) + 1) < 240;
  e.pace = waits || ducks ? 0 : RUNS;
}

/** Lives in every act from the start of hers. Later than that she has come by herself. */
export function ines(c: C) {
  const g = host(c), car = c.vehicle('ines');
  if (car && !opened(c) && !inesHome(c) && car.held === undefined) car.held = LOCKED;
  if (inesHome(c)) return;
  if (!['line', 'strip', 'ines'].includes(c.id)) return arrives(c);
  if (c.id !== 'ines') return;
  posts(c);
  if (!opened(c)) {
    for (const id of ['ines/window', 'horn/stuck']) if (!c.used(id) && !c.prop(id)!.active) c.act({ setProp: id, active: true });
    if (c.used('horn/stuck')) {
      mark(c, 'horn/at');
      // Fourteen seconds, and whoever hears it walks over to see which one of them it was.
      if (since(c, 'horn/at') < 14 && c.tick % 60 === 0) { c.act({ signal: 'cars/horns' }); lure(g, stoppedAt[HORN], 62); }
    }
    if (car && !car.health) { mark(c, 'ines/open'); return stepsOut(c, car.position); }
    if (!c.used('ines/window')) return;
    mark(c, 'ines/open');
    if (car) { delete car.held; c.counters['ines/in'] = car.id + 1; }
    c.act({ signal: 'ines/open' });
    c.act({ signal: 'car/alarm' });
    c.act(lines.inesOpens);
    // She has never used the button for that. Everybody turns round, and then they have understood.
    lure(g, SEDAN, 60);
    c.act({ setProp: 'horn/stuck', active: false });
    return;
  }
  if (since(c, 'ines/open') > 3.2 && mark(c, 'ines/alarm')) {
    mark(c, 'life/receipt/void');
    wake(c);
    c.act(lines.inesAlarm);
  }
  onTheWay(c);
}
/** For whoever drives: down the shoulder to where nothing stands any more, and there off the road, before the tree at its edge. */
export const shoulder: Vec3 = deck(9, -97, -26);
/** Then between the bank and the restaurant, past the thin tree there. */
export const besideTree: Vec3 = [2446, -29.8, -364.2];
