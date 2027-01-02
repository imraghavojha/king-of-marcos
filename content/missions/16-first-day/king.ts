import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { hidden } from '../../../src/sim/director.ts';
import { turnTo } from '../../../src/sim/lure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since, user } from '../06-home-court/host.ts';
import { areas, CLASS, corridorStarts, CROSSING, RIDGE, ROOF_SEAT, ROUND, STOPS } from './places.ts';
import type { Campaign } from '../campaign.ts';
import { FRIENDS, here } from './friends.ts';
import { hour, slots } from './night.ts';
import { lines } from './lines.ts';

type C = MissionContext;
/** Seconds of pulling until each of them is through. Two pairs of hands are twice as fast. */
export const LITTER = 7, HORSE = 17, LAST = 23, ALL = 26;
/** So long nobody else touches it, so that leaving it is something one has decided. And so long after somebody has let go. */
const ALONE_AT_ROPE = 14,
  /** How long the surgeon waits before calling to somebody on the roof. */
  SAYS_HOW = 6,
  /** The first of those who were freed takes hold behind him, and then one after the other. */
  FIRST = 2, NEXT = 2.6;

/** Nobody in this house fights any more. */
export function truce(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && !a.boss[i]) pose(g, i, 'sit');
  // A captain nobody has beaten in the Quad comes after you, and the truce is for him as well. He puts his hands down, and once nobody looks he has gone.
  for (const name of a.groups) if (name.startsWith('captain/')) for (const i of slots(c, name)) {
    if (!(a.hp[i] > 0)) continue;
    [a.wind[i], a.special[i], a.delay[i], a.passive[i], a.steady[i], a.calm[i]] = [0, 0, 30, 1, 4e9, 1];
    v.pose[i] = 3;
    if (hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
  }
  g.s.missiles = g.s.missiles.filter((m) => !m.enemy);
}
/** Open the two ladder wells. The long ladder also goes through two
 * landings and the attic stair before reaching the tiles. Keep the
 * neighbouring structure intact when removing just the intersecting bays. */
function hatch(c: C) {
  const { world } = host(c), found = new Map<number, Set<number>>();
  for (const { center: [x, y, z] } of [areas.walk, areas.ladder]) {
    for (const dz of [-0.55, 0, 0.55]) for (const dx of [-0.55, 0, 0.55]) {
      for (let h = y + 0.55; h < 23.4; h += 2) {
        const i = world.ray(x + dx, h, z + dz, 0, 1, 0, 2);
        if (i < 0) continue;
        const { panel, b, id } = world.boxes[i];
        if (b === RIDGE || (panel.kind !== 'roof' && panel.kind !== 'floor' && panel.kind !== 'stair')) continue;
        if (!found.has(b)) found.set(b, new Set());
        found.get(b)!.add(id);
      }
    }
  }
  for (const [collapse, panels] of found) c.act({ collapse, panels: [...panels], alone: true });
}
/** The next point on the way up that nobody has reached. */
export function wayUp(c: C): Vec3 | null {
  const { counters } = c;
  // Sitting down is an answer. Asking for directions again must not
  // point anyone back at the rope after the crew has chosen.
  if (counters.sits !== undefined || counters.leaves !== undefined || counters['said/hand'] !== undefined) return null;
  const onRoof = c.players.find((p) => p.health > 0 && p.position[1] > 22);
  if (onRoof) {
    // Cross the ridge south of the open ladder well, on the same boards as the king.
    if (onRoof.position[0] > 0) return ridge[2];
    if (onRoof.position[0] > -4.4) return ridge[4];
    return counters['rope/out'] !== undefined ? areas.rope.center : areas.king.center;
  }
  // First he himself. Then the ladder of his own men, straight up to the ridge.
  if ((counters.round ?? 0) >= LENGTH || counters['king/dead'] !== undefined) return areas.ladder.center;
  const [i] = slots(c, 'king'), v = host(c).s.army.view;
  return i === undefined ? areas.ladder.center : [v.x[i], v.y[i], v.z[i]];
}
// Walk all the way to the first rung. At the other end the ridge has a gap
// for the hatch. Go round it on the boards on the south side.
const hall = [...ROUND, areas.ladder.center];
const ridge: Vec3[] = [[10.5, 23.2, -12.75], [8.9, 23.22, -12.27], [-1.55, 23.22, -10.9],
  [-2.96, 23.22, -9.12], [-4.95, 23.22, -8.86], [-6.38, 23.22, -10.26], [-7.4, 23.22, -10.3]];
