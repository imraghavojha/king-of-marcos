import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { anim as A, counter, unit as U } from './state.ts';
import { contact, DEAD, GONE, KNEE, LEGS, letGo, YIELD } from './body.ts';
import { stepTo, turnTo } from './lure.ts';
import { behindBy } from './space.ts';
import { hidden } from './director.ts';
import { bears } from './answers.ts';
import { TEAM, teamOf } from './manner.ts';
import { show, shownAs, type Gesture, type Gestured } from './gesture.ts';

// Fear and mercy. Now and then one of them has had enough and shows it: he begs, throws his weapon down and backs away,
// plays dead, or drags a wounded friend out of it. Never two such scenes at once, and more than a minute apart. Nobody
// is told what to do about it. Who lets him go sees him leave for good, and another who saw it leaves as well. Who
// shoots him has three more at his throat, and for some minutes nobody gives up any more.

export type Plea = 'beg' | 'drops' | 'dead' | 'helps';
export interface Mercy {
  /** Not before this tick does the next one lose heart. */
  next: number;
  /** Slot and id of the man, -1 for nobody, and of the friend he helps. */
  slot: number;
  id: number;
  friend: number;
  friendId: number;
  kind: Plea | '';
  since: number;
  /** He is on his way out. */
  leaves: number;
  to: Vec3;
}
export const noMercy = (): Mercy => ({ next: 1200, slot: -1, id: 0, friend: -1, friendId: 0, kind: '', since: 0, leaves: 0, to: [0, 0, 0] });

/** What a man of this contingent does when he has had enough. Lantern Brothers never have. */
const WAYS: readonly (readonly Plea[])[] = [
  ['beg', 'drops', 'dead', 'helps'],
  ['beg', 'dead', 'helps'],
  ['drops', 'dead'],
  ['drops', 'helps'],
  ['drops', 'helps', 'beg'],
  [],
  ['helps'],
];
const plain = new Set<number>([U.levy, U.manAtArms, U.spearman, U.crossbowman, U.longbowman]);
const soft = (g: Game, i: number) => {
  const a = g.s.army,
    b = a.view;
  return (
    a.hp[i] > 0 && plain.has(b.unit[i]) && !b.pose[i] && !b.engine[i] && !(b.flags[i] & 8) && !a.boss[i] && !a.band[i] && !a.calm[i] && !a.passive[i] &&
    !a.orders[i] && !a.deck[i] && !a.aboard[i] && !a.climb[i] && !a.thrown[i] && !a.herd[i] && !a.rage[i] && !(a.maimed[i] & GONE) && !bears(g, i)
  );
};
const sees = (g: Game, i: number, p: PlayerState) => {
  const b = g.s.army.view;
  return !g.world.covered(b.x[i], b.y[i] + 1.3, b.z[i], p.position[0], p.position[1] + 1.4, p.position[2]);
};
/** Those of his who can see him, nearest first. */
function witnesses(g: Game, i: number, far: number) {
  const a = g.s.army,
    b = a.view,
    out: { j: number; d: number }[] = [];
  for (let j = 0; j < b.count; j++) {
    if (j === i || j === g.s.mercy.friend || !(a.hp[j] > 0) || b.pose[j] || b.engine[j] || a.boss[j] || a.band[j] || a.maimed[j] & GONE) continue;
    const d = Math.hypot(b.x[j] - b.x[i], b.z[j] - b.z[i]);
    if (d < far && Math.abs(b.y[j] - b.y[i]) < 4 && !g.world.covered(b.x[i], b.y[i] + 1, b.z[i], b.x[j], b.y[j] + 1.5, b.z[j])) out.push({ j, d });
  }
  return out.sort((p, q) => p.d - q.d || p.j - q.j);
}
const tell = (g: Game, what: string, i: number) => {
  const b = g.s.army.view;
  counter(g.s, 'mercy/' + what);
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'mercy/' + what, at: [b.x[i], b.y[i], b.z[i]] });
};

