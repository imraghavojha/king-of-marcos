import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { lure } from '../../../src/sim/lure.ts';
import { anim as A } from '../../../src/sim/state.ts';
import { gesture, gestures } from '../../../src/sim/gesture.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { host, mark, reach, since } from '../06-home-court/host.ts';
import type { OwnCar } from '../../../src/shared/parked.ts';
import { fit } from '../../../src/shared/stride.ts';
import { areas, deck, panel } from './places.ts';
import { lines } from './lines.ts';

// Life on the toll road: ten small things that go on whether anybody looks or not. Each has a round of its own that starts again, a
// thing one can use, and a way to end badly. NOTES.md says what they are about. The round is counted from the tick alone, so the
// simulation, the picture and somebody who joins late agree on it without a word being sent.
//   life/<id>/used, life/<id>/spoiled    signals, once each. The men, if any, are the group life/<id>.
type C = MissionContext;
interface Man { unit: UnitId; at: Vec3; yaw: number; hired?: string }
interface Scene {
  id: Id;
  /** Its middle, and the acts in which it goes on. */
  at: Vec3; acts: string[];
  /** Seconds of one round. */
  round: number;
  men: Man[];
  tool: Vec3; work: number; radius?: number;
  /** How near a shot has to be to end it, in metres. */
  shy: number;
  /** What the men do when it is over. Fighters fight. */
  then: 'flee' | 'join';
  /** Seconds between the use and that. */
  after?: number;
}
export type Id = 'stocking' | 'kettle' | 'receipt' | 'wash' | 'phones' | 'drill' | 'wedding' | 'window' | 'roof' | 'towels';
/** Somebody at `a` who looks at `b`. */
const to = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);
const man = (unit: UnitId, at: Vec3, looksAt: Vec3): Man => ({ unit, at, yaw: to(at, looksAt) });

const POT = deck(-4, 15.4, -25.61);
/** Where the washing hangs, for the stocking. */
const LINE = deck(-5.4, 14.9, -25.61);
export const KETTLE = deck(-10.6, 160, -26.56);
/** The car that has paid. It is a real one: whoever wants it can have it. */
export const PAID: Vec3 = [2430, -29.9, -382];
export const PAID_YAW = -1.9;
const WINDOW: Vec3 = [2430.56, -30, -383.4];
/** The finished ones, on a spike on a crate. Further from the car than a hand on its door reaches. */
export const RECEIPTS: Vec3 = [2425.2, -29.8, -385];
export const HOSE: Vec3 = [2350.4, -28.34, -371.6];
/** The shield that is being washed leans here. */
export const SHIELD: Vec3 = [2352.6, -28.34, -368.2];
export const PHONES: Vec3 = [2438, -30.2, -423];
export const DRUM: Vec3 = [2484.4, -30.8, -423.4];
export const drillAt = (k: number): Vec3 => [2481.2, -30.79, -422.6 + k * 0.72];
export const WEDDING: Vec3 = [2582.4, -31.93, -429];
export const CANS: Vec3 = [2579.6, -31.93, -429.4];
export const CAR: Vec3 = [2718, -31.77, -385];
export const KEYS: Vec3 = [2714.6, -31.7, -382.6];
export const CAR_YAW = 0.06, WEDDING_YAW = 1.95;
/** The two cars of these that never drive again. Things hang on them, so the score draws them. */
export const parked: OwnCar[] = ([[CAR, CAR_YAW], [WEDDING, WEDDING_YAW]] as const).map(([at, yaw]) => ({ at, yaw, seed: 1, model: 'midsize00', staged: true }));
export const ROOF: Vec3 = [2736.4, -28.14, -448.4];
/** Doors of the west wing, and the trolley between them. */
export const DOORS: Vec3[] = [[2738.6, -31.97, -443.8], [2741, -31.96, -446], [2743.8, -31.9, -449.8], [2746.6, -31.8, -453.4]];
export const TROLLEY: Vec3 = [2744.4, -31.92, -446.2];

