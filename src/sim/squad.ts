import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { counter, unit as U } from './state.ts';
import { runsFrom } from './chase.ts';
import { HOLD, hold, shelter } from './nerve.ts';
import { smokeAt } from './pots.ts';

// Two to twelve men are not a crowd and cannot afford to stand like one. Some keep his
// eyes busy from behind something. The others go round him on both sides. Whoever he aims
// at breaks away, the rest use the moment. When he reloads, or when they stand where he
// does not look, all of them come at once. They hit no harder than anybody else.

export interface Squad {
  /** Going round, or going in. */
  rush: boolean;
  since: number;
  /** When they last went in, or met him. A new plan because he has moved on does not begin that again. */
  idle: number;
  /** drive.ts: fewer press the players than should. They wait less long for each other. */
  short?: boolean;
  /** Where most of them stood when this began. */
  base: number;
  /** Where he was. Their plan is good for this place only. */
  spot: [number, number];
  /** Until then they look where he went, and nobody goes in. */
  lost: number;
  /** No smoke before this tick. */
  smoke: number;
}
const PIN = 1,
  LEFT = 2,
  RIGHT = 3,
  MOST = 12,
  LONGEST = 270,
  SOON = 135,
  SMOKE = 230,
  AGAIN = 660,
  RUSH = 165;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const men = new Int16Array(MOST + 1);

const smoky = (now: number, squad: Squad) => now < squad.smoke - AGAIN + SMOKE;

/** Does he point his gun at this man? */
export function aimedAt(g: Game, p: PlayerState, x: number, z: number, d: number) {
  // A gun that has been silent for two seconds frightens nobody.
  const fired = g.s.kit[g.playerIndex(p.id)].fireTick;
  if (fired < 0 || g.s.time - fired > 60) return false;
  if (p.vehicle !== null || p.reloading || p.health <= 0) return false;
  return Math.abs(wrap(Math.atan2(p.position[0] - x, p.position[2] - z) - p.yaw)) < 0.06 + 0.7 / Math.max(3, d);
}

