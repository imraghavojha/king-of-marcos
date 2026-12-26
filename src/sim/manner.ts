import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { anim as A, counter, unit as U } from './state.ts';
import { HOLD, hold, shelter } from './nerve.ts';
import { mayHurl } from './slabs.ts';
import { behindBy } from './space.ts';
import { bears } from './answers.ts';

// Each contingent has a way of fighting of its own. What they do, in words: MANNERS.md.
// It comes before the rules for a few men (squad.ts) and for a crowd (front.ts), and only decides where
// those stand who have not been called out to strike.

export const TEAM = { none: 0, pilgrims: 1, redBoar: 2, orsola: 3, guild: 4, lantern: 5, household: 6 } as const;
/** How many may be out there to strike, more or less than usual. */
const CALLED = [0, 3, -2, 2, -1, -2, 2],
  /** From how near. Further away everybody still does what his contingent does. */
  FROM = [99, 9, 13, 16, 12, 10, 7.5];
export const calledFrom = (g: Game, i: number) => (mannered(g, i) ? FROM[teamOf(g, i)] : 99);
/** Below this he loses his nerve. Lantern Brothers never do. */
export const nerveless = (g: Game, i: number) => (mannered(g, i) ? [16, 25, 12, 14, 16, -1e9, 8][teamOf(g, i)] : teamOf(g, i) === 1 ? 25 : 16);

export interface Host {
  /** When they first saw him. */
  first: number;
  /** Most of them that were ever here, how many are here now, and when they were last seen at all. */
  peak: number;
  now: number;
  last: number;
  /** Tick at which half were down. */
  half: number;
  /** Household: how far the line is from him, and where it stands. */
  line: number;
  base: number;
}
const plain = new Set<number>([U.levy, U.manAtArms, U.spearman, U.sergeant, U.knight]);
export const teamOf = (g: Game, i: number) => g.s.army.view.flags[i] >> 5;
/** Does his contingent decide what he does? */
export function mannered(g: Game, i: number) {
  const a = g.s.army,
    b = a.view;
  return teamOf(g, i) > 0 && plain.has(b.unit[i]) && !a.band[i] && !a.apart[i] && !a.skyward[i] && !a.boss[i] && !b.engine[i] && !a.deck[i] && !(b.flags[i] & 8) && !a.orders[i] && !bears(g, i);
}
export const hostOf = (g: Game, k: number, team: number): Host | undefined => g.s.hosts[g.s.players[k].id * 8 + team];
const most = new Uint8Array(4),
  seen = new Uint16Array(4 * 8);
/** The contingent most of those around this player belong to, or 0. */
export const against = (k: number) => most[k];
/** Do these throw smoke at somebody who shoots from one spot? */
export const smokes = (k: number) => !most[k] || most[k] === TEAM.redBoar || most[k] === TEAM.guild;
export const called = (k: number) => CALLED[most[k]];

/** After select(). Counts them, and notices when half are down. */
export function mannerTick(g: Game) {
  const s = g.s,
    a = s.army,
    c = g.crowd;
  seen.fill(0);
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n];
    if (c.distance[i] > 45) break;
    if (!a.hp[i] || a.passive[i] || !mannered(g, i)) continue;
    seen[c.near[i] * 8 + teamOf(g, i)]++;
  }
  for (let k = 0; k < s.players.length; k++) {
    most[k] = 0;
    let best = 1;
    for (let team = 1; team < 7; team++) {
      const n = seen[k * 8 + team],
        key = s.players[k].id * 8 + team;
      let h: Host | undefined = s.hosts[key];
      if (n > best) {
        best = n;
        most[k] = team;
      }
      if (!n) {
        if (h && s.time - h.last > 600) delete s.hosts[key];
        continue;
      }
      h ??= s.hosts[key] = { first: s.time, peak: 0, now: 0, last: 0, half: 0, line: 0, base: 0 };
      h.now = n;
      h.last = s.time;
      if (n > h.peak) h.peak = n;
      if (!h.half && h.peak >= 5 && n <= h.peak / 2) {
        h.half = s.time;
        halved(g, k, team);
      } else if (h.half && n > h.peak * 0.7) h.half = 0;
      if (team === TEAM.household) line(g, k, h);
    }
  }
}
/** Half of them are down. */
function halved(g: Game, k: number, team: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    q = s.players[k].position;
  counter(s, 'manner/half');
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n];
    if (c.distance[i] > 45) break;
    if (c.near[i] !== k || !a.hp[i] || a.passive[i] || teamOf(g, i) !== team || !mannered(g, i)) continue;
    a.sourceX[i] = q[0];
    a.sourceZ[i] = q[2];
    if (team === TEAM.redBoar) {
      a.cast[i] = a.coverUntil[i] = 0;
      counter(s, 'manner/withdraw');
    } else if (team === TEAM.pilgrims && b.look[i] % 2) hold(g, i, HOLD.pray, 110 + (b.look[i] % 80));
    else if (team === TEAM.orsola) a.cast[i] = 0;
  }
}