export const scenes: Record<Id, Scene> = {
  stocking: { id: 'stocking', at: POT, acts: ['line'], round: 32, shy: 26, then: 'flee', tool: POT, work: 0.4, after: 1.5,
    men: [man('porter', deck(-3, 16.2, -25.61), POT), man('levy', deck(-3.2, 13.9, -25.61), POT)] },
  kettle: { id: 'kettle', at: KETTLE, acts: ['line'], round: 45, shy: 4, then: 'flee', tool: KETTLE, work: 0.5, men: [] },
  receipt: { id: 'receipt', at: WINDOW, acts: ['strip', 'ines', 'batteries', 'fare', 'gate'], round: 36, shy: 22, then: 'flee', tool: RECEIPTS, work: 0.8,
    men: [man('levy', WINDOW, PAID), man('levy', [2426.4, -29.9, -381.2], PAID)] },
  wash: { id: 'wash', at: HOSE, acts: ['strip', 'ines', 'batteries', 'fare', 'gate'], round: 28, shy: 20, then: 'flee', tool: [2349, -28.34, -373.2], work: 0.6, after: 0.4,
    men: [man('looter', HOSE, SHIELD), man('looter', [2354.6, -28.34, -370.2], SHIELD)] },
  phones: { id: 'phones', at: PHONES, acts: ['strip', 'ines', 'batteries', 'fare', 'gate'], round: 40, shy: 24, then: 'flee', tool: PHONES, work: 0.8, after: 4,
    men: [man('levy', [2436.4, -30.19, -421.8], PHONES), man('penitent', [2439.4, -30.2, -421.4], PHONES), man('levy', [2438, -30.15, -420.6], PHONES)] },
  drill: { id: 'drill', at: [2480, -30.8, -422], acts: ['strip', 'ines', 'batteries', 'fare', 'gate'], round: 24, shy: 26, then: 'join', tool: DRUM, work: 0.6, after: 4,
    men: [...[-1, 0, 1, 2].map((k): Man => ({ unit: 'manAtArms', at: drillAt(k), yaw: Math.PI / 2 })), man('sergeant', [2478.4, -30.77, -424.6], drillAt(1))] },
  wedding: { id: 'wedding', at: WEDDING, acts: ['strip', 'ines', 'batteries', 'fare', 'gate', 'stall', 'out'], round: 40, shy: 5, then: 'flee', tool: CANS, work: 0.3, men: [] },
  window: { id: 'window', at: CAR, acts: ['out'], round: 28, shy: 24, then: 'join', tool: KEYS, work: 0.4, after: 0.5,
    men: [{ ...man('looter', [2716.9, -31.77, -385.2], CAR), hired: 'life/window/arm' }, man('looter', [2719.2, -31.77, -385.4], CAR)] },
  roof: { id: 'roof', at: ROOF, acts: ['out', 'motel'], round: 30, shy: 13, then: 'flee', tool: ROOF, work: 1.5, men: [] },
  towels: { id: 'towels', at: TROLLEY, acts: ['out', 'motel'], round: 60, shy: 22, then: 'flee', tool: TROLLEY, work: 0.6, men: [] },
};
const all = Object.values(scenes);
/** Seconds into the present round. `tick / 30` on both sides. */
export const turn = (id: Id, seconds: number) => (seconds + all.findIndex((s) => s.id === id) * 7) % scenes[id].round;

