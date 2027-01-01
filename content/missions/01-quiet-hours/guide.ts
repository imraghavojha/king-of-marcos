import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { PACE } from '../../../src/shared/gait.ts';
import { along, spot } from '../../../src/sim/population.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { handful } from '../../../src/shared/supplies.ts';
import { host } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { IN, NOOK } from './crowd.ts';
import { DOOR, truckAt } from './places.ts';

// A friend instead of a marker. Two of twenty games stood still where nobody would have known where to go: in the hall of
// building 4 after a restart, with the friend already gone, and 24 m from a truck that had stopped charging without a word.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Through building 4 to where one sees the clubhouse, and in. */
export const ENTRY: Vec3[] = [[3547, -32, -357], [3533.4, -32, -367.5], [3526.3, -31.9, -369], [3524, -31.9, -368], [3514.8, -31.9, -363.3]];
export const LEAD: Vec3[] = [[3577.5, -31.94, -374.2], [3566, -31.94, -366.5], [3555.5, -32.1, -355], ...ENTRY];
/** Straight across the lounge. Keep the west side of the sign and both cab doors clear. */
export const ROUND: Vec3[] = [[3509.5, -31.9, -363.5], [3506.5, -32, -368.5], [3503.5, -32.1, -370.5], [3504.5, -32.3, -382.5], [3498, -32.3, -395]];
export function homeward(c: C, truck: Vec3): Vec3 {
  const p = c.players.filter((q) => q.health > 0).sort((a, b) => flat(a.position, truck) - flat(b.position, truck))[0]?.position;
  if (!p || p[2] < -380) return truck;
  if (p[2] < -369) return ROUND[3];
  return p[0] > 3511 ? ROUND[0] : ROUND[2];
}
const COMES = 5;
/** Somebody who fights is so near, and not in the street below a balcony. */
function busy(c: C, at: Vec3, reach = 22, floor = true) {
  const { army } = host(c).s,
    v = army.view;
  for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && (!floor || Math.abs(v.y[i] - at[1]) < 3) && flat([v.x[i], 0, v.z[i]], at) < reach) return true;
  return false;
}
/** The same jacket in a crew. Their neighbour starts upstairs too. */
export const leader = (c: C) => (c.players.length > 1 ? 'runner0' : 'mate');
const distance = (a: Vec3, b: Vec3) => Math.hypot(flat(a, b), 2 * (a[1] - b[1]));
// A landmark can span two acts, and a nudge can name the same place
// as the guide. Spend its line only once, when it can actually be said.
export function direction(c: C, line: Action): Action[] {
  if (!('line' in line) || c.tick - (c.counters['lead/lastCall'] ?? -Infinity) < 180) return [];
  const key = 'lead/said/' + line.line;
  if (c.counters[key]) return [];
  c.counters[key] = 1;
  c.counters['lead/lastCall'] = c.tick;
  return [{ ...line, must: true }];
}
export function kitchen(c: C) {
  if (!c.inside('flat') || c.counters['lead/started']) return false;
  const bark = host(c).s.told.find(m => m.id === 'moment/dogs');
  if (!bark || c.tick - bark.at < 54) return false;
  const line = c.players.length === 1 ? lines.mate1 : lines.dogs;
  const [call] = direction(c, line);
  if (!call) return false;
  c.counters['lead/started'] = 1;
  c.act(call);
  return true;
}
const prompts: Record<string, (Action | undefined)[]> = {
  flat: [lines.kitchen, lines.gallery, undefined, lines.stairs, lines.stairs, undefined, undefined, lines.lot, lines.arch],
  home: [lines.kitchen, lines.gallery, undefined, lines.stairs, lines.stairs, undefined, undefined, lines.lot, lines.arch, lines.bend, lines.court],
  there: [undefined, lines.hall, lines.hall, lines.garden, undefined, lines.glass, undefined, undefined, lines.cables],
  deck: [undefined, lines.deck, undefined, undefined, undefined, lines.glass, undefined, undefined, lines.cables],
  back: [undefined, lines.out, undefined, undefined, lines.truck],
};
// Spoken lines go to the whole crew. The clubhouse has two adjoining rooms.
export function atClub(c: C) {
  return !!c.near('lounge', 13) || !!c.near('office', 13);
}
function directions(c: C, leg: string, step: number, p: Vec3, q: Vec3, destination: Vec3) {
  const line = prompts[leg]?.[step];
  if (!line || (line === lines.kitchen && c.counters['lead/started']) || (line === lines.deck && atClub(c))) return;
  // The hall has a lit but locked exit at the other end. Wait for the
  // listener to clear the street doors before calling across the yard.
  if (line === lines.lot && (p[0] < 3547 || p[0] >= 3554 || p[1] > -30)) return;
  if (line === lines.arch && !approachingArch(p)) return;
  if (line === lines.stairs && p[1] < -30) return;
  // Call when both the speaker and the thing they name have cleared the wall.
  const landmark: Vec3 =
    line === lines.truck ? truckAt : line === lines.glass ? ENTRY[2] : line === lines.lot ? [3546, -31.9, -284] : line === lines.arch ? [3563.8, -31.3, -282.4] : destination;
  if (flat(landmark, p) > 22 || !clear(c, p, landmark)) return;
  const me = c.players.find((a) => a.position === p);
  // He can hear a nearby speaker behind him. Requiring the camera to
  // face the guide silenced the call precisely when he turned away.
  if (!me || !clear(c, p, q)) return;
  for (const action of direction(c, line)) c.act(action);
}