/** Takes over a player's attackers when they are few. False: they are a crowd, or nobody. */
export function squadTick(g: Game, k: number, usual: (u: number) => boolean) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    p = s.players[k],
    q = p.position;
  let n = 0,
    nearby = 0;
  for (let j = 0; j < c.count; j++) {
    const i = c.index[j],
      d = c.distance[i];
    if (d > 45) break;
    if (!a.hp[i] || a.passive[i] || a.panic[i] || b.engine[i] || a.boss[i] || a.band[i] || !usual(b.unit[i])) continue;
    // Nearby friends share the crowd (front.ts). Counting just the nearest
    // player used to divide one crowd into several squads that rushed together.
    if (c.near[i] !== k) {
      const near = s.players[c.near[i]].position;
      if ((near[0] - q[0]) ** 2 + (near[2] - q[2]) ** 2 >= 196) continue;
    }
    if (++nearby > MOST) break;
    if (c.near[i] !== k) continue;
    men[n++] = i;
  }
  if (n < 2 || nearby > MOST || p.vehicle !== null || p.health <= 0 || s.casts[p.id]?.indoors) {
    delete s.squads[p.id];
    return false;
  }
  let squad = s.squads[p.id] as Squad | undefined;
  const age = squad ? s.time - squad.since : 0;
  const moved = !!squad && (q[0] - squad.spot[0]) ** 2 + (q[2] - squad.spot[1]) ** 2 > 64;
  // Passing the squad in full view does not lose them. Test again after
  // the next eight metres, even if the same rush is still on its way.
  let lost = moved;
  if (moved) for (let j = 0; j < n; j++) {
    const i = men[j];
    if (!g.world.covered(b.x[i], b.y[i] + 1.5, b.z[i], q[0], q[1] + 1.2, q[2])) {
      lost = false;
      break;
    }
  }
  if (squad?.rush && moved && !lost) squad.spot = [q[0], q[2]];
  if (!squad || lost || (squad.rush ? age > RUSH : moved)) {
    if (lost) counter(s, 'squad/lost');
    // Share out the work. Shields and officers in front, the rest by the side they are on.
    let x = 0,
      z = 0;
    for (let j = 0; j < n; j++) {
      x += (b.x[men[j]] - q[0]) / Math.max(1, c.distance[men[j]]);
      z += (b.z[men[j]] - q[2]) / Math.max(1, c.distance[men[j]]);
    }
    squad = s.squads[p.id] = { rush: false, since: s.time, idle: squad && !squad.rush ? squad.idle : s.time, short: squad?.short, base: Math.atan2(x, z), spot: [q[0], q[2]], lost: lost ? s.time + 50 : 0, smoke: squad?.smoke ?? 0 };
    const pins = n < 4 ? 1 : Math.max(1, Math.round(n / 4));
    let pinned = 0,
      l = 0,
      r = 0;
    for (const wanted of [true, false])
      for (let j = 0; j < n && pinned < pins; j++) {
        const i = men[j];
        if (wanted !== (b.shield[i] > 0 || b.unit[i] === U.sergeant) || (!wanted && a.part[i] === PIN)) continue;
        a.part[i] = PIN;
        pinned++;
      }
    for (let j = 0, seen = 0; j < n; j++) {
      const i = men[j];
      // Whom drive.ts has sent is on his way already.
      if (!a.sent[i]) a.cast[i] = 0;
      if (a.part[i] === PIN && seen < pins) {
        seen++;
        continue;
      }
      const side = wrap(Math.atan2(b.x[i] - q[0], b.z[i] - q[2]) - squad.base);
      a.part[i] = (side > 0 && l <= r + 1) || r > l + 1 ? LEFT : RIGHT;
      if (a.part[i] === LEFT) l++;
      else r++;
    }
    counter(s, 'squad/spread');
  }
  // He shoots, and there is open ground in between. They throw, and all go when it stands.
  if (s.time > squad.smoke && s.kit[k].fireTick >= 0 && s.time - s.kit[k].fireTick < 60 && s.smoke.length < 28) {
    const hands: number[] = [];
    for (let j = 0; j < n; j++) {
      const i = men[j],
        d = c.distance[i];
      if (d < 8 || d > 28 || a.wind[i] || a.stun[i] || b.pose[i] || b.unit[i] === U.dog) continue;
      if (!g.world.covered(b.x[i], b.y[i] + 1.6, b.z[i], q[0], q[1] + 1.4, q[2])) hands.push(i);
    }
    if (hands.length) {
      // Close to him and side by side, so that it closes the whole of what he sees.
      const pots = n > 3 ? [0, -0.95, 0.95] : [-0.5, 0.5],
        r = Math.min(6, c.distance[hands[0]] * 0.4);
      pots.forEach((turn, j) => {
        const X = q[0] + Math.sin(squad.base + turn) * r,
          Z = q[2] + Math.cos(squad.base + turn) * r;
        smokeAt(g, (s.casts[p.id].growing ??= []), X, g.world.groundHeight(X, Z, q[1] + 1), Z, 3.6, SMOKE);
        if (hands[j]) hold(g, hands[j], HOLD.toss, 12);
      });
      squad.smoke = s.time + AGAIN;
      squad.rush = false;
      squad.since = s.time;
      counter(s, 'squad/smoke');
    }
  }
  if (!squad.rush && s.time > squad.lost) {
    // How many of them are close and out of his sight?
    const hidden = smoky(s.time, squad);
    let ready = 0,
      gathered = 0,
      near = 0,
      left = 0;
    for (let j = 0; j < n; j++) {
      const i = men[j],
        d = c.distance[i];
      if (squad.short && runsFrom(g, i, p)) left++;
      if (d > 15) continue;
      near++;
      if (d < 8.6) gathered++;
      if (Math.abs(wrap(Math.atan2(q[0] - b.x[i], q[2] - b.z[i]) - p.yaw)) > 1.25) ready++;
    }
    const empty = p.reloading && near >= Math.min(2, n),
      // It will be gone in two seconds. Now or never.
      thin = hidden && s.time - squad.since > SMOKE - 65,
      // In the smoke they wait for each other, so that they come out of it as one.
      together = hidden ? gathered >= Math.ceil(n * 0.75) : ready >= Math.max(2, Math.ceil(n * 0.4));
    // He runs from most of them: that stays a chase, and they get out of breath.
    const short = squad.short && left * 2 < n,
      soon = short && !hidden && near >= 2 && s.time - squad.idle > SOON;
    if ((empty && (!hidden || gathered > 1)) || thin || together || soon || (near >= 2 && s.time - squad.since > LONGEST)) {
      squad.rush = true;
      squad.since = s.time;
      counter(s, empty ? 'squad/reload' : 'squad/rush');
      const most = { easy: 4, regular: 8, hard: MOST }[s.difficulty];
      // Those behind him first. The ones he looks at come last, if at all.
      for (let pass = 0, sent = 0; pass < 2; pass++)
        for (let j = 0; j < n && sent < most; j++) {
          const i = men[j],
            unseen = Math.abs(wrap(Math.atan2(q[0] - b.x[i], q[2] - b.z[i]) - p.yaw)) > 0.8;
          if (a.cast[i] || c.distance[i] > 24 || (pass === 0 && !unseen)) continue;
          a.cast[i] = p.id + 1;
          a.coverUntil[i] = 0;
          // These go through with it, also when he moves on.
          if (short && sent < 3) a.sent[i] = s.time;
          sent++;
        }
    }
  }
  return true;
}