/** Seconds after which she leaves the last door. */
const HOME = 10.5;
/** Where the woman with the towels is, and what she does there: a quarter of the round for each door, the last few steps back to the trolley. */
export function towelsAt(seconds: number): { at: Vec3; from: Vec3; to: Vec3; does: 'walks' | 'knocks' | 'waits' | 'puts'; door: number; /** Towels that lie at the doors. */ given: number } {
  const t = turn('towels', seconds), door = Math.floor(t / 15), u = t % 15, from = door ? DOORS[door - 1] : TROLLEY, goal = DOORS[door], k = Math.min(1, u / 4);
  // And back from the last one. She was at the trolley again in one step, seven metres away.
  const last = door === DOORS.length - 1;
  if (last && u > HOME) { const b = (u - HOME) / (15 - HOME); return { at: [0, 1, 2].map((i) => goal[i] + (TROLLEY[i] - goal[i]) * b) as Vec3, from: goal, to: TROLLEY, does: 'walks', door, given: DOORS.length }; }
  return { at: [0, 1, 2].map((i) => from[i] + (goal[i] - from[i]) * k) as Vec3, from, to: goal, does: u < 4 ? 'walks' : u < (last ? 6 : 7) ? 'knocks' : u < (last ? 8 : 11) ? 'waits' : 'puts', door, given: door + (u < (last ? 8 : 11) ? 0 : 1) };
}

/** Men, car and things, before anybody is there. */
export const lifeSetup: Action[] = [
  ...all.flatMap((s) => s.men.map((m): Action => ({
    spawn: { unit: m.unit, at: m.at, group: m.hired ?? 'life/' + s.id, yaw: m.yaw, pose: s.then === 'join' ? 'guard' : 'work', wakes: 'hurt', fixed: true },
  }))),
  { vehicle: 'sedan', at: PAID, yaw: PAID_YAW, tag: 'paid' },
  { reward: 'heal', at: [2584, -31.9, -427.6] },
];
const SAYS: Record<Id, string> = { stocking: 'Tip the pot over', kettle: 'Drink the tea', receipt: 'Take a receipt', wash: 'Turn it up', phones: 'Take the phone', drill: 'Beat the drum', wedding: 'Rattle the cans', window: 'Press the key', roof: 'Take the flashlight', towels: 'Take a towel' };
/** At the height of a hand: what lies flat on the ground is behind the ground for the engine. */
export const lifeProps = all.map((s) => ({ id: 'life/' + s.id, at: [s.tool[0], s.tool[1] + 0.8, s.tool[2]] as Vec3, via: 'use' as const, radius: s.radius ?? 1.9, says: SAYS[s.id], work: s.work, actions: [] as Action[] }));
export const lifeClosed: Action[] = all.map((s) => ({ setProp: 'life/' + s.id, active: false }));

/** What one man of a scene does at `t` seconds of its round: an animation, and where he looks or stands if that is not where he was. */
type Does = { anim: number; look?: Vec3; at?: Vec3 };
function does(id: Id, k: number, t: number, used: number): Does {
  switch (id) {
    // He fishes a stocking out of the pot, looks round, hangs it back on the line, and serves.
    case 'stocking':
      if (k) return t > 26 ? { anim: A.kneel } : { anim: A.idle };
      if (t < 13) return { anim: A.operate };
      if (t < 16) return { anim: A.point };
      if (t < 18.5) return { anim: A.spot, look: deck(0, 30) };
      if (t < 25) return { anim: A.operate, at: deck(-4.9, 16.1, -25.61), look: LINE };
      return { anim: A.operate };
    // A page takes him 22 seconds. Then he tears it off, hands it in, takes it back because the date is wrong, and begins the next.
    case 'receipt':
      if (k) return { anim: t > 22 && t < 27 ? A.spot : A.idle };
      return { anim: t < 22 ? A.operate : t < 26 ? A.point : t < 31 ? A.idle : A.operate };
    // One washes, one holds the shield. The jet is stronger than he thinks, every time.
    case 'wash':
      if (k) return t < 16 ? { anim: A.brace } : t < 19 ? { anim: A.stagger } : { anim: t < 24 ? A.cheer : A.operate };
      return { anim: t < 19 ? A.operate : t < 24 ? A.cheer : A.idle };
    // It rings, and they kneel. It stops, and they whisper. One counts how many are left.
    case 'phones':
      if (used >= 0) return { anim: A.cower };
      return { anim: t < 14 ? (k === 1 ? A.pray : A.kneel) : t < 20 ? A.kneel : k === 2 && t < 30 ? A.point : A.idle };
    // The volley of the wall in three goes. One of them always opens too late, and the sergeant always sees it.
    case 'drill': {
      const u = t % 8;
      if (used >= 0) return { anim: k === 4 ? A.shout : A.idle, ...(k < 4 && { at: aside(k) }) };
      if (k === 4) return { anim: u < 0.8 ? A.shout : u > 3 && u < 5 ? A.point : A.idle };
      const late = k === 1 ? 1.1 : 0, away = u > 1 + late && u < 2.6 + late;
      return { anim: away ? A.idle : A.shieldWall, at: away && k % 2 ? aside(k) : drillAt(k - 1) };
    }
    // One has his sleeve in the window. The other has found the button for it.
    case 'window':
      if (k) return { anim: t > 10 && t < 20 ? A.cheer : A.operate };
      return { anim: used >= 0 || (t > 9 && t < 20) ? A.shove : A.operate };
    default: return { anim: A.idle };
  }
}
/** Half a step back behind the neighbour's shoulder, as on the bridge. */
const aside = (k: number): Vec3 => { const [x, y, z] = drillAt(k - 1); return [x + 0.75, y, z + 0.3]; };