// At the last window, take the width of the corridor before turning
// into the stair. The diagonal from the window cuts through its jamb.
export const STAIR_DOOR: Vec3 = [3534.5, -25.36, -271.5];
// The west wing: the hall at the foot of the other stair, and the passage that leads out of it on the south side. Both stairs and both corridors
// between it and the gallery end at locked fire doors (`home` in run.ts), and the map the people walk by knows of no door: he ran on the spot before
// one for half a minute and then sank through the floor. So he goes down his own stair, out by the street doors and in again at the mouth of the passage.
const STAIR_FOOT: Vec3 = [3536.5, -31.86, -274.5], CORNER: Vec3 = [3546.5, -31.7, -296], MOUTH: Vec3 = [3534, -32.1, -297.5],
  WING: Vec3[] = [STAIR_FOOT, CORNER, MOUTH, [3526.5, -31.86, -291], [3513.5, -31.86, -277.5]];
const west = (p: Vec3) => p[1] < -31 && WING.reduce((best, q, n) => (flat(p, q) < flat(p, WING[best]) ? n : best), 0) >= 2;
/** The next place on his way there: round the locked doors, if they lie in between. */
function detour(q: Vec3, to: Vec3): Vec3 {
  if (west(q) === west(to)) return to;
  if (west(q)) return flat(q, MOUTH) < 3 ? CORNER : MOUTH;
  if (q[1] > -26) return flat(q, STAIR_HEAD) < 3 ? STAIR_FOOT : STAIR_HEAD;
  return q[1] > -30 ? STAIR_FOOT : q[2] < -293 ? MOUTH : CORNER;
}
const STAIR_HEAD: Vec3 = [3536.5, -25.36, -268.5];
const HALL: Vec3[] = [
  [3525.5, -25.36, -294.5],
  [3523.5, -25.36, -286.5],
  [3535.5, -25.36, -274.5],
  STAIR_DOOR,
  STAIR_HEAD,
];
const ARCH: Vec3 = [3564.5, -31.3, -283.5];
export const approachingArch = ([x, y, z]: Vec3) =>
  y < -30 && x >= 3551 && x < ARCH[0] - 1 && Math.abs(z - ARCH[2]) < 14;
const OUTSIDE: Vec3[] = [
  ...HALL,
  [3536.5, -31.86, -274.5],
  [3545.5, -31.86, -283.5],
  // The corner hides the entrance from the threshold. Stay on the
  // paving where the two residents cross, clear of the shrubs by the wall.
  [3553.5, -32, -289.5],
  ARCH,
  [3571.5, -31.3, -290.5],
  [3562.5, -31.3, -302.5],
  [3577.5, -31.3, -309.5],
];
/** Before anything has happened: down the south stairs and as far as the door to the lot. Under the open sky it begins (`left` in index.ts).
 * It ended at the head of the stairs once, and whoever had gone down them was led up again. */