/** Household: a line across his front that comes step by step, and goes back in the same way. */
const row: number[] = [];
function line(g: Game, k: number, h: Host) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    q = s.players[k].position;
  row.length = 0;
  let x = 0,
    z = 0,
    far = 0;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n];
    if (c.distance[i] > 45) break;
    if (c.near[i] !== k || !a.hp[i] || a.passive[i] || a.panic[i] || a.sent[i] || teamOf(g, i) !== TEAM.household || !mannered(g, i)) continue;
    row.push(i);
    x += (b.x[i] - q[0]) / Math.max(1, c.distance[i]);
    z += (b.z[i] - q[2]) / Math.max(1, c.distance[i]);
    far += c.distance[i];
  }
  if (!row.length) return;
  const mean = Math.atan2(x, z);
  if (!h.line) {
    h.line = Math.max(9, far / row.length - 1.5);
    h.base = mean;
  }
  // It wheels slowly. Whoever goes round it wins time.
  const off = Math.atan2(Math.sin(mean - h.base), Math.cos(mean - h.base));
  h.base += Math.max(-0.006, Math.min(0.006, off));
  if (s.time % 26 === 0 && s.time - h.first > 70) h.line = h.half ? Math.min(24, h.line + 0.75) : Math.max(2.4, h.line - 1.05);
  if ((s.time + k) % 12) return;
  const cos = Math.cos(h.base),
    sin = Math.sin(h.base),
    side = (i: number) => (b.x[i] - q[0]) * cos - (b.z[i] - q[2]) * sin,
    // As wide as their shields. The others stand behind those, and are safe from the front only.
    shields = row.reduce((n, i) => n + (b.shield[i] ? 1 : 0), 0),
    wide = shields > 2 ? Math.min(9, shields) : Math.min(9, row.length);
  // Shields in front, spears behind them, everybody next to those he already stands beside.
  row.sort((i, j) => (b.shield[j] ? 1 : 0) - (b.shield[i] ? 1 : 0) || i - j);
  for (let from = 0, rank = 0; from < row.length; from += wide, rank++) {
    const men = row.slice(from, from + wide).sort((i, j) => side(i) - side(j));
    men.forEach((i, n) => {
      const u = (n - (men.length - 1) / 2) * 0.92,
        v = h.line + rank * 1.05;
      a.postX[i] = q[0] + sin * v + cos * u;
      a.postZ[i] = q[2] + cos * v - sin * u;
    });
  }
}

export interface Conduct {
  x: number;
  z: number;
  pace: number;
  anim?: number;
  yaw?: number;
}
/**
 * What he does while he has not been called out. x and z are from where he stands.
 * Null: nothing of his own, the ordinary rules hold.
 */