/** Where one of them goes while they go round. */
export function squadMove(g: Game, i: number, p: PlayerState, d: number, unseen: boolean, out: { x: number; z: number; pace: number }) {
  const s = g.s,
    a = s.army,
    b = a.view,
    q = p.position,
    squad: Squad = s.squads[p.id],
    look = b.look[i],
    x = (b.x[i] - q[0]) / Math.max(0.1, d),
    z = (b.z[i] - q[2]) / Math.max(0.1, d),
    part = a.part[i],
    aimed = !unseen && !smoky(s.time, squad) && aimedAt(g, p, b.x[i], b.z[i], d);
  // Out of the line, behind something if there is something.
  if (aimed && d > 4 && a.coverUntil[i] + (part === PIN ? 20 : 75) < s.time) {
    a.sourceX[i] = q[0];
    a.sourceZ[i] = q[2];
    if (shelter(g, i, (part === PIN ? 45 : 18) + (look % 20))) counter(s, 'squad/breaks');
  }
  const hidden = smoky(s.time, squad),
    side = hidden ? 1.45 : 2.3,
    want = squad.base + (part === LEFT ? side : part === RIGHT ? -side : look & 1 ? 0.3 : -0.3),
    off = wrap(want - Math.atan2(x, z)),
    // Wide round him, then in.
    radius = part === PIN ? 11 : Math.abs(off) > 0.7 ? 13.5 : 8.5,
    late = d - radius,
    round = Math.abs(off) > 0.12 ? Math.sign(off) : 0,
    // Never straight on: he changes sides every third of a second while he is looked at.
    dodge = aimed ? (((s.time + look * 5) / 11) & 1 ? 1 : -1) : 0,
    inward = Math.max(-1, Math.min(1, late / 3)) * (part !== PIN && Math.abs(off) > 0.7 && d < 20 ? 0.6 : 1),
    along = dodge || round * Math.min(1, Math.abs(off) * 1.5);
  if (hidden) {
    // Nobody sees him. The shortest way to his place.
    out.x = Math.sin(want) * 6.4 - x * d;
    out.z = Math.cos(want) * 6.4 - z * d;
    const far = Math.hypot(out.x, out.z);
    out.pace = far < 0.7 ? 0 : Math.min(5.8, 1 + far * 2);
    return;
  }
  out.x = -x * inward + z * along;
  out.z = -z * inward - x * along;
  const length = Math.hypot(out.x, out.z);
  out.pace = length < 0.15 ? 0 : (part === PIN && !aimed ? 2.8 : 5.4) * Math.min(1, length * 1.4);
}
/** A man on his way in who is aimed at: which way he throws himself this moment, or 0. */
export function weave(g: Game, i: number, p: PlayerState, d: number) {
  const squad = g.s.squads[p.id] as Squad | undefined;
  if (d < 4 || d > 26 || g.s.army.view.shield[i] || (squad && smoky(g.s.time, squad)) || !aimedAt(g, p, g.s.army.view.x[i], g.s.army.view.z[i], d)) return 0;
  return ((g.s.time + g.s.army.view.look[i] * 5) / 10) & 1 ? 1 : -1;
}