const QUIET = OUTSIDE.slice(0, HALL.length + 4);
// Follow the neighbours around the west fence (WAYS.yard). A single
// long leg across the deck took returning guides back to the burning lot.
const POOL: Vec3[] = [[3579.5, -32, -344.3], [3569, -32, -342.7], [3558.45, -32, -341.3], [3552.9, -32, -348.9], ...ENTRY];
const CROSSING: Vec3[] = [DOOR, ...LEAD];

/** Rejoin from an alternate entrance or a checkpoint. Never have him go straight
 * for the end just because the player overtook him on the inside of a bend. */
function join(path: Vec3[], p: Vec3) {
  let i = 0;
  // Out of the west wing one comes to the arch without passing the street doors.
  if ((path === OUTSIDE || path === QUIET) && west(p)) return path.indexOf(ARCH);
  // The way out goes down. Whoever dropped from the balcony and came in again below was led up to the third floor, because a point
  // up there was nearer than the foot of the other stairs: a floor up counts as a long way, a floor down as a short one.
  const far = (q: Vec3) => flat(p, q) + (q[1] > p[1] + 1.5 ? 12 : 1) * Math.abs(q[1] - p[1]);
  for (let j = 1; j < path.length; j++) if (far(path[j]) < far(path[i])) i = j;
  // Someone rejoining on the deck has already passed the turn on
  // their right, even if the smoke sent them a few metres off line.
  if (path === POOL && i < 2 && p[0] < path[i][0] && p[2] >= -349) return i + 1;
  return Math.min(path.length - 1, i + Number(distance(p, path[i]) < 4));
}
function clear(c: C, p: Vec3, q: Vec3) {
  return Math.abs(p[1] - q[1]) < 2.4 && !host(c).world.covered(p[0], p[1] + 1.55, p[2], q[0], q[1] + 1.32, q[2]);
}

/** Ticks he waits before a corner for somebody who stands off, and how long he then stands behind it before he comes back to look. */
const HOLDS = 40, BEHIND = 42, ROUNDS = 3;
/** Follow the fastest player still in reach. An empty stretch is good for
 * running. At a blind corner, wait on this side until someone catches up. */
