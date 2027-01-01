import { gait } from '../shared/gait.ts';
import { crept } from '../shared/stride.ts';
import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { anim as A, unit as U, counter } from './state.ts';
import { Ways } from './navigation.ts';
import { gather } from './legs.ts';
import { inHand } from './hand.ts';
import { offSeat } from './stage-set.ts';
import { shutOn } from './tread.ts';
import { finely } from './fine.ts';

// Something breaks in the dark. Whoever has not noticed anybody turns his head, one or two of a squad go
// and look, find nothing, and walk back the way they came. Nobody wakes from it: a noise alone is no fight.
// Until he is back in his place such a man belongs to this file. If anything else wakes him he leaves it at once.
//
// A bottle is thrown so that somebody can creep past meanwhile, and he creeps at 1.5 m/s now and not at 2.65. So a noise keeps a man
// as much longer: he goes there and back with care, looks down at the pieces for longer, looks round, down again and round again, and
// stops half way home to look back once more. Whoever thinks he has seen somebody (`stare`) goes as he always did.

const SPECTATOR = 6,
  FLEEING = 7,
  WALKING = 8,
  GUARD = 3,
  PACE = 1.5 / 30,
  /** The room he asks for at the end of a step, and until he has it he is still getting up. */
  BODY = 0.28,
  /** Metres over the floor at which he looks for what stands in his way: the seat of a chair, and the top of a table. */
  LOOKS = [0.45, 0.72],
  /** Metres to a seat from which on he is sitting down. */
  NEAR = 1.35,
  /** So many metres of the straight way must have room for him, or he takes the way round. With one metre he walked into the dead end between two chairs, turned, and walked into it again. */
  AHEAD = 6,
  /** Metres to the thing at his shoulder up to which the fine net, two and a half metres wide, still shows the place behind it. */
  PAST = 1.6,
  LOOK = 150,
  /** Of that he looks down at the pieces for so long, and once left and right takes him ROUND. */
  DOWN = 40,
  ROUND = 114,
  /** Half way home he stops and looks back once more. */
  AGAIN = 75,
  /** A man who has not arrived after this many ticks looks from where he stands. */
  PATIENCE = 420;

/** What is left of his pace after a noise. 1 without the new gait. */
const care = (l: Lured) => (l.noise ? crept(1) : 1);
const down = (l: Lured) => Math.round(DOWN / care(l));
const look = (l: Lured) => (l.noise && gait.on ? down(l) + 2 * ROUND + DOWN : LOOK);

export interface Lured {
  slot: number;
  id: number;
  stage: 'hear' | 'stare' | 'go' | 'look' | 'back';
  /** When this stage ends. */
  until: number;
  goes: boolean;
  to: Vec3;
  /** How close he goes. The second man stops a step behind the first. */
  near: number;
  /** The way he came: x, y, z of every half metre. */
  trail: number[];
  home: { yaw: number; pose: number; anim: number };
  /** Something broke or rang, and he has not seen anybody. */
  noise?: boolean;
  /** How much of his way is left when he looks back once more. 0: he has done so. */
  again?: number;
}