const LEAVING = poses.indexOf('flee');
const key = (id: Id, what: string) => `life/${id}/${what}`;
export const over = (c: C, id: Id) => c.counters[key(id, 'spoiled')] !== undefined || c.counters[key(id, 'used')] !== undefined;
/** Those of a scene who are still in it. */
function* cast(c: C, s: Scene) {
  const a = host(c).s.army, codes = s.men.map((m) => a.groups.indexOf(m.hired ?? 'life/' + s.id));
  for (let i = 0, k = 0; i < a.view.count && k < s.men.length; i++) if (codes.includes(a.group[i]) && a.group[i] >= 0) yield { i, k: k++, up: a.hp[i] > 0, calm: !!a.view.pose[i] && a.view.pose[i] !== LEAVING && !!a.calm[i] };
}
/** Fog that hides people, made of steam. */
function steam(c: C, at: Vec3) {
  const { s } = host(c);
  if (s.smoke.length < 26) s.smoke.push({ soldier: 60000 + (s.serial++ % 5000), position: [at[0], at[1] + 1, at[2]], radius: 3.4, ticks: 330 });
}
const hear = (c: C, at: Vec3, metres: number) => lure(host(c), [...at], metres);

/** What a use changes, for the scene and for the fight after it. */
/** Metres a car horn carries at night: to the men at the stables and before the shop. */
/** As far as the men before the shop, wherever they have got to: 34 to 41 m. With 38 it was chance whether anybody heard a car sound its horn. */
const HORN = 45;
function use(c: C, s: Scene) {
  switch (s.id) {
    case 'stocking': steam(c, POT); break;
    case 'kettle': c.act({ give: 'heal', by: 'life/kettle', at: deck(-9.9, 160.6, -26.4) }); break;
    case 'wash': steam(c, SHIELD); steam(c, HOSE); break;
    case 'phones': c.act({ reward: 'phone', at: [PHONES[0], PHONES[1] + 0.5, PHONES[2]] }); break;
    // A horn and four lights: whoever is awake over there wants to see it, and the other one's sleeve is still in it.
    case 'window': hear(c, CAR, HORN); break;
    case 'towels': c.act({ give: 'heal', by: 'life/towels', at: [TROLLEY[0] + 0.9, TROLLEY[1] + 0.1, TROLLEY[2] + 0.6] }); break;
  }
}
/** What goes on having an effect. The men it is meant for may only turn up later: the engine lets nobody appear in plain view. */
function lasting(c: C) {
  // A shot is loud for one tick only, so this looks at every one of them, and costs nothing until somebody has used something.
  if (c.counters['life/receipt/used'] === undefined && c.counters['life/roof/used'] === undefined) return;
  const { army, acts } = host(c).s, of = (name: string) => acts.squads.filter((q) => army.groups[army.group[q.first]] === name && !q.awake);
  // Somebody with a receipt has paid. The men at the scale know what that means, until a shot falls.
  if (c.counters['life/receipt/used'] !== undefined && c.counters['life/receipt/void'] === undefined) {
    const loud = c.noise > 24 && reach(c, areas.clerk.center as Vec3) < 40;
    if (loud) mark(c, 'life/receipt/void');
    for (const q of of('clerk')) if (q.calm === loud) { q.calm = !loud; army.calm.fill(loud ? 0 : 1, q.first, q.first + q.count); }
  }
  // The light says "this way", and the patrol on the drive goes to where it points.
  if (c.counters['life/roof/used'] !== undefined && c.counters['life/roof/sent'] === undefined) for (const q of of('drive')) {
    // Off their round first, or the next step of it puts them back on it. And what they heard of the gate does not call them the other way.
    q.going = undefined; q.way = []; q.alert = 0;
    if (mark(c, 'life/roof/sent')) c.act({ group: 'drive', pose: 'flee' });
  }
}
/** What a shot, a truck or a fist changes. */
function spoil(c: C, s: Scene) {
  if (s.id === 'kettle') c.act({ blast: [KETTLE[0], KETTLE[1] + 0.3, KETTLE[2]], radius: 3.2, kind: 'propane', damage: 60 });
  if (s.id === 'wedding') hear(c, CANS, 18);
}
const leave = (c: C, s: Scene, how: 'flee' | 'join') => { if (s.men.length) c.act({ group: 'life/' + s.id, pose: how }); };