function escort(c: C, path: Vec3[], leg: string, quiet = false) {
  const who = leader(c),
    h = c.person(who);
  if (!h || c.tick % 3) return;
  const n = c.counters,
    k = 'lead/' + leg + '/',
    g = host(c),
    q = h.position;
  const up = c.players.filter((p) => p.health > 0).sort((a, b) => distance(a.position, q) - distance(b.position, q));
  // Keep the same listener while a cluster stands together. Swapping
  // ears every few steps resets the eight-second clock and hides corners.
  const same = up.find((p) => p.id === n[k + 'listener']);
  const me = same && distance(same.position, up[0].position) < 3.5 ? same : (up.find((p) => distance(p.position, q) <= 8 && clear(c, p.position, q)) ?? up[0]);
  if (!me) return;
  n[k + 'listener'] = me.id;
  const p = me.position,
    d = distance(p, q),
    visible = clear(c, p, q);
  // A post interrupts sight for a moment at the street doors. Keep going
  // to the lit side of the sign while the crew crosses the threshold.
  const crossing = leg === 'back' && p[0] < 3511 && p[2] < -364 && p[2] > -373 &&
    q[0] < 3508 && q[2] < -366 && q[2] > -377 && d < 8;
  const arrived = crossing || (visible && d < 5);
  if (visible) n[k + 'seen'] = c.tick;
  // A player at the guide's shoulder can briefly disappear behind a
  // chair or a door jamb. Turning round here loops them round the chair.
  // At a stair return the slab briefly hides the lower half-flight.
  // Wait below it. A fetch here makes him lead the player upstairs again.
  const descending = (leg === 'flat' || leg === 'home') && p[1] > -31.6 && q[1] < p[1] - 0.35 &&
    flat(p, STAIR_HEAD) < 5 && flat(q, STAIR_HEAD) < 5 && d < 6.5;
  // On a switchback and at the yard door, returning for a straggler
  // sends them the wrong way. Stay on the far side of the threshold.
  const leaving = leg === 'flat' || leg === 'home';
  const inYard = leaving && q[1] < -30 && q[0] >= 3546 && q[0] < 3567 &&
    p[1] < -30 && p[0] < q[0] && p[0] > 3533 && p[2] < -271;
  const holdCorner = inYard || descending;
  const close = crossing || (leg === 'back' && d <= 2.8);
  // Whoever keeps three metres behind him stood before every corner for good, and so did he: each waited for the other. Now he goes
  // round it after a while, stands there, and comes back only if nobody follows.
  const unseen = c.tick - (n[k + 'seen'] ?? c.tick), round = (n[k + 'held'] ?? 0) > HOLDS;
  if (!visible && !close && !holdCorner && unseen > (round ? BEHIND : 12) && !n[k + 'fetch']) {
    n[k + 'fetch'] = 1;
    // Once is enough. For somebody who just stands there he went in and out at the kitchen door for as long as they stood.
    if (round) n[k + 'rounds'] = ROUNDS + 1;
  }
  const send = (to: Vec3) => {
    const next = leaving ? detour(q, to) : to;
    n[k + 'via'] = Number(next !== to);
    c.act({ person: who, to: [...next], pace: 'run' });
  };
  let i = n[k + 'step'] ?? join(path, p);
  if (n[k + 'step'] === undefined) {
    n[k + 'step'] = i;
    n[k + 'since'] = c.tick;
    n[k + 'x'] = p[0];
    n[k + 'z'] = p[2];
    if (d > 8 || !visible) n[k + 'fetch'] = 1;
    else send(path[i]);
  }
  if (holdCorner) {
    // A fetch can already be in progress when the player steps out.
    if (n[k + 'fetch']) {
      n[k + 'fetch'] = 0;
      c.act({ person: who, mode: 'wait' });
    }
    if (!visible && d > 2.8) {
      const errand = g.s.errands[who];
      if (errand) errand.pace = 0;
      return;
    }
  }
  if (leaving && p[1] < -30 && p[0] > 3547 && i < 8) {
    // A player who overtakes the jacket must not send it back to the exit.
    const passed = p[0] > 3553 ? 8 : 7;
    if (passed > i) {
      n[k + 'fetch'] = n[k + 'wait'] = n[k + 'stay'] = 0;
      n[k + 'step'] = i = passed;
      send(path[i]);
    }
  }
  if (Math.hypot(p[0] - n[k + 'x'], p[2] - n[k + 'z']) > 1.5) {
    if (arrived || d < 7 || d < (n[k + 'gap'] ?? d)) n[k + 'since'] = c.tick;
    n[k + 'gap'] = d;
    n[k + 'x'] = p[0];
    n[k + 'z'] = p[2];
    n[k + 'rounds'] = n[k + 'stay'] = 0;
  }
  const delay = c.tick - n[k + 'since'],
    fighting = !quiet && busy(c, p, 9);
  // In sight and further on than they are, he stays where he is and beckons. He ran the whole hall back, turned on his heel and ran it again.
  // Not on the two legs with the first guns: there he keeps to their side, out of the line of fire.
  const onward = leg !== 'there' && leg !== 'deck' && visible && Math.abs(p[1] - q[1]) < 0.5 && distance(q, path[i]) < distance(p, path[i]);
  if (!holdCorner && !n[k + 'waitFor'] && !n[k + 'fetch'] && !fighting && (delay >= 240 || (d > 10 && !(onward && d < 20)))) {
    n[k + 'fetch'] = 1;
  }
  // Coming back for somebody he comes as far as the corner from which he sees them, and no further.
  if (n[k + 'fetch'] === 2 && onward && delay < 240 && d >= 2.8 && d < 12) {
    n[k + 'fetch'] = 0;
    n[k + 'since'] = c.tick;
    n[k + 'held'] = 0;
    send(path[i]);
    const e = g.s.errands[who];
    if (e) e.pace = 0;
    n[k + 'wait'] = n[k + 'stay'] = 1;
    return;
  }
  // There he stays until they move, or he went out of sight and came back for as long as they stood.
  if (n[k + 'stay']) {
    if (visible && delay < 240 && !fighting) return;
    n[k + 'stay'] = 0;
  }
  // Round the locked doors he goes from place to place without stopping at one, and fast: it is a long way.
  if (n[k + 'via']) {
    const e = g.s.errands[who];
    if (!e || Math.hypot(e.way[e.way.length - 3] - q[0], e.way[e.way.length - 1] - q[2]) < 2.5) send(n[k + 'fetch'] ? p : path[i]);
    const now = g.s.errands[who];
    if (now && n[k + 'fetch']) now.pace = 5.5;
  }
  if (n[k + 'fetch']) {
    // On the same floor: standing on the stairs he showed the way up.
    if (visible && (delay >= 240 ? d <= 8 && Math.abs(p[1] - q[1]) < 0.5 : d < 2.8)) {
      // Three times he shows the way to somebody who does not move, then he waits for them.
      if (delay >= 240) n[k + 'rounds'] = (n[k + 'rounds'] ?? 0) + 1;
      n[k + 'held'] = 0;
      if (n[k + 'rounds'] > ROUNDS) {
        n[k + 'waitFor'] = me.id + 1;
        n[k + 'besideX'] = p[0];
        n[k + 'besideZ'] = p[2];
      }
      n[k + 'fetch'] = 0;
      if (!n[k + 'waitFor']) n[k + 'since'] = c.tick;
      n[k + 'step'] = i = join(path, p);
      if (!n[k + 'waitFor']) send(path[i]);
    } else {
      if (n[k + 'fetch'] === 1 || (c.tick % 30 === 0 && (!g.s.errands[who] || Math.hypot(p[0] - n[k + 'toX'], p[2] - n[k + 'toZ']) > 2.5))) {
        send(p);
        n[k + 'fetch'] = 2;
        n[k + 'toX'] = p[0];
        n[k + 'toZ'] = p[2];
      }
      return;
    }
  }
  if (n[k + 'waitFor']) {
    if (n[k + 'waitFor'] === me.id + 1 && visible && Math.hypot(p[0] - n[k + 'besideX'], p[2] - n[k + 'besideZ']) < 0.75) {
      if (g.s.errands[who]) c.act({ person: who, mode: 'wait' });
      return;
    }
    n[k + 'waitFor'] = 0;
    send(path[i]);
    n[k + 'since'] = c.tick;
  }
  // Hold in the open mouth until the listener reaches the turn.
  // From further back all he can see beyond the corner is a window.
  // The raised arch has a narrow lip. A distant shoulder is visible
  // over the right jamb even when the player cannot walk through it.
  const doorway = path[i] === STAIR_DOOR || path[i] === ARCH;
  const at = distance(q, path[i]) < (doorway ? 0.75 : 2.2);
  const atPorch = leg === 'back' && i === 2 && visible && d < 8;
  if ((arrived || atPorch) && at && (!doorway || d < 2.25) && i < path.length - 1) {
    n[k + 'step'] = ++i;
    send(path[i]);
  }
  const e = g.s.errands[who];
  if (!e) {
    if (visible && !fighting && d > 1.6 && d <= 7) directions(c, leg, i, p, q, path[i]);
    if (!at && c.tick % 30 === 0) send(path[i]);
    return;
  }
  const ahead = distance(q, path[i]) < distance(p, path[i]);
  const beyond = along(e.way, (e.at ?? e.done) + 1.2) ? spot : path[i];
  // Sample ahead on the actual walkable route. Stopping at a point on
  // the next segment is already too late at a hairpin or a stair return.
  const blind = !close && d > 1.6 && (!visible || !clear(c, p, beyond));
  const together = up.filter((a) => distance(p, a.position) < 3 && clear(c, a.position, q));
  const splits = together.some((a) => distance(a.position, q) > (close ? 2.8 : 1.6) && !clear(c, a.position, beyond));
  // From the porch he has to get past the near post, where the truck
  // first comes into view. Keep moving while the crew can see his back.
  const porch = leg === 'back' && i >= 3 && p[2] < -367 && p[2] > -384;
  n[k + 'held'] = blind || splits ? (n[k + 'held'] ?? 0) + 3 : 0;
  const pause = !crossing && ((ahead && d >= (porch ? 8 : 5.4)) || ((blind || splits) && (n[k + 'held'] <= HOLDS || unseen > 27)));
  if (pause || (n[k + 'wait'] && !arrived && ahead)) {
    e.pace = 0;
    n[k + 'wait'] = 1;
  } else {
    n[k + 'wait'] = 0;
    // On the way down the jacket keeps up with a jog. Ease
    // back to a walk if the listener falls behind before a turn.
    const morning = n['lead/down'] ? Math.max(1.6, PACE.jog - 0.6 * Math.max(0, d - 3)) : 1.6;
    e.pace = quiet ? morning : ahead ? Math.max(1.6, 5.5 - 0.8 * Math.max(0, d - 2)) : 5.5;
  }
  if (visible && ahead && !fighting && d > 1.6 && d <= 7) directions(c, leg, i, p, q, path[i]);
}
function holdFireLane(c: C) {
  const who = leader(c), h = c.person(who);
  if (!h) return false;
  for (const p of c.players) {
    if (p.health <= 0 || (!p.aiming && c.posture(p.id) !== 'fire')) continue;
    const dx = h.position[0] - p.position[0], dz = h.position[2] - p.position[2],
      sx = Math.sin(p.yaw), sz = Math.cos(p.yaw),
      forward = -dx * sx - dz * sz, side = dx * sz - dz * sx;
    if (forward >= -1.5 && Math.abs(side) <= 2.2 + Math.max(0, forward) * 0.06) {
      c.counters['lead/holdUntil'] = c.tick + 9;
      break;
    }
  }
  if (c.tick > (c.counters['lead/holdUntil'] ?? -1)) return false;
  if (host(c).s.errands[who]) c.act({ person: who, mode: 'wait' });
  return true;
}
/** A running start in the gallery carries him past the stair opening
 * into the monitor. Pick up the pace as he makes the turn itself. */