/** What everybody sees of it: he throws it down, and both arms go up. It lies there when he has gone. */
function shows(g: Game, i: number, what: Gesture | '') {
  const v = g.s.army.view as Gestured,
    n = what ? shownAs(what) : 0;
  if ((v.gesture?.[i] ?? 0) !== n) show(g, i, n);
}
/** Ticks until his hands are up. */
const LETS_GO = 13;
/** And he says so, again and again. The number is his contingent. */
const pleads = (g: Game, i: number, t: number) => {
  if (t % 84 !== LETS_GO - 4) return;
  const b = g.s.army.view;
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'mercy/pleads/' + teamOf(g, i), at: [b.x[i], b.y[i], b.z[i]] });
};

function begin(g: Game, i: number, kind: Plea, friend = -1) {
  const s = g.s,
    a = s.army,
    b = a.view;
  Object.assign(s.mercy, { slot: i, id: b.id[i], kind, friend, friendId: friend < 0 ? 0 : b.id[friend], since: s.time, leaves: 0 });
  a.wind[i] = a.press[i] = a.cast[i] = a.hold[i] = a.coast[i] = a.panic[i] = a.special[i] = a.detour[i] = 0;
  a.paths.delete(i);
  if (kind === 'dead') {
    a.maimed[i] |= DEAD;
    contact(g, i, { what: 'dead', push: [a.vx[i], 0, a.vz[i]], ticks: 200 });
  } else if (kind !== 'helps') {
    a.maimed[i] |= YIELD;
    if (b.shield[i]) letGo(g, i, true, [0, 0, 0]);
    letGo(g, i, false, [0, 0, 0]);
    contact(g, i, { what: 'yield', push: [0, 0, 0], ticks: 200 });
  }
  tell(g, kind, i);
}
/** Out of it, to somewhere they are not. */
function away(g: Game, i: number): Vec3 | null {
  const b = g.s.army.view,
    w = g.world;
  let best: Vec3 | null = null,
    most = -Infinity;
  for (let n = 0; n < 16; n++) {
    const turn = (n * Math.PI) / 8;
    for (const far of [24, 14]) {
      const x = b.x[i] + Math.sin(turn) * far,
        z = b.z[i] + Math.cos(turn) * far,
        y = w.groundHeight(x, z, b.y[i] + 1.5);
      if (Math.abs(y - b.y[i]) > 3 || w.blocked(x, y, z, 0.3, 1.66)) continue;
      const near = Math.min(...g.s.players.map((p) => Math.hypot(p.position[0] - x, p.position[2] - z))),
        rank = Math.min(near, 40) + (hidden(g, x, y, z) ? 14 : 0) - (w.covered(b.x[i], b.y[i] + 1, b.z[i], x, y + 1, z) ? 9 : 0);
      if (rank > most) {
        most = rank;
        best = [x, y, z];
      }
    }
  }
  return best;
}
function look(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i];
    if (d > 30) return;
    if (d < 3 || !soft(g, i) || (b.look[i] + Math.floor(s.time / 10)) % 4) continue;
    const p = s.players[c.near[i]],
      ways = WAYS[teamOf(g, i)] ?? WAYS[0];
    if (p.health <= 0 || !ways.length || Math.abs(p.position[1] - b.y[i]) > 5) continue;
    const k = s.kit[c.near[i]],
      aimed = behindBy(p, b.x[i] - p.position[0], b.z[i] - p.position[2]) < -0.93 && p.vehicle === null && k.fireTick >= 0 && s.time - k.fireTick < 150,
      weak = a.hp[i] < a.max[i] * 0.5,
      done = a.morale[i] < 26 || a.panic[i] > 0;
    // A friend first: it is the only one of these that is not about himself.
    if (ways.includes('helps') && d > 7 && a.maimed[i] & KNEE && a.maimed[i] & LEGS) {
      const j = witnesses(g, i, 9).find((o) => soft(g, o.j) && teamOf(g, o.j) === teamOf(g, i) && !(a.maimed[o.j] & LEGS) && !a.cast[o.j])?.j ?? -1,
        to = j < 0 ? null : away(g, i);
      if (to) {
        begin(g, j, 'helps', i);
        s.mercy.to = to;
        a.wind[i] = a.hurl[i] = a.cast[i] = 0;
        return;
      }
    }
    if (ways.includes('dead') && weak && a.stun[i] > 0 && d > 6 && !(a.maimed[i] & KNEE)) return begin(g, i, 'dead');
    if (!aimed || !sees(g, i, p)) continue;
    if (ways.includes('beg') && d < 11 && (done || weak)) return begin(g, i, 'beg');
    if (ways.includes('drops') && d > 6 && d < 24 && done) return begin(g, i, 'drops');
  }
}
function over(g: Game, wait: number) {
  Object.assign(g.s.mercy, noMercy(), { next: g.s.time + wait });
}
/** After select(), once a tick. */
export function mercyTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    m = s.mercy;
  if (m.slot < 0) {
    if (s.time >= m.next && s.time % 10 === 0 && !s.weaponsLowered && !s.duel?.accepted) look(g);
    return;
  }
  const gone = (slot: number, id: number) => slot >= 0 && (!(a.hp[slot] > 0) || b.id[slot] !== id);
  for (const [slot, id] of [[m.slot, m.id], [m.friend, m.friendId]]) {
    if (!gone(slot, id)) continue;
    const e = g.events.find((x) => x.type === 'soldierDeath' && x.soldier === id);
    if (e?.type === 'soldierDeath' && (e.cause === 'bullet' || e.cause === 'melee')) {
      // They have seen what becomes of those who give up.
      witnesses(g, slot, 25).slice(0, 3).forEach(({ j }, n) => {
        a.rage[j] = 120 + n * 20;
        a.morale[j] = 90;
        a.panic[j] = a.hold[j] = 0;
      });
      tell(g, 'shot', slot);
      if (slot === m.slot && m.friend >= 0) a.maimed[m.friend] &= ~GONE;
      return over(g, 7200);
    }
    if (slot === m.slot) return over(g, 1500);
    // The friend did not live. He goes alone.
    m.friend = -1;
    m.leaves ||= s.time;
  }
  const i = m.slot;
  if (!m.leaves) return;
  // Out of sight he is out of the game.
  const all = [i, m.friend].filter((j) => j >= 0),
    late = s.time - m.leaves > 1200;
  if (!all.every((j) => hidden(g, b.x[j], b.y[j], b.z[j]))) {
    if (late) {
      // Nowhere to hide. He stays what he is, on his knees, and is no longer anybody's business.
      over(g, 1500);
    }
    return;
  }
  for (const j of all) g.runtime.retire(b.id[j]);
  counter(s, 'mercy/left');
  over(g, 1500 + (s.time % 900));
}
/** He has been let go. One or two of those who saw it think the same. */
function spared(g: Game, i: number) {
  const s = g.s,
    a = s.army;
  if (s.mercy.leaves) return;
  s.mercy.leaves = s.time;
  witnesses(g, i, 20).filter(({ j }) => soft(g, j) && a.morale[j] < 48 && teamOf(g, j) !== TEAM.lantern).slice(0, 1).forEach(({ j }) => {
    a.morale[j] = 3;
    a.panic[j] = 220;
    a.sourceX[j] = s.players[g.crowd.near[j]].position[0];
    a.sourceZ[j] = s.players[g.crowd.near[j]].position[2];
  });
  tell(g, 'spared', i);
}
/** What he does, tick by tick. True while he belongs to this file. */
export function merciful(g: Game, i: number, p: PlayerState, d: number): boolean {
  const s = g.s,
    a = s.army,
    b = a.view,
    m = s.mercy,
    t = s.time - m.since;
  if (m.slot !== i && m.friend !== i) {
    if (!(a.maimed[i] & YIELD)) return false;
    // Left over from a scene that is done: he stays on his knees.
    b.anim[i] = A.cower;
    shows(g, i, 'beg');
    return true;
  }
  a.panic[i] = a.wind[i] = a.cast[i] = a.sentry[i] = 0;
  const face = Math.atan2(b.x[i] - p.position[0], b.z[i] - p.position[2]),
    sight = behindBy(p, b.x[i] - p.position[0], b.z[i] - p.position[2]);
  if (m.kind === 'helps') {
    const j = m.friend;
    if (i === j) {
      // The wounded one waits for him, then leans on him.
      const h = m.slot,
        near = Math.hypot(b.x[h] - b.x[i], b.z[h] - b.z[i]);
      if (!m.leaves && near > 1.1) {
        b.anim[i] = A.kneel;
        return true;
      }
      a.maimed[i] = (a.maimed[i] & ~KNEE) | YIELD;
      const x = b.x[h] + Math.cos(b.yaw[h]) * 0.62,
        z = b.z[h] - Math.sin(b.yaw[h]) * 0.62;
      stepTo(g, i, [x, b.y[h], z], 1.7 / 30, 2);
      b.yaw[i] = b.yaw[h];
      b.anim[i] = A.walk;
      b.phase[i] = (b.phase[i] + 0.022) % 1;
      return true;
    }
    if (j >= 0 && !m.leaves) {
      const far = stepTo(g, i, [b.x[j], b.y[j], b.z[j]], 3.4 / 30, 2);
      b.anim[i] = A.run;
      b.phase[i] = (b.phase[i] + 0.05) % 1;
      if (far < 1.05) {
        a.maimed[i] |= YIELD;
        contact(g, i, { what: 'yield', push: [0, 0, 0] });
        spared(g, i);
      } else if (t > 330) {
        // He does not get there. Then not.
        over(g, 900);
        return false;
      }
      return true;
    }
    const left = stepTo(g, i, m.to, (j >= 0 ? 1.15 : 3) / 30, 2);
    b.anim[i] = left < 0.8 ? A.kneel : j >= 0 ? A.carry : A.walk;
    b.phase[i] = (b.phase[i] + 0.022) % 1;
    return true;
  }
  if (m.leaves) {
    shows(g, i, '');
    const left = stepTo(g, i, m.to, (a.maimed[i] & LEGS ? 1.6 : 3.8) / 30, 2);
    b.anim[i] = left < 0.8 ? A.cower : a.maimed[i] & LEGS ? A.walk : A.flee;
    b.phase[i] = (b.phase[i] + 0.05) % 1;
    return true;
  }
  const go = () => {
    const to = away(g, i);
    if (a.maimed[i] & DEAD) contact(g, i, { what: 'up', push: [0, 0, 0], ticks: 14 });
    a.maimed[i] = (a.maimed[i] & ~DEAD & ~KNEE) | YIELD;
    m.to = to ?? [b.x[i], b.y[i], b.z[i]];
    shows(g, i, '');
    spared(g, i);
    return true;
  };
  if (m.kind === 'dead') {
    b.anim[i] = A.knockdown;
    b.phase[i] = Math.min(1, t / 12);
    // Somebody stands over him: he can bear it for two seconds.
    if (d < 1.8 && t > 90) {
      a.maimed[i] = (a.maimed[i] & ~DEAD) | YIELD;
      contact(g, i, { what: 'up', push: [0, 0, 0], ticks: 14 });
      contact(g, i, { what: 'yield', push: [0, 0, 0] });
      letGo(g, i, false, [0, 0, 0]);
      m.kind = 'beg';
      m.since = s.time;
      return true;
    }
    return (t > 170 && (d > 13 || sight > 0.1)) || t > 600 ? go() : true;
  }
  turnTo(g, i, face, 0.25);
  pleads(g, i, t);
  if (t <= LETS_GO) {
    shows(g, i, 'letGo');
    b.anim[i] = A.idle;
    return true;
  }
  if (m.kind === 'drops') {
    // Backwards, his eyes on you and his hands empty.
    if (t < 95) {
      shows(g, i, 'handsUp');
      const yaw = b.yaw[i];
      stepTo(g, i, [b.x[i] * 2 - p.position[0], b.y[i], b.z[i] * 2 - p.position[2]], 1.3 / 30, 2);
      b.yaw[i] = yaw;
      b.anim[i] = A.walk;
      b.phase[i] = (b.phase[i] + 0.02) % 1;
      return true;
    }
    return go();
  }
  shows(g, i, 'beg');
  b.anim[i] = A.pray;
  b.phase[i] = (b.phase[i] + 0.008) % 1;
  // Four seconds before a gun are long. Sooner if you turn away or leave.
  return t > 130 || (t > 60 && (sight > 0.2 || d > 14)) ? go() : true;
}
