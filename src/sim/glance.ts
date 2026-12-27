import { dreads } from './dread.ts';
import type { Vec3 } from '../shared/types.ts';
import { stance } from './gesture.ts';
import type { Game } from './index.ts';
import { anim as A, counter, unit as U, type State } from './state.ts';

// A tower goes over, a roof comes in, a car blows up, and thirty metres away a man goes on polishing his helmet? Nobody does that.
// The nearest duck or jump aside, the others turn to it, one points, a sergeant shouts, one goes a few steps to see. A few seconds
// later everybody is back at what he did. Whoever fights only flinches, and only when it is close. At a death nerve.ts and ranks.ts
// have the word; here it is only for those whom neither of them reaches, such as a commander at his lectern.
//
// It is only seen. Nobody joins a fight, notices a player or spends the shared dice because of it: like the ranks it lies over
// whatever the mission does with them. leaveGlances() takes it off before anything moves them, takeGlances() puts it on again.
// Not for the groups in Mission.unmoved, who know the play.

type What = 'runs' | 'ducks' | 'jumps' | 'turns' | 'points' | 'shouts' | 'goes' | 'flinches';
interface Glance {
  id: number;
  slot: number;
  what: What;
  /** Ticks at which it reaches him, and at which he has seen enough. */
  from: number;
  to: number;
  /** Where it happened. */
  sx: number;
  sz: number;
  /** Close enough to go through him. */
  close: boolean;
  /** Up from where he sat, or with his hands empty. Otherwise only his shoulders turn, and he goes on with it. */
  free: boolean;
  /** How far beside his place he is, and where he wants to be. */
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  turn: number;
  /** It is still on its way, until this tick. He looks up at it. */
  until?: number;
  /** Where he stopped, if his mission was leading him somewhere. */
  stop?: [number, number];
  /** What was wanted of him in this tick, and what was made of it. Only between takeGlances and leaveGlances. */
  on?: { anim: number; phase: number; yaw: number; pose: number; gesture: number; shown: [anim: number, phase: number, yaw: number, pose: number] };
}
const of = (g: Game) => (g.s as State & { glances?: Glance[] }).glances;

const SPECTATES = 6,
  FLEES = 7,
  GUARD = 3,
  WALKS = 8,
  /** Metres: as far as anybody looks up, behind a wall or for something small, a man in a fight, and at a death. */
  REACH = 30,
  MUFFLED = 15,
  FIGHT = 10,
  DEATH = 12,
  /** It goes through whoever is closer than this, and closer than ASIDE he may jump. */
  CLOSE = 12,
  ASIDE = 6,
  /** At one blow, the nearest first. */
  MOST = 60,
  /** Kilograms from which on something is big, and the energy from which on a piece is heard. As in the lab. */
  BIG = 150,
  LOUD = 0.3,
  /** Longer than nerve.ts itself keeps anybody steady: he was told to. */
  HELD = 300,
  WALK = 1.3 / 30,
  JUMP = 3.6 / 30,
  RUN = 4.4 / 30;
const standing = new Set<number>([A.idle, A.brace, A.shieldWall, A.spot, A.point, A.cheer, A.walk]);