export function conduct(g: Game, i: number, k: number, p: PlayerState, d: number, unseen: boolean, out: Conduct): Conduct | null {
  const s = g.s,
    a = s.army,
    b = a.view,
    team = teamOf(g, i),
    h = hostOf(g, k, team),
    look = b.look[i],
    q: Vec3 = p.position;
  if (!h) return null;
  const t = s.time - h.first,
    nx = (q[0] - b.x[i]) / Math.max(0.5, d),
    nz = (q[2] - b.z[i]) / Math.max(0.5, d);
  out.x = out.z = out.pace = 0;
  out.anim = undefined;
  out.yaw = Math.atan2(-nx, -nz);
  const toward = (pace: number) => {
    out.x = nx * 4;
    out.z = nz * 4;
    out.pace = pace;
  };
  switch (team) {
    case TEAM.pilgrims: {
      // Down on their knees, one after another, and up again. Then nothing stops them.
      if (t > (look % 16) && t < 66 + (look % 14)) {
        out.anim = A.pray;
        return out;
      }
      if (unseen) return d < 10 ? ((out.anim = A.pray), out) : null;
      if (d < 5.4) return null;
      toward(h.half ? 3 : 2);
      // Side by side, not in each other's steps.
      out.x += nz * (((look % 9) - 4) * 0.12);
      out.z -= nx * (((look % 9) - 4) * 0.12);
      out.anim = (s.time + look * 11) % 190 < 36 ? A.cheer : A.walk;
      if (out.anim === A.cheer) out.pace = 0;
      return out;
    }
    case TEAM.redBoar: {
      // Not worth the pay. Twenty seconds later they have talked it over.
      if (h.half && s.time - h.half < 600 && d < 34) {
        out.x = -nx * 4;
        out.z = -nz * 4;
        out.pace = 4.3;
        out.yaw = undefined;
        out.anim = A.run;
        return out;
      }
      if (d < 12) {
        // Backwards, and his eyes on you.
        out.x = -nx * 4;
        out.z = -nz * 4;
        out.pace = 3;
        out.anim = A.walk;
        return out;
      }
      if (unseen) {
        out.anim = A.brace;
        return out;
      }
      a.sourceX[i] = q[0];
      a.sourceZ[i] = q[2];
      // Up, throw, and down again.
      if (t > 40 && d < 19 && mayHurl(g, i, k, p, d)) return null;
      // From one cover to the next. In the open he goes down on one knee.
      if (t > look % 14 && a.coverUntil[i] < s.time && (s.time + look) % 6 === 0 && shelter(g, i, 70 + (look % 80))) {
        counter(s, 'manner/cover');
        return out;
      }
      if (d > 18.5) toward(3.4);
      else if (d < 14.5) {
        out.x = -nx * 4;
        out.z = -nz * 4;
        out.pace = 3;
      } else out.anim = A.kneel;
      return out;
    }
    case TEAM.orsola: {
      if (t < 24 + (look % 10) && t > look % 10) {
        out.anim = A.cheer;
        return out;
      }
      if (unseen) return null;
      // Round him, and never in a circle for long.
      const way = ((look >> 1) + Math.floor((s.time + look * 5) / 150)) & 1 ? 1 : -1,
        // Half are down: away with them, and back from another side.
        ring = h.half && s.time - h.half < 170 ? 28 : 11 + (look % 6);
      out.x = nz * way + nx * Math.max(-1, Math.min(1, (d - ring) * 0.3));
      out.z = -nx * way + nz * Math.max(-1, Math.min(1, (d - ring) * 0.3));
      out.pace = 5.4;
      out.yaw = undefined;
      out.anim = A.run;
      return out;
    }
    case TEAM.guild: {
      if (t < 60) {
        out.anim = b.unit[i] === U.sergeant || (h.now > 3 && i % h.now === 0) ? A.point : A.brace;
        return out;
      }
      if (unseen) return null;
      // Two halves. One moves up while the other throws.
      const beat = Math.floor((s.time + 40) / 84) & 1,
        mine = i & 1,
        near = h.half ? 18 : 8.5 + (look % 5) * 0.8;
      if (h.half && d < 16) {
        out.x = -nx * 4;
        out.z = -nz * 4;
        out.pace = 3.2;
        return out;
      }
      if (beat === mine && d > near) {
        toward(4);
        out.anim = A.run;
        return out;
      }
      if (d < 18 && mayHurl(g, i, k, p, d)) return null;
      out.anim = b.shield[i] ? A.shieldWall : A.kneel;
      return out;
    }
    case TEAM.lantern: {
      if (t < 105) {
        out.anim = A.idle;
        return out;
      }
      if (unseen) return null;
      // While he is looked at he stands. No sound, no gesture.
      const sight = behindBy(p, -nx, -nz),
        // Straight at him. Nobody is held like that for ever: one in four of the time he comes all the same.
        watched = sight < -0.93 && !p.reloading && (s.time + look * 29) % 240 > 60;
      if (watched || d < 5) {
        out.anim = A.idle;
        return out;
      }
      // Out of the middle of what he sees, and nearer all the time.
      const cross = -nx * Math.cos(p.yaw) + nz * Math.sin(p.yaw),
        side = cross > 0 ? 1 : -1,
        wide = sight < -0.2 && d > 7 ? 0.8 : 0;
      // The dark is theirs.
      const hour = s.hour ?? 12;
      toward(s.lightsOut || hour < 6 || hour >= 19 ? 4.4 : 3.3);
      out.x += Math.cos(p.yaw) * side * wide * 4;
      out.z -= Math.sin(p.yaw) * side * wide * 4;
      out.anim = A.walk;
      return out;
    }
    case TEAM.household: {
      out.x = a.postX[i] - b.x[i];
      out.z = a.postZ[i] - b.z[i];
      const off = Math.hypot(out.x, out.z);
      if (off > 14) return null;
      out.pace = off < 0.12 ? 0 : Math.min(3.8, 0.7 + off * 2);
      out.yaw = h.base;
      out.anim = b.shield[i] ? A.shieldWall : out.pace > 1.6 ? A.walk : A.brace;
      return out;
    }
  }
  return null;
}
/** Fresh from a blow, a rider's foot soldier is off again. Metres per second away from him, or 0. */
export const offAgain = (g: Game, i: number, d: number) => (teamOf(g, i) === TEAM.orsola && g.s.army.delay[i] > 9 && d < 7.5 && mannered(g, i) ? 5.6 : 0);