const legs = hall.slice(1).map((p, i) => Math.hypot(p[0] - hall[i][0], p[2] - hall[i][2])), LENGTH = legs.reduce((a, b) => a + b, 0);
/** Metres a second: beside his wounded, on the rungs. Seconds at each thing he lays down, and until he goes on alone. */
const STROLL = 1.6, CROSS = 2.25, RUNGS = 2.9, LAYS_DOWN = 2.1, ALONE = 9;
/** One walks beside him. He waits for whoever stays behind, but not for ever. True: he is up there. */
function round(c: C, i: number): boolean {
  const g = host(c), v = g.s.army.view, { counters } = c, d = counters.round ?? 0, foot = areas.ladder.center;
  if (counters.above !== undefined) return true;
  const above = () => {
    turnTo(g, i, 1.4, 0.2);
    v.anim[i] = anim.idle;
    v.phase[i] = 0;
    counters.round = LENGTH;
    mark(c, 'above');
    return true;
  };
  // A party already on the roof at the start has come up the other way.
  // Once the king is on the ladder, being a few rungs higher mustn't skip the walk.
  if (!d && v.y[i] > 22) return above();
  if (d >= LENGTH) {
    const top = ridge[0][1] - foot[1];
    if ((counters.rungs ?? 0) < top) {
      const high = counters.rungs = Math.min(top, (counters.rungs ?? 0) + RUNGS / 30);
      // placed: fixed to the ladder as each rung takes his weight, at RUNGS metres per second.
      [v.x[i], v.y[i], v.z[i]] = [foot[0], foot[1] + high, foot[2]];
      g.s.army.climb[i] = 1;
      turnTo(g, i, 1.4, 0.16);
      [v.anim[i], v.phase[i]] = [anim.climb, (high * 0.9) % 1];
      return false;
    }
    // A crowd on the boards may stop him. Advance the next mark only as he reaches it.
    const distance = (counters.ridgeWalk ?? 0) + STROLL / 30;
    let remaining = distance;
    for (let j = 1; j < ridge.length; j++) {
      const [x, y, z] = ridge[j - 1], [u, h, w] = ridge[j], length = Math.hypot(u - x, w - z);
      if (remaining > length) { remaining -= length; continue; }
      const t = remaining / length;
      const dx = x + (u - x) * t - v.x[i], dz = z + (w - z) * t - v.z[i];
      const step = Math.min(1, STROLL / (30 * Math.max(0.001, Math.hypot(dx, dz))));
      v.x[i] += dx * step; v.z[i] += dz * step;
      if (step === 1 || Math.hypot(dx, dz) < 0.1) counters.ridgeWalk = distance;
      v.y[i] = y + (h - y) * t;
      const turn = Math.atan2(x - u, z - w) - v.yaw[i];
      v.yaw[i] += Math.max(-0.18, Math.min(0.18, Math.atan2(Math.sin(turn), Math.cos(turn))));
      // Keep hold of the top rung through the step over the open well.
      // Rise above the lip, then take weight on the boards before walking.
      const over = 0.8;
      if (distance < over) {
        v.y[i] += 0.14 * Math.sin(Math.PI * distance / over);
        g.s.army.climb[i] = 1;
        v.anim[i] = anim.climb;
        v.phase[i] = (top * 0.9 + 0.5 * distance / over) % 1;
      } else {
        v.anim[i] = anim.walk;
        v.phase[i] = ((distance - over) / 1.7) % 1;
      }
      return false;
    }
    return above();
  }
  let n = 0, rest = d;
  while (n < legs.length - 1 && rest > legs[n]) rest -= legs[n++];
  const p = hall[n], q = hall[n + 1], t = rest / legs[n], x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t;
  const dx = x - v.x[i], dz = z - v.z[i], gap = Math.hypot(dx, dz);
  const step = Math.min(1, STROLL / (30 * Math.max(0.001, gap)));
  v.x[i] += dx * step; v.z[i] += dz * step;
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], 0.6);
  turnTo(g, i, Math.atan2(p[0] - q[0], p[2] - q[2]), 0.14);
  const k = STOPS.findIndex((at, j) => d >= at && !(since(c, 'king/lays/' + j) > LAYS_DOWN)), beside = c.near([x, 0.02, z], 6);
  if (k >= 0) {
    if (mark(c, 'king/lays/' + k)) c.act({ signal: 'king/lays/' + k });
    v.anim[i] = anim.kneel;
    v.phase[i] = 0;
    return false;
  }
  counters.waits = beside ? 0 : (counters.waits ?? 0) + 1;
  // Nobody comes near him at all: then he goes his round alone.
  const goes = (since(c, 'met') > 1.5 && (beside || counters.waits > ALONE * 30)) || since(c, 'house') > 25;
  if (goes && gap < 0.1) counters.round = d + STROLL / 30;
  [v.anim[i], v.phase[i]] = goes ? [anim.walk, (c.tick % 34) / 34] : [anim.idle, 0];
  if (counters.round >= LENGTH) {
    // He asks while he has a hand on the ladder. What one answers is a deed, up there.
    if (mark(c, 'asked')) c.act(lines.ask);
  }
  return false;
}