function temper(g: Game, i: number) {
  let h = Math.imul(g.s.army.view.look[i] + 1, 0x9e3779b1) ^ Math.imul(i + 7, 0x85ebca6b) ^ Math.imul(g.s.time, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Has he not noticed that there is anybody? */
function unaware(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    pose = b.pose[i];
  if (!a.hp[i] || b.engine[i] || a.boss[i] || a.deck[i] || a.diver[i] === 2 || b.flags[i] & 8 || b.unit[i] === U.dog) return false;
  if (a.herd[i] || a.startle[i] || a.flinch[i] || pose === SPECTATOR || pose === FLEEING) return false;
  return pose > 0 || a.passive[i] > 0;
}

/** A noise that means nothing yet. */
export function lure(g: Game, at: Vec3, reach: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    heard: { i: number; d: number }[] = [];
  for (let i = 0; i < b.count; i++) {
    const d = Math.hypot(b.x[i] - at[0], b.z[i] - at[2]);
    if (d < reach && Math.abs(b.y[i] - at[1]) < 4 && unaware(g, i)) heard.push({ i, d });
  }
  heard.sort((p, q) => p.d - q.d || p.i - q.i);
  const sent = new Map<number, number>();
  for (const { i } of heard) {
    const group = a.group[i],
      before = sent.get(group) ?? 0,
      company = heard.reduce((n, h) => n + (a.group[h.i] === group ? 1 : 0), 0),
      goes = !a.calm[i] && before < (company > 3 ? 2 : 1);
    if (goes) sent.set(group, before + 1);
    const old = s.lures.find((l) => l.slot === i),
      delay = 9 + (temper(g, i) % 16);
    const l: Lured = {
      slot: i,
      id: b.id[i],
      stage: 'hear',
      until: s.time + delay,
      goes,
      to: [...at],
      near: before ? 2.4 : 1.1,
      // Called away a second time he still knows the way home.
      trail: old?.trail ?? [b.x[i], b.y[i], b.z[i]],
      home: old?.home ?? { yaw: b.yaw[i], pose: b.pose[i], anim: b.anim[i] },
      noise: true,
    };
    if (old) s.lures[s.lures.indexOf(old)] = l;
    else s.lures.push(l);
    g.events.push({ type: 'heard', soldier: b.id[i], position: [...at], goes, ticks: delay });
    counter(s, goes ? 'lure/goes' : 'lure/turns');
  }
}

/** He thinks he has seen somebody there. `goes`: he walks over. `calls`: he stops where he is and shouts. */
export function stare(g: Game, i: number, at: Vec3, goes: boolean, calls = false) {
  const s = g.s,
    b = s.army.view;
  if (!unaware(g, i)) return;
  // Two of a troop go, and no more than eight in all. The others keep their places and watch them.
  if (goes) {
    let same = 0,
      all = 0;
    for (const o of s.lures)
      if (o.goes && o.slot !== i) {
        all++;
        if (s.army.group[o.slot] === s.army.group[i]) same++;
      }
    goes = same < 2 && all < 8;
  }
  let l = s.lures.find((o) => o.slot === i);
  if (!l) {
    l = {
      slot: i,
      id: b.id[i],
      stage: 'hear',
      until: s.time + 3 + (temper(g, i) % 7),
      goes,
      to: [...at],
      near: 5,
      trail: [b.x[i], b.y[i], b.z[i]],
      home: { yaw: b.yaw[i], pose: b.pose[i], anim: b.anim[i] },
    };
    s.lures.push(l);
  } else {
    l.to = [...at];
    delete l.noise;
    if (goes && (l.stage === 'stare' || l.stage === 'back')) {
      l.stage = 'stare';
      l.until = s.time + 8;
    }
    l.goes ||= goes;
  }
  if (calls) {
    l.stage = 'look';
    l.until = s.time + 75;
    b.pose[i] = GUARD;
    b.anim[i] = A.cheer;
    b.phase[i] = 0;
  }
}

/** They belong to the crowd, which is a new one after every checkpoint. A way from before it leads over ground that is not there any more. */
const flows = new WeakMap<object, Ways>();
// Up to 98 degrees and not 82: in a dent between a round trunk and a neighbour the way along the bark is a little backwards, and whoever did not try it stood there for ever.
const tangent = Array.from({ length: 12 }, (_, i) => {
  const a = ((i % 2 ? 1 : -1) * (1 + (i >> 1)) * Math.PI) / 11;
  return [Math.cos(a), Math.sin(a)];
});
/**
 * One step towards a place, round corners and other men. Returns the metres still to go in a straight line.
 * `lane` picks one of four remembered ways, so that two places at once do not make each other start again.
 */
export function stepTo(g: Game, i: number, to: Vec3, pace: number, lane: number) {
  const b = g.s.army.view,
    w = g.world,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i];
  let dx = to[0] - x,
    dz = to[2] - z;
  const far = Math.hypot(dx, dz), n = g.s.counters, key = 'step/' + b.id[i];
  const forget = () => { for (const name of ['/x', '/z', '/no']) if (n[key + name] !== undefined) delete n[key + name]; return undefined; };
  // At the height of a seat and of a table, and with his shoulders. At half a metre he saw over every chair, and past the next one he saw the place he wanted and had
  // no room to get there: one step to the left of it, one to the right, and so for ever.
  const hides = (w.boxes.length || w.lot) && (Math.abs(to[1] - y) > 0.9 || LOOKS.some((h) => w.covered(x, y + h, z, to[0], to[1] + h, to[2]))),
    shut = (w.boxes.length || w.lot) && !hides ? shutOn(g, [x, y, z], to, Math.min(AHEAD, far - 0.3), BODY) : undefined;
  if (hides || shut !== undefined) {
    let own = flows.get(g.crowd);
    if (!own) flows.set(g.crowd, (own = new Ways(4)));
    const f = own.flows[lane & 3], { land } = g;
    let at: [number, number] | undefined = n[key + '/x'] === undefined ? undefined : [n[key + '/x'], n[key + '/z']];
    if (at && (Math.hypot(at[0] - x, at[1] - z) < 0.12 || shutOn(g, [x, y, z], [at[0], y, at[1]], Infinity, BODY) !== undefined)) at = forget();
    f.update(w, ...to);
    // He sees the place, and only his shoulder would catch on something just ahead: past that one thing, and on, if the map knows no such gap and sends him
    // a long way round. Two men in 14 stood in a door that lies aslant between its squares, and were led back into the room.
    const mine = land && shut !== undefined ? land.at(x, y, z, 0.91) : -1;
    if (land && !at && !(mine >= 0 && f.cost[mine] >= 0 && f.cost[mine] < far * 1.5 + 2) && shut !== undefined && shut < PAST && far > NEAR && !(n[key + '/no'] > g.s.time) && !w.blocked(x, w.groundHeight(x, z, y + 0.2), z, BODY, 1.6)) at = finely(g, [x, y, z], BODY, (X, _, Z) => {
      const on = ((X - x) * (to[0] - x) + (Z - z) * (to[2] - z)) / far, off = Math.abs((X - x) * (to[2] - z) - (Z - z) * (to[0] - x)) / far;
      return on > shut + 0.5 && off < 0.3 ? Math.abs(X - to[0]) + Math.abs(Z - to[2]) : undefined;
    });
    const j = f.next(x, z, w, y);
    if (j >= 0) {
      dx = f.tx(j) - x;
      dz = f.tz(j) - z;
    }
    // No square of the map beside him, or no room on the way to it: between chairs. Then once on the finer net, and to the place it names.
    if (land && far > NEAR && (at || (!w.blocked(x, w.groundHeight(x, z, y + 0.2), z, BODY, 1.6) && (j < 0 || shutOn(g, [x, y, z], [x + dx, y, z + dz], Infinity, BODY) !== undefined)))) {
      if (!at && !(n[key + '/no'] > g.s.time)) at = finely(g, [x, y, z], BODY, (X, Y, Z) => {
        if (Math.hypot(X - to[0], Z - to[2]) < 0.3) return Math.abs(X - to[0]) + Math.abs(Z - to[2]);
        const k = land.at(X, Y, Z, 0.91);
        return k >= 0 && f.cost[k] >= 0 && Math.hypot(land.x[k] - X, land.z[k] - Z) < 0.36 ? f.cost[k] + Math.abs(land.x[k] - X) + Math.abs(land.z[k] - Z) : undefined;
      });
      if (at) {
        [n[key + '/x'], n[key + '/z']] = at;
        dx = at[0] - x;
        dz = at[1] - z;
      } else if (!(n[key + '/no'] > g.s.time)) n[key + '/no'] = g.s.time + 30;
    }
  } else forget();
  // Up from a chair first: it has a body, and in there every step is shut.
  // Not when he is about to sit down. Somewhere else in the room his goal may well be under a table.
  const up = far < NEAR && w.inThing(to[0], y + 0.1, to[2]) ? undefined : offSeat(g, [x, y, z], dx, dz, pace * 30, BODY, n[key + '/no'] > g.s.time);
  if (up) {
    [b.x[i], b.y[i], b.z[i]] = up;
    turnTo(g, i, Math.atan2(x - up[0], z - up[2]), 0.22);
    return far;
  }
  const step = Math.min(1, gather(g, i, dx, dz, pace * 30, far) / 30 / Math.max(0.001, Math.hypot(dx, dz)));
  for (let k = -1; k < tangent.length; k++) {
    const c = k < 0 ? 1 : tangent[k][0],
      s = k < 0 ? 0 : tangent[k][1],
      X = x + (dx * c - dz * s) * step,
      Z = z + (dx * s + dz * c) * step,
      Y = w.groundHeight(X, Z, y + 0.42);
    if (Math.abs(Y - y) > 0.55 || w.blocked(X, Y, Z, BODY, 1.6) || !roomFor(g, i, X, Z)) continue;
    b.x[i] = X;
    b.y[i] = Y;
    b.z[i] = Z;
    turnTo(g, i, Math.atan2(x - X, z - Z), 0.22);
    return far;
  }
  return far;
}
/** Nobody walks into somebody else. Two who overlap already may part. */
function roomFor(g: Game, i: number, X: number, Z: number) {
  const a = g.s.army,
    b = a.view;
  for (let j = 0; j < b.count; j++) {
    if (j === i || !a.hp[j] || Math.abs(b.y[j] - b.y[i]) > 1.2) continue;
    const d = (b.x[j] - X) ** 2 + (b.z[j] - Z) ** 2;
    if (d < 0.36 && d < (b.x[j] - b.x[i]) ** 2 + (b.z[j] - b.z[i]) ** 2) return false;
  }
  return true;
}
export function turnTo(g: Game, i: number, yaw: number, share: number) {
  const b = g.s.army.view,
    turn = Math.atan2(Math.sin(yaw - b.yaw[i]), Math.cos(yaw - b.yaw[i]));
  b.yaw[i] += turn * share;
}

/** Before the army moves. */
export function lureTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view;
  for (let n = 0; n < s.lures.length; n++) {
    const l = s.lures[n],
      i = l.slot;
    // Dead, woken, or somebody else by now. Or he runs for his life: then no noise from before stops him after two steps and brings him back.
    if (!a.hp[i] || b.id[i] !== l.id || b.pose[i] === FLEEING || (l.stage !== 'hear' && !b.pose[i]) || a.thrown[i] || a.dazed[i]) {
      s.lures.splice(n--, 1);
      continue;
    }
    // The mission is walking him. He hears it all the same, for a mission may let him go for a noise. If it still walks him when he would turn round, it does not.
    if (inHand(g, i) && (l.stage !== 'hear' || s.time >= l.until)) {
      s.lures.splice(n--, 1);
      continue;
    }
    // Something worse. If it does not wake him, he goes back to his friends.
    if (a.startle[i] || a.flinch[i]) {
      l.stage = 'back';
      continue;
    }
    // His squad waits for him.
    // Unless they have been called to a fight. Then a noise is nothing, and they would stand there for good.
    const own = s.acts.squads.find((q) => i >= q.first && i < q.first + q.count);
    if (own?.going === 'march') {
      s.lures.splice(n--, 1);
      continue;
    }
    if (own) own.pause = Math.max(own.pause, s.time + 30);
    const facing = Math.atan2(b.x[i] - l.to[0], b.z[i] - l.to[2]),
      over = s.time >= l.until;
    if (l.stage === 'hear') {
      if (!over) continue;
      b.pose[i] = GUARD;
      a.passive[i] = 1;
      b.anim[i] = A.brace;
      l.stage = 'stare';
      l.until = s.time + (l.goes ? 24 : 100 + (temper(g, i) % 60));
    } else if (l.stage === 'stare') {
      turnTo(g, i, facing, 0.25);
      if (!over) continue;
      if (l.goes) {
        b.pose[i] = WALKING;
        l.stage = 'go';
        l.until = s.time + Math.round(PATIENCE / care(l));
      } else {
        l.stage = 'back';
      }
    } else if (l.stage === 'go') {
      const x = b.x[i],
        z = b.z[i],
        far = stepTo(g, i, l.to, PACE * care(l), n);
      b.anim[i] = A.walk;
      b.phase[i] = (b.phase[i] + 0.025 * care(l)) % 1;
      const t = l.trail.length - 3;
      if (Math.hypot(b.x[i] - l.trail[t], b.z[i] - l.trail[t + 2]) > 0.5) l.trail.push(b.x[i], b.y[i], b.z[i]);
      if (far > l.near && !over && Math.hypot(b.x[i] - x, b.z[i] - z) > 0.004) continue;
      l.stage = 'look';
      l.until = s.time + look(l);
      b.pose[i] = GUARD;
      b.anim[i] = A.brace;
      if (far <= l.near + 0.1) counter(s, 'lure/there');
    } else if (l.stage === 'look') {
      // Down at the pieces first, then left and right into the dark.
      const left = l.until - s.time;
      let past = l.again === undefined ? look(l) - down(l) - left : ((AGAIN - left) * ROUND) / AGAIN;
      // Between the first time round and the second he looks down once more.
      if (past > ROUND) past = Math.max(ROUND, past - DOWN);
      turnTo(g, i, facing + (past > 0 ? Math.sin(past * 0.055) * 1.2 : 0), 0.12);
      if (over) {
        l.stage = 'back';
        if (l.noise && gait.on) l.again ??= l.trail.length > 12 ? l.trail.length >> 1 : 0;
        b.pose[i] = WALKING;
      }
    } else if (gait.on && !l.goes && Math.hypot(b.x[i] - l.trail[0], b.z[i] - l.trail[2]) > 2) {
      // He has only pricked up his ears, and is two metres away: the mission is leading him somewhere. It would pull him one way and this the other.
      s.lures.splice(n--, 1);
    } else {
      const t = l.trail.length - 3;
      if (l.again && t <= l.again) {
        l.stage = 'look';
        l.until = s.time + AGAIN;
        l.again = 0;
        b.pose[i] = GUARD;
        b.anim[i] = A.brace;
        continue;
      }
      // Pushed half a step aside in a crowd, he stays there. Only a man who has been away walks home.
      if (t > 0 || Math.hypot(b.x[i] - l.trail[0], b.z[i] - l.trail[2]) > (l.goes ? 0.08 : 0.8)) {
        const to: Vec3 = [l.trail[t], l.trail[t + 1], l.trail[t + 2]],
          x = b.x[i],
          z = b.z[i],
          far = stepTo(g, i, to, PACE * care(l), n);
        b.pose[i] = WALKING;
        b.anim[i] = A.walk;
        b.phase[i] = (b.phase[i] + 0.025 * care(l)) % 1;
        // Somebody stands in his way, or the floor has gone. Here is as good as there.
        const stuck = far > 0.3 && Math.hypot(b.x[i] - x, b.z[i] - z) < 0.004;
        if (stuck) l.near++;
        if (t > 0 && (far < 0.4 || stuck)) l.trail.length = t;
        if (!stuck || l.near < 60) continue;
      }
      turnTo(g, i, l.home.yaw, 0.18);
      b.pose[i] = GUARD;
      b.anim[i] = l.home.anim === A.walk ? A.idle : l.home.anim;
      if (Math.abs(Math.sin((l.home.yaw - b.yaw[i]) / 2)) > 0.03) continue;
      b.yaw[i] = l.home.yaw;
      b.pose[i] = l.home.pose;
      b.anim[i] = l.home.anim;
      counter(s, 'lure/home');
      s.lures.splice(n--, 1);
    }
  }
}