/** Own to the man and the moment, without the shared dice. */
function hash(id: number, salt: number) {
  let h = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(salt + 29, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What happened in this tick that everybody around must notice. */
function heard(g: Game) {
  const all: { at: Vec3; reach: number; death: boolean }[] = [];
  for (const e of g.events) {
    if (e.type === 'explosion' && e.kind !== 'firework') all.push({ at: e.position, reach: REACH, death: false });
    // Creaking is the warning. What counts is that it strikes or breaks.
    else if (e.type === 'heave' && (e.what === 'hit' || e.what === 'break') && e.energy >= LOUD) all.push({ at: e.position, reach: e.energy < 0.5 ? MUFFLED : REACH, death: false });
    else if (e.type === 'soldierDeath') all.push({ at: e.position, reach: DEATH, death: true });
    else if (e.type === 'collapse') {
      const w = g.world, base = w.panelBase(e.building);
      if (base === undefined) continue;
      let x = 0, z = 0, low = Infinity, mass = 0, n = 0;
      for (const id of e.panels) {
        const p = w.boxes[base + id]?.panel;
        if (!p || p.kind === 'window') continue;
        x += p.center[0]; z += p.center[2]; low = Math.min(low, p.center[1]); mass += p.mass; n++;
      }
      if (!n) continue;
      x /= n; z /= n;
      // Where it comes down, not where it hung.
      all.push({ at: [x, w.groundHeight(x, z, low), z], reach: mass < BIG ? MUFFLED : REACH, death: false });
    }
  }
  // Ten panels of one wall are one fright, and what kills somebody is louder than his death.
  all.sort((p, q) => +p.death - +q.death || q.reach - p.reach);
  return all.filter((e, n) => !all.slice(0, n).some((o) => Math.hypot(o.at[0] - e.at[0], o.at[2] - e.at[2]) < 8 && Math.abs(o.at[1] - e.at[1]) < 3));
}
export function unmoved(g: Game, i: number) {
  const { unmoved: list } = g.mission;
  if (!list) return false;
  const name = g.s.army.groups[g.s.army.group[i]] ?? '';
  return list.some((n) => (n.endsWith('*') ? name.startsWith(n.slice(0, -1)) : n === name));
}
/** Something else has him: a blow, a ladder, a fright of nerve.ts. */
function busy(g: Game, i: number) {
  const a = g.s.army, v = a.view;
  // Whom only his mission moves never gets over a stagger or a fright, because nobody counts them down for him: a commander at his lectern.
  const frozen = !!a.passive[i] && !v.pose[i];
  return dreads(g, i) || !(a.hp[i] > 0) || (!frozen && !!(a.startle[i] || a.flinch[i] || a.stun[i])) || !!(a.thrown[i] || a.dazed[i] || a.climb[i] || a.wind[i] || a.press[i] || a.special[i] || a.cast[i] || a.hold[i] || a.panic[i] || a.rage[i]) || v.pose[i] === FLEES || !!v.water[i];
}
/** In a fight, and not only standing there: the army leads him, and there is somebody to fight. */
function fights(g: Game, i: number) {
  const a = g.s.army, v = a.view;
  if (v.pose[i] || a.passive[i]) return false;
  const near = a.boss[i] ? 9 : 25;
  return (!a.boss[i] && !!a.alarm[i]) || g.s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < near);
}
type Laid = State & { ranks?: { list: { slot: number; what: string }[] }; shock?: { slot: number }[] };

/** Something big has happened at `at`. The simulation calls it for everything that falls, breaks or blows up; a mission may for what only it knows. */
export function glance(g: Game, at: Vec3, reach = REACH, death = false) {
  const s = g.s as Laid, a = s.army, v = a.view, w = g.world, [x, y, z] = at,
    list = ((g.s as State & { glances?: Glance[] }).glances ??= []),
    taken = new Set<number>([...(s.ranks?.list ?? []).filter((m) => m.what !== 'stands').map((m) => m.slot), ...(s.shock ?? []).map((m) => m.slot)]),
    near: { i: number; d: number }[] = [];
  for (let i = 0; i < v.count; i++) {
    const d = Math.hypot(v.x[i] - x, v.z[i] - z);
    if (d > reach || d < 0.3 || Math.abs(v.y[i] - y) > 8 || v.pose[i] === SPECTATES || v.engine[i] || v.flags[i] & 8 || v.unit[i] === U.dog || a.diver[i] === 2) continue;
    if (taken.has(i) || busy(g, i) || unmoved(g, i)) continue;
    // Frightened by nerve.ts a moment ago. That was enough.
    if (death && a.steady[i] > s.time && a.steady[i] < s.time + HELD) continue;
    near.push({ i, d });
  }
  if (!near.length) return;
  near.sort((p, q) => p.d - q.d || p.i - q.i);
  let begun = 0, points = 0, goes = 0, shouts = 0;
  for (const { i, d } of near) {
    if (begun >= MOST) break;
    const was = list.find((m) => m.slot === i && m.id === v.id[i]), h = hash(v.id[i], s.time), pose = v.pose[i], fighter = fights(g, i);
    // Still in the first moment of the last one.
    if (was && s.time < was.from + 24) continue;
    if (fighter && d > FIGHT) continue;
    // On his way somewhere, by himself. He goes on.
    if (!pose && !standing.has(v.anim[i])) continue;
    // Thrown on his back by his mission, by the very bang he would start at: he falls, and does not stand up for it.
    if (v.anim[i] === A.knockdown) continue;
    const hands = pose ? stance(g, i) : undefined;
    // Asleep, badly hurt, in the water, on somebody's shoulder, or two at one thing: they have enough to do.
    if (hands && (hands.bound || hands.from === 'lying' || hands.from === 'water')) continue;
    const covered = w.covered(x, y + 1, z, v.x[i], v.y[i] + 1.55, v.z[i]) && w.covered(x + ((v.x[i] - x) / d) * Math.min(1.5, d - 0.3), y + 1.5, z + ((v.z[i] - z) / d) * Math.min(1.5, d - 0.3), v.x[i], v.y[i] + 1.55, v.z[i]);
    if (covered && (d > MUFFLED || death || fighter || Math.abs(v.y[i] - y) > 3)) continue;
    const led = pose === WALKS || (pose > 0 && (v.anim[i] === A.walk || v.anim[i] === A.run || v.anim[i] === A.carry));
    // Who runs has a reason to, and does not stop for this.
    if (led && v.anim[i] === A.run) continue;
    const seated = pose === 1 || pose === 2,
      close = d < CLOSE && !covered,
      free = !!pose && (hands ? hands.from === 'feet' && !hands.full : !seated || close),
      dx = v.x[i] - x, dz = v.z[i] - z, rooted = a.steady[i] > s.time + HELD || a.boss[i] || a.aboard[i] || led || hands;
    let what: What = 'turns', tx = was?.x ?? 0, tz = was?.z ?? 0;
    if (fighter) what = 'flinches';
    else if (close && free && !rooted && d < ASIDE && h % 3 && lands(g, i, dx / d, dz / d, 0.85)) {
      what = 'jumps';
      tx += (dx / d) * 0.85;
      tz += (dz / d) * 0.85;
    } else if (close && (free || !pose) && d < CLOSE * 0.75 && !a.boss[i]) what = 'ducks';
    else if (!death && (free || !pose) && !led && !covered) {
      if (!shouts && v.unit[i] === U.sergeant) [what, shouts] = ['shouts', 1];
      else if (points < 2 && h % 3 === 0) [what, points] = ['points', points + 1];
      else if (!goes && free && !rooted && d > 5 && d < 18 && lands(g, i, -dx / d, -dz / d, 1.7)) {
        [what, goes] = ['goes', 1];
        tx -= (dx / d) * 1.7;
        tz -= (dz / d) * 1.7;
      }
    }
    const late = 3 + Math.round(d * 0.4) + (h % 9),
      m: Glance = {
        id: v.id[i], slot: i, what, from: s.time + late, to: s.time + late + (fighter ? 9 : what === 'goes' ? 88 : 34 + ((h >>> 6) % 40) + (close ? 12 : 0)), sx: x, sz: z, close, free,
        x: was?.x ?? 0, y: was?.y ?? 0, z: was?.z ?? 0, tx, tz, turn: was?.turn ?? 0,
      };
    if (was) list[list.indexOf(was)] = m;
    else list.push(m);
    begun++;
  }
  if (begun) counter(g.s, death ? 'glance/death' : 'glance/fall');
}

/**
 * For men with a pose: something is on its way down and strikes at tick `hit`. `out`: he stands under it, that way he gets clear of it, and so many metres it is.
 * Afterwards he goes back to his place, if it is still there. False: he has no eyes or no legs for it.
 */
export function looksUp(g: Game, i: number, at: Vec3, late: number, hit: number, points: boolean, out?: { x: number; z: number; far: number }) {
  const s = g.s as Laid, a = s.army, v = a.view, list = ((g.s as State & { glances?: Glance[] }).glances ??= []);
  if (!v.pose[i] || v.pose[i] === SPECTATES || busy(g, i) || (s.ranks?.list ?? []).some((m) => m.slot === i && m.what !== 'stands') || (s.shock ?? []).some((m) => m.slot === i)) return false;
  const hands = stance(g, i), was = list.find((m) => m.slot === i && m.id === v.id[i]);
  if (hands && (hands.bound || hands.from === 'water')) return false;
  const led = v.pose[i] === WALKS || v.anim[i] === A.walk || v.anim[i] === A.run || v.anim[i] === A.carry, runs = !!out && !a.boss[i] && !a.aboard[i];
  // Whoever is on his way goes on, unless it comes down on him.
  if (led && !runs) return false;
  if (hands?.from === 'lying' && !runs) return false;
  const m: Glance = {
    id: v.id[i], slot: i, what: runs ? 'runs' : points ? 'points' : 'turns', from: s.time + late, to: Math.max(hit + 30, s.time + late + 30) + (hash(v.id[i], hit) % 30), until: hit, sx: at[0], sz: at[2], close: false, free: true,
    x: was?.x ?? 0, y: was?.y ?? 0, z: was?.z ?? 0, tx: (was?.x ?? 0) + (runs ? out!.x * out!.far : 0), tz: (was?.z ?? 0) + (runs ? out!.z * out!.far : 0), turn: was?.turn ?? 0,
    // Asked while he is shown beside his place: what was made of him in the last tick still has to be taken off him.
    on: was?.on,
  };
  if (was) list[list.indexOf(was)] = m;
  else list.push(m);
  return true;
}

/** Before anything moves the men: back to where the mission has them. */
export function leaveGlances(g: Game) {
  const list = of(g);
  if (!list?.length) return;
  const a = g.s.army, v = a.view, hands = (v as { gesture?: Uint8Array }).gesture;
  (g.s as State & { glances?: Glance[] }).glances = list.filter((m) => {
    const i = m.slot, on = m.on;
    if (v.id[i] !== m.id) return false;
    if (!on) return a.hp[i] > 0;
    m.on = undefined;
    if (hands && on.gesture && !hands[i]) hands[i] = on.gesture;
    // Dead, thrown, or called by somebody else: he stays where he is seen.
    if (!(a.hp[i] > 0) || a.thrown[i] || v.pose[i] !== on.shown[3]) return false;
    v.x[i] -= m.x;
    v.y[i] -= m.y;
    v.z[i] -= m.z;
    // Whatever the army has made of him meanwhile counts.
    if (v.anim[i] === on.shown[0]) v.anim[i] = on.anim;
    if (v.phase[i] === on.shown[1]) v.phase[i] = on.phase;
    if (v.yaw[i] === on.shown[2]) v.yaw[i] = on.yaw;
    v.pose[i] = on.pose;
    return true;
  });
}
/** At the end of a tick, when everybody has said what he wants of them. */
export function takeGlances(g: Game) {
  if (g.events.length) for (const e of heard(g)) glance(g, e.at, e.reach, e.death);
  const list = of(g);
  if (list?.length) (g.s as State & { glances?: Glance[] }).glances = list.filter((m) => step(g, m));
}

/** One tick of one man. False: he is as the mission wants him, forget him. */
function step(g: Game, m: Glance): boolean {
  const s = g.s, a = s.army, v = a.view, i = m.slot, t = s.time - m.from, left = m.to - s.time, hands = (v as { gesture?: Uint8Array }).gesture;
  if (v.id[i] !== m.id || !(a.hp[i] > 0)) return false;
  if (busy(g, i)) {
    // Now it is serious. He starts from where he is seen.
    v.x[i] += m.x;
    v.y[i] += m.y;
    v.z[i] += m.z;
    return false;
  }
  if (t < 0 && !m.x && !m.z && !m.turn) return true;
  // The army has something for him to do: that comes first. He has not left his place.
  if (!v.pose[i] && m.what !== 'flinches' && (!standing.has(v.anim[i]) || v.anim[i] === A.walk || fights(g, i))) return false;
  const was = { anim: v.anim[i], phase: v.phase[i], yaw: v.yaw[i], pose: v.pose[i], gesture: hands?.[i] ?? 0 },
    X = v.x[i], Y = v.y[i], Z = v.z[i], led = was.anim === A.walk || was.anim === A.run || was.anim === A.carry,
    act = (anim: number, phase: number) => { v.anim[i] = anim; v.phase[i] = Math.max(0, Math.min(0.99, phase)); },
    towards = (x: number, z: number) => angle(Math.atan2(X + m.x - x, Z + m.z - z) - was.yaw);
  let want = 0, up = false;
  if (m.what === 'flinches') {
    if (t >= 9 || !standing.has(was.anim)) return false;
    act(A.flinch, t / 9);
  } else if (t < 0) want = m.turn;
  else if (left > 0) {
    // Only head and shoulders where his hands go on with something.
    const most = m.what === 'runs' ? Math.PI : m.free || !v.pose[i] ? (m.until ? 2.6 : 1.25) : 0.62;
    want = Math.max(-most, Math.min(most, towards(m.sx, m.sz)));
    if (led && m.what !== 'runs') {
      // He stops, and his line goes on without him.
      m.stop ??= [X + m.x, Z + m.z];
      const x = m.stop[0] - X, z = m.stop[1] - Z;
      if (Math.hypot(x, z) < 1.3) [m.x, m.z, m.tx, m.tz] = [x, z, 0, 0];
      else m.to = s.time;
    }
    if (m.free || !v.pose[i]) {
      up = true;
      if (m.close && t < 9) act(A.flinch, t / 9);
      // Whom his mission has cower or beg stays down: he does not brace for a second in between.
      else if (m.what === 'ducks') act(t < 20 + (m.id % 14) || was.anim === A.cower ? A.cower : A.brace, 0.5);
      else if (m.what === 'runs') {
        const x = X + m.tx, z = Z + m.tz;
        if (go(g, m, X, Y, Z, RUN)) { want = towards(x, z); v.anim[i] = A.flee; v.phase[i] = (s.time * 0.052 + m.id * 0.37) % 1; }
        else act(s.time < (m.until ?? 0) && Math.hypot(m.tx - m.x, m.tz - m.z) > 0.5 ? A.cower : A.brace, 0.5);
      }
      else if (m.what === 'points') act(t < 12 ? A.spot : A.point, 0.5);
      else if (m.what === 'shouts') act(t < 8 ? A.spot : A.shout, ((t - 8) % 23) / 23);
      else act(m.what === 'jumps' ? A.brace : A.spot, 0.5);
      if (m.what === 'jumps' && t < 14 && go(g, m, X, Y, Z, JUMP)) act(A.stagger, t / 14);
      if (m.what === 'goes' && t > 20 && go(g, m, X, Y, Z, WALK)) stride(g, m);
    }
  } else {
    // Back to his place, and to what he did.
    m.tx = m.tz = 0;
    const off = Math.hypot(m.x, m.z);
    if (off > 0.04) {
      if (led) {
        // A little faster than his line, until he has it again.
        const k = Math.max(0, 1 - 0.032 / off);
        m.x *= k;
        m.z *= k;
      } else if (go(g, m, X, Y, Z, WALK)) {
        up = true;
        want = angle(Math.atan2(X + m.x - X, Z + m.z - Z) - was.yaw);
        stride(g, m);
      } else if (left < -200) {
        v.x[i] = X + m.x;
        v.y[i] = Y + m.y;
        v.z[i] = Z + m.z;
        return false;
      }
    } else m.x = m.y = m.z = 0;
    if (!m.x && !m.z && Math.abs(m.turn) < 0.04) return false;
  }
  m.turn = angle(m.turn + angle(want - m.turn) * 0.22);
  if (m.x || m.z) {
    const y = g.world.groundHeight(X + m.x, Z + m.z, Y + m.y + 0.42) - Y;
    // The floor has gone from under him. He falls from where he is seen, as everybody falls: here he was on the floor below at once.
    if (y < m.y - 0.6) {
      v.x[i] = X + m.x;
      v.y[i] = Y + m.y;
      v.z[i] = Z + m.z;
      return false;
    }
    m.y = y;
  }
  v.x[i] = X + m.x;
  v.y[i] = Y + m.y;
  v.z[i] = Z + m.z;
  v.yaw[i] = angle(was.yaw + m.turn);
  if (up && was.pose && was.pose !== WALKS) {
    v.pose[i] = GUARD;
    if (hands) hands[i] = 0;
  }
  m.on = { ...was, shown: [v.anim[i], v.phase[i], v.yaw[i], v.pose[i]] };
  return true;
}
function stride(g: Game, m: Glance) {
  const v = g.s.army.view;
  v.anim[m.slot] = A.walk;
  v.phase[m.slot] = (g.s.time * 0.036 + m.id * 0.37) % 1;
}
function lands(g: Game, i: number, dx: number, dz: number, far: number) {
  const v = g.s.army.view;
  for (let n = 0.3; n <= far + 0.3; n += 0.2) if (!clear(g, i, v.x[i] + dx * n, v.y[i], v.z[i] + dz * n)) return false;
  return true;
}
/** A floor at the same height, no wall, and nobody he would step on. */
function clear(g: Game, i: number, x: number, y: number, z: number) {
  const { world: w, s } = g, v = s.army.view, h = w.groundHeight(x, z, y + 0.42);
  if (Math.abs(h - y) > 0.3 || w.blocked(x, h + 0.05, z, 0.28, 1.6)) return false;
  for (let j = 0; j < v.count; j++) {
    if (j === i || !(s.army.hp[j] > 0) || Math.abs(v.y[j] - y) > 1) continue;
    const d = Math.hypot(v.x[j] - x, v.z[j] - z);
    // Whoever stands too close already may go away from him, not nearer.
    if (d < 0.42 && d < Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i])) return false;
  }
  return s.players.every((p) => Math.hypot(p.position[0] - x, p.position[2] - z) > 0.55 || Math.abs(p.position[1] - y) > 1.5);
}
/** One step towards where he wants to be. False when he is there or cannot. */
function go(g: Game, m: Glance, X: number, Y: number, Z: number, pace: number) {
  const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz);
  if (d < 0.04) {
    [m.x, m.z] = [m.tx, m.tz];
    return false;
  }
  const k = Math.min(1, pace / d), x = X + m.x + dx * k, z = Z + m.z + dz * k;
  if (!clear(g, m.slot, x, Y + m.y, z)) return false;
  m.x += dx * k;
  m.z += dz * k;
  return true;
}