/** Whoever was set free is up here as well. While one of the players holds the rope they take hold behind him, and one of each place says a word. */
function behind(c: C, freed: Campaign['freed']) {
  const theirs = FRIENDS.filter((f) => here(f, freed)), k = Math.floor((c.counters.pull - FIRST) / NEXT), f = theirs[k];
  if (k < 0 || !f || !mark(c, 'rope/with/' + f.id)) return;
  c.act({ signal: 'rope/with/' + f.id });
  const word = lines.rope[f.id as keyof typeof lines.rope];
  if (word) c.act(word);
}

/** He has the key down, and it is not for a friend who lies beside the rope or for a thing he works at. */
const pulls = (g: ReturnType<typeof host>, p: PlayerState) => {
  const grip = g.s.kit[g.playerIndex(p.id)]?.grip;
  return p.health > 0 && !!((p.motion?.buttons ?? 0) & Button.use) && (grip === undefined || grip === 'spent');
};
/** What one answers up there. */
const chosen = (c: C) => c.counters.leaves !== undefined || c.counters.sits !== undefined || c.counters['said/hand'] !== undefined || c.used('bench');
export function king(c: C, freed: Campaign['freed']) {
  const g = host(c), { s } = g, a = s.army, v = a.view, { counters } = c;
  if (mark(c, 'house')) {
    hatch(c);
    c.act({ ladder: 'household', state: 'enable' });
    c.act({ ladder: 'hatch', state: 'enable' });
    c.act({ setProp: 'rope', active: false });
    const roof = c.players.some((p) => p.health > 0 && p.position[1] > 22);
    c.act({ spawn: { unit: 'boss', boss: 'king', at: roof ? areas.king.center : ROUND[0], group: 'king', passive: true, pose: 'guard', yaw: 1.4, contingent: 'household' } });
    c.act({ setProp: 'bench', active: false });
    c.act({ signal: 'house/ward' });
    mark(c, 'sky');
  }
  truce(c);
  hour(c, 8.3, 0.004);
  const [i] = slots(c, 'king');
  // A missing actor follows the surgeon's branch just like a fallen king.
  const alive = i !== undefined && a.hp[i] > 0;
  if (alive) {
    a.wind[i] = a.special[i] = 0;
    a.delay[i] = 3;
    a.climb[i] = 0;
    a.passive[i] = 1;
    a.steady[i] = 4e9;
    a.calm[i] = 1;
    // Not a target: he stands there with his hands open.
    v.pose[i] = counters.leaves === undefined ? 3 : 0;
  }
  const up = c.players.filter((p) => p.health > 0 && p.position[1] > 22), there = alive && counters.leaves === undefined ? round(c, i) : true;
  if (alive && a.hp[i] < a.max[i] && mark(c, 'king/hurt')) {
    c.act(lines.shot);
    c.act({ signal: 'king/hurt' });
  }
  if (!alive && counters['king/crossed'] === undefined && mark(c, 'king/dead')) {
    c.act({ signal: 'king/dead' });
    // Before his turn the rope is still needed. After it he has taken his last steps, and everybody has seen it.
    c.act(counters.leaves === undefined ? lines.dead : lines.fallen);
    mark(c, 'asked');
  }
  // Once he starts climbing, or the surgeon has taken over, the
  // people still below need the ladder. Do not talk over the death.
  // First he asks, then somebody calls where the ladder is.
  if (!up.length && (alive ? (counters.round ?? 0) >= LENGTH && since(c, 'asked') > 5 : since(c, 'king/dead') > 4) && mark(c, 'said/roofLadder')) c.act(lines.roofLadder);
  if (alive && (up.length || c.near([v.x[i], v.y[i], v.z[i]], 7)) && mark(c, 'met')) c.act(lines.king);
  // He waits until he has their attention. A gun in his face does not count.
  if (alive && there && counters.asked === undefined) {
    const heard = up.some((p) => !p.aiming && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 6);
    counters.offer = heard ? (counters.offer ?? 0) + 1 : (counters.offer ?? 0);
    if ((counters.offer > 90 || since(c, 'met') > 26) && mark(c, 'asked')) c.act(lines.ask);
  }
  // Nobody has come up. Then his own men have to do it, and it does not wait for ever.
  if (counters.asked === undefined && since(c, 'house') > 70 && mark(c, 'asked')) c.act(lines.ask);
  if (s.objective?.id === 'king' && !up.length && counters.asked !== undefined && !chosen(c))
    s.objective.goal = 'Climb the roof ladder';
  if (counters.asked === undefined || (!there && !up.length && counters['rope/out'] === undefined && since(c, 'asked') < 22)) return;
  if (mark(c, 'rope/out')) {
    c.act({ setProp: 'rope', active: true });
    c.act({ setProp: 'bench', active: alive });
    c.act({ signal: 'rope/out' });
    c.act({ checkpoint: true });
  }
  // Nobody sits down beside a dead man, or once the others have begun to pull: there is no scene for it any more.
  const bench = c.prop('bench');
  if (bench?.active && (!alive || counters.pull) && !c.used('bench')) c.act({ setProp: 'bench', active: false });
  // The bench is a choice too. Once somebody answers, the procession is the focus, and there is nothing left to tell him.
  if (s.objective && (up.length || chosen(c))) s.objective.goal = chosen(c) ? '' : bench?.active ? 'Take rope or sit' : 'Take the rope';
  if (counters.gone !== undefined) {
    if (s.objective) s.objective.progress = 1;
    return;
  }
  // One touch starts the crossing. Two people holding it still speed the line up.
  const [x, y, z] = areas.rope.center;
  // Only the press that took the rope counts as the answer. Helping up a friend who lay beside it used to make the choice for everybody.
  const hands = c.used('bench') || !c.used('rope') ? 0 : Math.min(2, c.players.filter((p) => pulls(g, p) && Math.hypot(p.position[0] - x, p.position[1] - y, p.position[2] - z) < 3.4).length), held = hands > 0;
  if (held && counters.sits === undefined && !c.used('bench') && mark(c, 'said/hand')) {
    c.act({ setProp: 'bench', active: false });
    c.act(lines.hand);
    c.act({ signal: 'sky/arrows-rise' });
  }
  // Or somebody sits down beside him, and leaves it to those whose friends they are. That is an answer as well.
  if (c.used('bench') && mark(c, 'sits')) {
    if (s.objective) s.objective.target = null;
    // The use radius reaches past both ends of the bench. Seat only the
    // person who chose it. Do not pull their friends up from the stairs.
    const [bx, by, bz] = areas.bench.center;
    // He may have pressed from two steps away and walked up to it, and then the key is up again.
    const sitter = user(c, 'bench') ?? up.find((p) => ((p.motion?.buttons ?? 0) & Button.use) &&
      Math.hypot(p.position[0] - bx, p.position[1] - by - 0.65, p.position[2] - bz) < 1.7);
    if (sitter && !counters.pull && alive) {
      // placed: only the player using the bench sits at the opening cut of film/beside.
      sitter.position = [...ROOF_SEAT.origin];
      sitter.velocity = [0, 0, 0];
      sitter.motion = newMotion();
      sitter.stance = 'stand';
      sitter.yaw = ROOF_SEAT.yaw;
      c.act({ signal: 'film/beside' });
    }
    c.act({ setProp: 'bench', active: false });
    c.act({ setProp: 'rope', active: false });
    c.act({ signal: 'sky/arrows-rise' });
  }
  const sits = counters.sits !== undefined;
  // Counted from when somebody is up here to be told.
  counters.beside = held || !up.length ? 0 : (counters.beside ?? 0) + 1;
  const touched = counters['said/hand'] !== undefined;
  if (!sits && !touched && alive && counters.beside > SAYS_HOW * 30 && mark(c, 'said/how')) c.act(lines.idleRope);
  // Crossing the boards is still an approach. Give a moving player time to reach either choice.
  if (!counters.pull && up.some((p) => Math.hypot(p.velocity[0], p.velocity[2]) > 0.5)) counters['rope/approach'] = c.tick;
  const idleFrom = counters['rope/approach'] ?? counters['rope/out'];
  const helping = touched || sits || !!counters.pull || c.tick - idleFrom > ALONE_AT_ROPE * 30;
  counters.pull = (counters.pull ?? 0) + (helping ? Math.max(1, hands) : 0) / 30;
  if (touched && !sits) behind(c, freed);
  if (s.objective) s.objective.progress = Math.min(1, counters.pull / ALL);
  if (counters.pull > LITTER && mark(c, 'litter')) {
    c.act({ signal: 'sky/litter' });
    // If his men had to take over and everyone is still below the roof,
    // let the crew see the crossing. Anyone at the rope keeps control.
    if (!up.length && !sits && !touched && alive) c.act({ signal: 'film/absent' });
  }
  if (counters.pull > HORSE && mark(c, 'horse')) {
    c.act({ signal: 'sky/unridden-horse' });
    c.act(lines.horse);
  }
  if (alive && counters.pull > LAST && mark(c, 'king/last')) c.act(lines.last);
  // Two pull faster than he can climb. He still comes up and crosses the roof first.
  if (counters.pull < ALL || (alive && counters.above === undefined)) return;
  mark(c, 'leaves');
  if (alive) {
    // Turn into the same file as the wounded before the opening in the roof.
    const x = v.x[i], z = v.z[i], [u, h, w] = CROSSING[1], d = Math.hypot(u - x, w - z);
    if (d > 0.5 && since(c, 'leaves') < 14) {
      // Once the file is through he walks briskly across the open boards.
      const step = CROSS / 30, dx = x < -5.8 ? -5.72 - x : u - x, dz = x < -5.8 ? -11.89 - z : w - z;
      const k = step / Math.hypot(dx, dz);
      v.x[i] += dx * k;
      v.z[i] += dz * k;
      v.y[i] += ((h - v.y[i]) * step) / d;
      turnTo(g, i, Math.atan2(-dx, -dz), 0.14);
      v.anim[i] = anim.walk;
      v.phase[i] = (v.phase[i] + step / 1.7) % 1;
      return;
    }
    mark(c, 'king/crossed');
    c.retire(v.id[i], true);
    c.act({ signal: 'king/crossed' });
  }
  // Nobody closes the sky over that sentence.
  if (since(c, 'king/dead') >= 0 && since(c, 'king/dead') < 4) return;
  mark(c, 'gone');
}
/** The rope is still in somebody's hands. Letting go closes the sky. Holding on for five seconds more does not quite. */
export function release(c: C) {
  const { counters } = c, t = since(c, 'gone');
  if (t < 0 || counters.sky2 !== undefined) return;
  const [x, y, z] = areas.rope.center;
  const held = c.players.some((p) => pulls(host(c), p) &&
    Math.abs(p.position[1] - y) < 2.5 && Math.hypot(p.position[0] - x, p.position[2] - z) <= 5);
  if (held && t < 5) return;
  counters.sky2 = c.tick;
  if (t < 5) c.act({ weaponsLowered: true, allowRaise: false });
  c.act({ signal: t >= 5 ? 'sky/thread' : 'sky/closes' });
  c.act({ setProp: 'rope', active: false });
  c.act({ setProp: 'bench', active: false });
}