export function leadOut(c: C) {
  const n = c.counters;
  if (!n['lead/down'] && c.near(STAIR_DOOR, 2.25)) {
    n['lead/down'] = 1;
    c.act({ pace: 'run' });
  }
  if (n['lead/down'] || c.elapsed > 24) leave(c, true);
}
export function leave(c: C, quiet = false) {
  if (holdFireLane(c)) return;
  escort(c, quiet ? QUIET : OUTSIDE, quiet ? 'flat' : 'home', quiet);
}
export function guide(c: C) {
  if (c.used('leads')) return back(c);
  // A shot from the far side of the lot crosses the doorway before
  // anybody raises a rifle. Keep low during the charge, including reloads.
  if (c.elapsed < 22 && c.players.some(p => p.health > 0 && busy(c, p.position, 32))) {
    const h = c.person(leader(c)), way = h && host(c).s.errands[h.id]?.way, z = way && way[way.length - 1], x = way && way[way.length - 3];
    // Not half way in: there he lay in the passage itself, before the rifle of whoever went past.
    if (x !== undefined && z !== undefined && [NOOK, IN.runner0].some((q) => flat([x, 0, z], q) < 2.5)) return;
    if (h && h.mode !== 'hide' && h.mode !== 'carry') c.act({ person: h.id, mode: 'hide' });
    return;
  }
  // The first gun and the charge belong together. When the party commits
  // to the deck instead, the same person joins them by that entrance.
  if (holdFireLane(c) || c.elapsed < 3) return;
  if (c.counters['flow/club'] !== undefined && !atClub(c) &&
    c.players.some(p => p.health > 0 && flat(p.position, ENTRY[2]) < 19 && clear(c, p.position, ENTRY[2]))) {
    for (const a of direction(c, lines.glass)) c.act(a);
  }
  const outside = c.counters['flow/pool'] !== undefined || c.counters['flow/yard'] !== undefined;
  escort(c, outside ? POOL : CROSSING, outside ? 'deck' : 'there');
}
export function back(c: C) {
  if (holdFireLane(c)) return;
  escort(c, ROUND, 'back');
}
/** The mechanic calls once if everybody leaves. After that, the starter carries from the bonnet. */
export function alarm(c: C, beside: boolean) {
  const n = c.counters;
  if (beside) return void (n['truck/left'] = c.tick);
  if (c.tick - (n['truck/left'] ??= c.tick) < 5 * 30) return;
  n['truck/left'] = c.tick + 7 * 30;
  for (const a of direction(c, lines.idleTruck)) c.act(a);
  c.act({ signal: 'truck/cranks' });
}