export function life(c: C) {
  gestures(c);
  lasting(c);
  const g = host(c), v = g.s.army.view, now = c.tick / 30;
  for (const s of all) {
    const prop = 'life/' + s.id, on = s.acts.includes(c.id ?? '') && !c.big, done = over(c, s.id), far = reach(c, s.at);
    const offered = on && (!done || (s.id === 'wedding' && c.counters[key(s.id, 'spoiled')] === undefined));
    // A completed use drops the switch. Read it before offering the string
    // again. Leaving an act also drops it, but sends no use signal.
    const pulled = s.id === 'wedding' && !c.prop(prop)?.active && g.events.some(e => e.type === 'mission' && e.phase === prop);
    if (c.prop(prop) && c.prop(prop)!.active !== offered) c.act({ setProp: prop, active: offered });
    const t = turn(s.id, now), used = since(c, key(s.id, 'used'));

    // The end of it: used up, or broken off.
    if (s.men.length && used >= (s.after ?? 1e9) && c.counters[key(s.id, 'spoiled')] === undefined && mark(c, key(s.id, 'left'))) leave(c, s, 'flee');
    if (s.id === 'window' && c.counters[key(s.id, 'spoiled')] !== undefined && since(c, key(s.id, 'spoiled')) > 7 && mark(c, key(s.id, 'loose'))) c.act({ group: 'life/window/arm', pose: 'join' });
    if (!on && !done) continue;
    const men = [...cast(c, s)];
    // Whoever had just turned his head to a noise is given his old place back by lure.ts, and would sit down again in the middle of running away.
    const spoiled = c.counters[key(s.id, 'spoiled')] !== undefined, gone = spoiled ? s.then : c.counters[key(s.id, 'left')] !== undefined ? 'flee' : null;
    if (gone) {
      for (const { i, up, calm } of men) if (up && calm && !(s.id === 'window' && !(spoiled && c.counters[key(s.id, 'loose')] !== undefined) && i === men[0].i)) {
        g.s.lures = g.s.lures.filter((l) => l.slot !== i);
        pose(g, i, gone);
      }
      if (s.id !== 'window') continue;
    }
    if (!done) {
      const loud = c.noise > 24 && far < s.shy, hurt = men.some((m) => !m.up || !m.calm);
      // The one on the roof lies down and gets up again. She does not come out a second time.
      if (s.id === 'roof') { if (loud && !(since(c, 'life/roof/ducks') < 15 && since(c, 'life/roof/ducks') >= 0)) { c.counters['life/roof/ducks'] = c.tick; c.act({ signal: 'life/roof/ducks' }); } }
      else if (loud || hurt || (s.id === 'receipt' && c.vehicle('paid')?.occupants.length)) {
        mark(c, key(s.id, 'spoiled')); c.act({ signal: key(s.id, 'spoiled') });
        spoil(c, s); leave(c, s, s.then);
        continue;
      }
    }
    if (c.used(prop) && !done) { mark(c, key(s.id, 'used')); c.act({ signal: key(s.id, 'used') }); use(c, s); }
    // The string can be pulled again, but the ones who have been fooled sit down first.
    if (pulled && offered && !(since(c, 'life/wedding/rattle') < 9 && since(c, 'life/wedding/rattle') >= 0)) { c.counters['life/wedding/rattle'] = c.tick; c.act({ signal: 'life/wedding/rattle' }); hear(c, CANS, 26); }

    // What happens in a round without anybody.
    if (!done && s.id === 'kettle' && Math.abs(t - 30) < 0.02) { c.act({ signal: 'life/kettle/whistles' }); hear(c, KETTLE, 24); }
    if (s.id === 'wedding' && offered && Math.abs(t - 33) < 0.02) hear(c, CANS, 9);
    if (s.id === 'roof' && c.tick % 15 === 0 && !(since(c, 'life/roof/warns') < 12 && since(c, 'life/roof/warns') >= 0)) {
      const a = g.s.army; let near = 0;
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] && Math.hypot(v.x[i] - ROOF[0], v.z[i] - ROOF[2]) < 55) near++;
      if (near > 2) { c.counters['life/roof/warns'] = c.tick; c.act({ signal: 'life/roof/warns' }); }
    }

    if (far > 90) continue;
    // Somebody stands beside them. They stop, look at him, wait, and then it is simply not finished yet.
    const guest = !done && men.length ? c.near(s.at, 5) : undefined, looked = since(c, key(s.id, 'looks'));
    if (guest && (looked < 0 || looked > 16)) c.counters[key(s.id, 'looks')] = c.tick;
    const stops = guest && looked >= 0 && looked < 2.4;
    for (const { i, k, up, calm } of men) {
      if (!up || !calm) continue;
      // He sits down in the wet road to write, and gets up to hand it in.
      if (s.id === 'receipt' && k === 0) {
        if ((t < 20 || t > 32) && !done) { gesture(g, i, 'write', { yaw: s.men[0].yaw }); continue; }
        if (!gesture(g, i, null)) continue;
      }
      const d = does(s.id, k, t, used), at = d.at ?? s.men[k].at, dx = at[0] - v.x[i], dz = at[2] - v.z[i], way = Math.hypot(dx, dz);
      if (stops && k !== 0) { v.anim[i] = A.idle; v.yaw[i] = to([v.x[i], 0, v.z[i]], guest.position); continue; }
      if (way > 0.04 && way < 4) {
        const step = Math.min(way, fit(s.id === 'drill' ? 2.2 : 1.2) / 30);
        v.x[i] += (dx / way) * step; v.z[i] += (dz / way) * step;
        if (s.id !== 'drill') { v.anim[i] = A.walk; v.phase[i] = (v.phase[i] + 0.033) % 1; v.yaw[i] = Math.atan2(-dx, -dz); continue; }
      }
      if (v.anim[i] !== d.anim) v.phase[i] = 0;
      v.anim[i] = d.anim;
      v.phase[i] = (v.phase[i] + 0.024) % 1;
      v.yaw[i] = d.look ? to([v.x[i], 0, v.z[i]], d.look) : s.men[k].yaw;
    }
  }
  if (!c.big && c.near(WINDOW, 9) && !over(c, 'receipt') && turn('receipt', now) > 23 && mark(c, 'said/receipt')) c.act(lines.receipt);
  if (!c.big && c.near(DRUM, 16) && !over(c, 'drill') && turn('drill', now) % 8 > 3 && mark(c, 'said/drill')) c.act(lines.drill);
}