/** The one beside him, the one behind him, and with four of you the one of a classmate, who then has none. */
const CHAIRS = [CLASS.own, CLASS.crew[1], CLASS.crew[2], CLASS.crew[0]];
/** Everybody has a chair, nobody has two, and whoever comes back while it goes on gets a free one. Nobody lies on the floor of a lecture either. */
function seats(c: C, first?: PlayerState) {
  const { s } = host(c), { counters } = c, key = (p: PlayerState) => 'class/chair/' + p.id;
  for (const p of first ? [first, ...s.players.filter((q) => q !== first)] : s.players) {
    // The chair is solid now, and would lift whoever sits in it onto its seat.
    if (counters[key(p)] !== undefined) { p.position = [...CHAIRS[counters[key(p)]]]; p.velocity = [0, 0, 0]; continue; }
    const taken = s.players.map((q) => counters[key(q)]), free = CHAIRS.findIndex((_, k) => !taken.includes(k));
    if (free < 0) return;
    counters[key(p)] = free;
    const k = s.kit[s.players.indexOf(p)];
    // placed: film/lesson cuts to everyone seated in the classroom.
    p.position = [...CHAIRS[free]];
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    p.stance = 'stand';
    p.health = Math.max(p.health, 100);
    p.yaw = CLASS.yaw;
    k.bleed = k.rescue = 0;
  }
  // Whoever has gone for good leaves his to the next.
  for (const id of [0, 1, 2, 3]) if (counters['class/chair/' + id] !== undefined && !s.players.some((p) => p.id === id)) delete counters['class/chair/' + id];
}
/** Half past nine. */
export function morning(c: C) {
  const g = host(c), { s } = g;
  if (mark(c, 'class')) {
    s.players.forEach((p, i) => {
      p.position = [...corridorStarts[i % corridorStarts.length]];
      p.velocity = [0, 0, 0];
      p.motion = newMotion();
      p.stance = 'stand';
      p.health = 100;
      p.vehicle = null;
      p.yaw = CORRIDOR_YAW;
      delete p.carrying;
      s.kit[i].bleed = s.kit[i].rescue = 0;
    });
    s.pickups.length = s.missiles.length = s.smoke.length = s.people.length = 0;
    c.act({ signal: 'class/begins' });
  }
  // The first half of the scene still needs the kneeling host.
  if (since(c, 'class') > 7.35 && mark(c, 'empty')) {
    const { view } = s.army;
    for (let i = 0; i < view.count; i++) if (s.army.hp[i] > 0) c.retire(view.id[i], true);
    view.count = 0;
    s.hour = 9.42;
    c.act({ signal: 'class/fluorescents' });
  }
  if (c.near('door', 4.5) && mark(c, 'said/coming')) c.act(lines.coming);
  if (c.used('seat') && mark(c, 'seated')) {
    // The first one takes the chair beside the free one. For each of the others there is a chair as well, and the film begins with all of them on theirs.
    // That is whoever pressed the key, and not a friend who stands nearer or lies there.
    const [x, , z] = areas.seat.center, far = (p: PlayerState) => (p.health > 0 ? 0 : 99) + Math.hypot(p.position[0] - x, p.position[2] - z);
    seats(c, user(c, 'seat') ?? [...s.players].sort((p, q) => far(p) - far(q) || p.id - q.id)[0]);
    c.act({ signal: 'film/lesson' });
    c.act({ signal: 'class/bag-under-chair' });
  }
  if (c.counters.seated !== undefined) seats(c);
  if (since(c, 'seated') > 3.2 && mark(c, 'said/seat')) c.act(lines.seat);
  if (since(c, 'seated') > 6 && mark(c, 'said/free')) c.act(lines.free);
  if (since(c, 'seated') > 11.5 && mark(c, 'said/reading')) c.act(lines.reading);
}
/** Along the corridor, towards the door of 201. */
export const CORRIDOR_YAW = -1.438;