/** So near a soldier has to be, so near the next box, so long until the next one for the same person. */
const NEAR = 26, REACH = 6, PAUSE = 12 * 30, SCARCE = 40 * 30, /** With no round left at all. */ EMPTY = 5 * 30, HAND = 4 * 30, ON_FOOT = 90 * 30;
/** Nobody stands among them with an empty gun and nothing to do: whoever has less than one magazine for all his guns together finds a box on his way, a few steps off. (At a third he stood there with five rounds in the wrong gun, and nothing came for a minute.) */
export function feed(c: C) {
  if (c.tick % 10) return;
  const g = host(c), { s, land, world } = g,
    { army } = s,
    v = army.view;
  c.players.forEach((p, i) => {
    const kit = s.kit[i],
      key = 'feed/' + p.id;
    if (p.health <= 0 || p.vehicle !== null || !land) return;
    let left = 0,
      full = 0;
    kit.guns.forEach((w, k) => {
      // A gun that lies somewhere is no help, and neither are the shells for it: with 21 of them for a lost shotgun he ran about for four minutes with an empty pistol.
      if (!WEAPON_STATS[w].reload.length || (k !== kit.slot && kit.clips[k] < 0)) return;
      left += k === kit.slot ? p.ammo + p.reserve : Math.max(0, kit.clips[k]) + kit.spare[k];
      full = Math.max(full, WEAPON_STATS[w].magazine);
    });
    // On the road the truck is the answer. With a full gun people stood and fought there for minutes instead of getting on.
    const scarce = g.mission.supplies && g.mission.supplies !== 'full', pause = s.objective?.id === 'drive' ? ON_FOOT : scarce ? SCARCE : PAUSE, dry = 'feed/dry/' + p.id;
    if (left || !full) delete c.counters[dry];
    // Where little lies about he counts his rounds, looks for more, or uses his hands. Only an empty gun is answered.
    if (!full || left >= (scarce ? 1 : full) || (left && (c.tick < (c.counters[key] ?? 0) || s.pickups.some((q) => q.reward === 'ammo' && flat(q.position, p.position) < REACH)))) return;
    let near = false;
    for (let k = 0; k < v.count && !near; k++) near = army.hp[k] > 0 && !v.pose[k] && flat([v.x[k], 0, v.z[k]], p.position) < NEAR;
    if (!near) return;
    // In the pool there is nowhere to put a box, and a friend may have been quicker. Four seconds without a round are enough: a magazine goes from hand to hand.
    if (!left && c.tick - (c.counters[dry] ??= c.tick) >= HAND) {
      const slot = [kit.slot, ...kit.guns.keys()].find((k) => WEAPON_STATS[kit.guns[k]].reload.length && (k === kit.slot || kit.clips[k] >= 0))!, weapon = kit.guns[slot], amount = handful(weapon, g.mission.supplies) ?? 2 * WEAPON_STATS[weapon].magazine;
      if (slot === kit.slot) p.reserve += amount;
      else kit.spare[slot] += amount;
      host(c).events.push({ type: 'supply', player: p.id, reward: 'ammo', amount, weapon });
      return void delete c.counters[dry];
    }
    if (c.tick < (c.counters[key] ?? 0) - (left ? 0 : pause - EMPTY)) return;
    const goal = s.objective?.target ?? p.position,
      way = Math.atan2(goal[0] - p.position[0], goal[2] - p.position[2]),
      // With nothing left at all it lies at his feet: from four metres on he takes it by himself.
      far = left ? 5 : 2.6;
    let best = -1,
      score = -Infinity;
    // On his way if possible, and not where he is looking: a box does not come out of nothing before anybody's eyes.
    for (let k = 0; k < 24; k++) {
      const turn = way + (k * Math.PI) / 12,
        at: Vec3 = [p.position[0] + Math.sin(turn) * far, p.position[1], p.position[2] + Math.cos(turn) * far],
        cell = land.near(at, 1);
      if (cell < 0 || Math.abs(land.y[cell] - p.position[1]) > 0.8 || world.covered(p.position[0], p.position[1] + 1, p.position[2], land.x[cell], land.y[cell] + 0.5, land.z[cell])) continue;
      const seen = c.players.some((q) => q.health > 0 && -Math.sin(q.yaw) * (at[0] - q.position[0]) - Math.cos(q.yaw) * (at[2] - q.position[2]) > 0.55 * flat(at, q.position)),
        value = Math.cos(turn - way) - (seen ? 4 : 0);
      if (value > score) [best, score] = [cell, value];
    }
    if (best < 0) return;
    c.counters[key] = c.tick + pause;
    c.act({ reward: 'ammo', at: [land.x[best], land.y[best], land.z[best]] });
  });
}
export const feedBeat = { id: 'feed', when: (c: C) => (feed(c), false), actions: [] };
