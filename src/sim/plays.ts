import { openPiece } from './heave.ts';
import { strike } from '../shared/movement.ts';
import type { Game } from './index.ts';
import type { BigStep, Play } from './mission.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { start as onLine } from '../shared/stunts.ts';
import { inside } from './region.ts';
import { anim as A, counter } from './state.ts';
import { hurt, wound } from './combat.ts';
import { gait } from '../shared/gait.ts';
import { fit } from '../shared/stride.ts';
import { gather } from './legs.ts';

// What happens in a step of a big moment when nothing collapses: somebody is right behind you, they search a metre away,
// you hold a door, they carry you off, a ring of men closes, you have a friend across your shoulders.
// Each is a small game of its own. It ends well, and the moment goes on, or it is lost, and the step begins again.

export interface PlayState {
  /** Ticks since it began. */
  t: number;
  done: boolean;
  /** Men under the hand of the story, by slot: where they are. The army has moved them already, and is overruled. */
  men: Record<number, Vec3>;
  /** chase: where the last player has run, and how far behind they are. */
  trail: Vec3[];
  gap: number;
  /** hide: 0 to 1 how sure they are. hold: how far the door is open. burden: ticks until somebody dares. */
  level: number;
  next: number;
  /** By player: breath left, or how loose he has got, 0 to 1. */
  own: Record<number, number>;
  /** By player: his buttons a tick ago. */
  last: Record<number, number>;
}
export type Outcome = 'done' | 'lost' | undefined;
export const newPlay = (): PlayState => ({ t: 0, done: false, men: {}, trail: [], gap: 6, level: 0, next: 0, own: {}, last: {} });

const alive = (p: PlayerState) => p.health > 0 && p.stance !== 'dead';
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const at = (g: Game, place: string | Vec3): Vec3 => g.point(place);
const within = (g: Game, p: Vec3, place: string | Vec3, r = 2.5) => (typeof place === 'string' ? inside(g.mission.areas[place], ...p) : flat(p, place) < r && Math.abs(p[1] - place[1]) < 2);
const speed = (p: PlayerState) => Math.hypot(p.velocity[0], p.velocity[2]);

/** Living men of a group, always in the same order. */
function men(g: Game, group: string) {
  const a = g.s.army, code = a.groups.indexOf(group), out: number[] = [];
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) out.push(i);
  return out;
}
/** Puts a man where the story wants him, a step at a time, and keeps his own ideas out of it. */
export function lead(g: Game, play: Pick<PlayState, 'men'>, i: number, to: Vec3, pace: number, anim?: number, yaw?: number) {
  const a = g.s.army, b = a.view, w = g.world, from = (play.men[i] ??= [b.x[i], b.y[i], b.z[i]]);
  if (a.stun[i] || a.thrown[i]) {
    // Hit or knocked over he is his own man again for a moment.
    play.men[i] = [b.x[i], b.y[i], b.z[i]];
    return 0;
  }
  const dx = to[0] - from[0], dz = to[2] - from[2], d = Math.hypot(dx, dz), step = Math.min(d, gather(g, i, dx, dz, pace) / 30);
  if (d > 0.01) {
    const x = from[0] + (dx / d) * step, z = from[2] + (dz / d) * step, floor = w.groundHeight(x, z, Math.max(from[1], to[1]) + 0.7);
    from[0] = x;
    from[2] = z;
    from[1] = floor > from[1] - 3 ? floor : from[1] - 0.3;
  }
  b.x[i] = from[0];
  b.y[i] = from[1];
  b.z[i] = from[2];
  b.pose[i] = 0;
  a.wind[i] = a.special[i] = a.coast[i] = a.hold[i] = a.panic[i] = a.vy[i] = 0;
  a.delay[i] = Math.max(a.delay[i], 15);
  const moving = step * 30;
  b.yaw[i] = yaw ?? (d > 0.05 ? Math.atan2(-dx, -dz) : b.yaw[i]);
  const want = anim ?? (moving > 3 ? A.run : moving > 0.2 ? A.walk : A.brace);
  if (b.anim[i] !== want) b.phase[i] = 0;
  b.anim[i] = want;
  b.phase[i] = (b.phase[i] + (0.65 + moving * 0.22) / 30) % 1;
  return d;
}
function say(g: Game, what: string, place?: Vec3) {
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'play/' + what, ...(place && { at: [...place] as Vec3 }) });
}
function tell(p: PlayerState, kind: Play['kind'], value: number, danger: number) {
  const round = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 50) / 50;
  p.play = { kind, value: round(value), danger: round(danger) };
}

/** They run where he ran, so there is always a way. Fast, they fall back a little. Slow, they are there. */
function chase(g: Game, play: PlayState, def: Extract<Play, { kind: 'chase' }>, crew: PlayerState[]): Outcome {
  const list = men(g, def.group), [near, far] = def.gap ?? [2.6, 7];
  if (!list.length) return 'done';
  const b = g.s.army.view, first = play.men[list[0]] ?? [b.x[list[0]], b.y[list[0]], b.z[list[0]]];
  // The last of them is the one they are after.
  const prey = crew.reduce((q, p) => (flat(p.position, at(g, def.to)) > flat(q.position, at(g, def.to)) ? p : q)), { trail } = play;
  if (!trail.length) {
    const d = flat(first, prey.position), n = Math.max(1, Math.ceil(d / 0.5));
    for (let k = 0; k <= n; k++) trail.push(first.map((v, i) => v + ((prey.position[i] - v) * k) / n) as Vec3);
    play.gap = d;
  }
  const end = trail[trail.length - 1], moved = flat(end, prey.position);
  if (moved > 0.4) trail.push([...prey.position]);
  if (trail.length > 160) trail.splice(0, 40);
  // A runner is worth fear, not death: the gap breathes between near and far, and closes at once on somebody who dawdles.
  const pace = speed(prey), breathing = near + (far - near) * (0.5 + 0.5 * Math.sin(play.t / 47)) * Math.min(1, pace / fit(6)), want = pace < fit(2.4) && play.t > 30 ? 0.8 : breathing;
  play.gap += Math.max(-(pace < fit(2.4) ? 3.4 : 1.8) / 30, Math.min(1.6 / 30, want - play.gap));
  list.forEach((i, k) => {
    // Along the trail, one behind the other, each a little to his own side.
    let left = play.gap + k * 0.9, j = trail.length - 1, from: Vec3 = prey.position, to = trail[j];
    while (j > 0 && left > flat(from, to)) {
      left -= flat(from, to);
      from = to;
      to = trail[--j];
    }
    const d = flat(from, to) || 1, share = Math.min(1, left / d), side = (k % 3 - 1) * 0.45;
    const x = from[0] + (to[0] - from[0]) * share, z = from[2] + (to[2] - from[2]) * share;
    lead(g, play, i, [x + ((to[2] - from[2]) / d) * side, to[1], z - ((to[0] - from[0]) / d) * side], 9.5, play.gap < 1.9 && k === 0 ? A.attackHigh : undefined, Math.atan2(x - from[0], z - from[2]));
  });
  tell(prey, 'chase', 0, 1 - play.gap / far);
  if (play.gap < 1.15 && play.t > play.next) {
    play.next = play.t + 45;
    play.gap = near + 1.4;
    const d = flat(first, prey.position) || 1;
    hurt(g, prey, 26, first);
    // The blow throws him forwards, not down.
    strike(prey, prey.velocity[0] + ((prey.position[0] - first[0]) / d) * 5, prey.velocity[2] + ((prey.position[2] - first[2]) / d) * 5);
    say(g, 'blow', first);
    counter(g.s, 'play/blow');
  }
  return crew.every((p) => within(g, p.position, def.to)) || (crew.some((p) => within(g, p.position, def.to)) && play.t % 30 === 0 && prey !== crew[0] && flat(prey.position, at(g, def.to)) > 40) ? 'done' : undefined;
}

function sees(g: Game, i: number, p: PlayerState) {
  const b = g.s.army.view, y = b.y[i] + 1.62, dx = p.position[0] - b.x[i], dy = p.position[1] + (p.stance === 'stand' ? 1.3 : 0.7) - y, dz = p.position[2] - b.z[i], d = Math.hypot(dx, dy, dz);
  if (d > 9 || (-dx * Math.sin(b.yaw[i]) - dz * Math.cos(b.yaw[i])) / d < 0.5) return false;
  return !g.world.covered(b.x[i], y, b.z[i], p.position[0], y + dy, p.position[2]);
}
/** They walk from place to place and stop to listen. He keeps still, and holds his breath while they are close. */
function hide(g: Game, play: PlayState, def: Extract<Play, { kind: 'hide' }>, crew: PlayerState[]): Outcome {
  const list = men(g, def.group), { path } = def, linger = 75;
  if (!list.length) return 'done';
  let busy = 0;
  list.forEach((i, k) => {
    const key = -1 - i, stage = play.own[key] ?? 0, wait = play.last[i] ?? k * 40;
    if (stage >= path.length) return;
    busy++;
    const goal = at(g, path[stage]), spot: Vec3 = [goal[0] + (k % 2 ? 0.7 : -0.7) * Math.min(k, 1), goal[1], goal[2] + (k > 1 ? 0.9 : 0)];
    if (wait > 0) {
      play.last[i] = wait - 1;
      const [x, , z] = play.men[i] ?? [g.s.army.view.x[i], 0, g.s.army.view.z[i]];
      // He turns his head this way and that, and now and then straight at them.
      lead(g, play, i, [x, goal[1], z], 0, wait % 50 < 22 ? A.spot : A.brace, g.s.army.view.yaw[i] + Math.sin(wait * 0.09) * 0.035);
    } else if (lead(g, play, i, spot, stage || flat(play.men[i] ?? [g.s.army.view.x[i], 0, g.s.army.view.z[i]], spot) < 4 ? 1.25 : 4.6) < 0.15) {
      play.own[key] = stage + 1;
      play.last[i] = linger;
      say(g, 'listen', spot);
    }
  });
  let danger = 0;
  for (const p of crew) {
    const k = g.s.kit[g.s.players.indexOf(p)], b = g.s.army.view, holds = !!(k.frame.buttons & B.use), hidden = within(g, p.position, def.place);
    const near = Math.min(...list.map((i) => Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2]) + Math.abs(b.y[i] - p.position[1])));
    // A friend's hand over his mouth does as well as his own will.
    const helped = crew.some((q) => q !== p && flat(q.position, p.position) < 1.3 && g.s.kit[g.s.players.indexOf(q)].frame.buttons & B.use);
    let breath = play.own[p.id] ?? 1;
    const close = near < 3.2;
    breath = holds ? Math.max(0, breath - 1 / (30 * 11)) : Math.min(1, breath + 1 / 80);
    play.own[p.id] = breath;
    const loud = (speed(p) > 0.5 ? (p.stance === 'crouch' ? 0.35 : 1) : 0) + (close && !helped && (!holds || breath <= 0) ? 1 : 0) + (p.stance === 'stand' && close ? 0.35 : 0) + (hidden ? 0 : 1);
    // Whoever crouches in the open in front of their eyes is found, breath or no breath.
    const seen = !def.dark && list.some((i) => sees(g, i, p));
    const ear = Math.max(0, 1 - Math.max(0, near - 1) / 9);
    play.level += loud || seen ? (loud * ear) / 42 + (seen ? 1 / 24 : 0) : -1 / 260;
    if (g.s.noise > 25 && near < 40) play.level = 1;
    danger = Math.max(danger, close ? 1 : 0);
    tell(p, 'hide', breath, play.level);
  }
  play.level = Math.max(0, play.level);
  if (play.level >= 1) {
    say(g, 'found', crew[0]?.position);
    return 'lost';
  }
  return busy ? undefined : 'done';
}

/** A door that wants to open. Backs against it. */
function hold(g: Game, play: PlayState, def: Extract<Play, { kind: 'hold' }>, crew: PlayerState[]): Outcome {
  const c = g.world.course!, i = c.piece(def.door), pose = c.pose(i, g.s.time), door = c.def.pieces![i], mid = door.blocks[0].at;
  const here: Vec3 = [pose.r[0] * mid[0] + pose.r[6] * mid[2] + pose.p[0], pose.p[1], pose.r[2] * mid[0] + pose.r[8] * mid[2] + pose.p[2]];
  const pushing = crew.filter((p) => {
    const f = g.s.kit[g.s.players.indexOf(p)].frame, dx = here[0] - p.position[0], dz = here[2] - p.position[2], d = Math.hypot(dx, dz) || 1;
    if (d > 2 || Math.abs(p.position[1] - pose.p[1]) > 1.5) return false;
    // Leaning into it, or simply holding use beside it. Every blow moves him a little to the side, and he needs longer to be back.
    return !!(f.buttons & B.use) || ((f.moveX * Math.cos(f.yaw) - f.moveY * Math.sin(f.yaw)) * dx + (-f.moveX * Math.sin(f.yaw) - f.moveY * Math.cos(f.yaw)) * dz) / d > (gait.on ? 0.15 : 0.4);
  });
  // They reach the door when he does, or six seconds later: he may come from the far end of the room.
  if (!play.own[-1]) {
    if (pushing.length || play.t > 180) play.own[-1] = play.t;
    else play.next = play.t + 20;
  }
  const waits = !play.own[-1], left = def.seconds * 30 - play.t + (play.own[-1] ?? play.t), wild = 1 - left / (def.seconds * 30);
  if (play.t >= play.next) {
    // Heavier and faster as time goes on, and never on the beat.
    play.next = play.t + Math.round(48 - 20 * wild + (g.random() % 14));
    play.level += (0.18 + 0.1 * wild) * (1 + 0.35 * (crew.length - 1)) * (pushing.length ? 1 : 1.6);
    g.events.push({ type: 'heave', piece: def.door, what: 'hit', position: [here[0], here[1] + 1.1, here[2]], energy: 0.25 + 0.2 * wild, dust: 0, seed: g.random() });
  }
  if (!waits) play.level += pushing.length ? -(0.26 + 0.14 * (pushing.length - 1)) / 30 : 0.28 / 30;
  play.level = Math.max(0, Math.min(1, play.level));
  openPiece(g, def.door, play.level);
  for (const p of crew) if (flat(p.position, here) < 6) tell(p, 'hold', pushing.includes(p) ? 1 : 0, play.level);
  if (def.group) men(g, def.group).forEach((m, k) => {
    // On the other side they throw themselves against it.
    const back = play.next - play.t < 9 ? 0.75 : 1.6, s = door.hinge! < 0 ? -1 : 1, nx = pose.r[6] * s, nz = pose.r[8] * s;
    lead(g, play, m, [here[0] + nx * (back + Math.floor(k / 3) * 0.9) + pose.r[0] * ((k % 3) - 1) * 0.7, here[1], here[2] + nz * (back + Math.floor(k / 3) * 0.9) + pose.r[2] * ((k % 3) - 1) * 0.7], 3.6, back < 1 ? A.shove : undefined, Math.atan2(nx, nz));
  });
  if (play.level >= 1) {
    say(g, 'open', here);
    return 'lost';
  }
  return left <= 0 ? 'done' : undefined;
}

/** On their shoulders, along a line. He fights himself loose, or a friend knocks one of them down. */
function carried(g: Game, play: PlayState, def: Extract<Play, { kind: 'carried' }>, crew: PlayerState[]): Outcome {
  const c = g.world.course!, on = c.def.lines!.findIndex((l) => l.id === def.line), who = crew.filter((p) => play.own[p.id] !== undefined && play.own[p.id] < 1), list = men(g, def.group);
  if (play.t === 1) for (const p of def.who === 'all' ? crew : crew.slice(0, 1)) {
    play.own[p.id] = 0;
    onLine(p, c, 'carried', on, 0.1, c.line(on, g.s.time).out);
    who.push(p);
    say(g, 'taken', p.position);
  }
  who.forEach((p, n) => {
    const k = g.s.kit[g.s.players.indexOf(p)], fresh = k.frame.buttons & ~(play.last[p.id] ?? 0) & (B.melee | B.use | B.jump), hands = list.slice(n * 4, n * 4 + 4);
    play.last[p.id] = k.frame.buttons;
    // Every kick counts, and they get a better grip again if he rests.
    play.own[p.id] = Math.max(0, play.own[p.id] + (fresh ? 0.085 : 0) - 0.0035);
    if (hands.length < 2 || hands.some((i) => g.s.army.stun[i] > 4)) play.own[p.id] = 1;
    for (const q of crew) if (q !== p && k !== undefined && g.s.kit[g.s.players.indexOf(q)].meleeTick === g.s.time && flat(q.position, p.position) < 2.4) play.own[p.id] = 1;
    tell(p, 'carried', play.own[p.id], (p.stunt?.u ?? 0) / Math.max(1, c.line(on, g.s.time).length));
    const face = p.stunt?.face ?? 0, fx = -Math.sin(face), fz = -Math.cos(face);
    hands.forEach((i, h) => lead(g, play, i, [p.position[0] + fx * (h < 2 ? 0.55 : -0.55) + fz * (h % 2 ? 0.42 : -0.42), p.position[1] - 0.9, p.position[2] + fz * (h < 2 ? 0.55 : -0.55) - fx * (h % 2 ? 0.42 : -0.42)], 7, A.carry, face));
    if (play.own[p.id] < 1) return;
    delete p.stunt;
    p.stance = 'air';
    p.velocity = [fx * 1.5, 2.2, fz * 1.5];
    for (const i of hands) {
      g.s.army.stun[i] = 24;
      delete play.men[i];
    }
    say(g, 'loose', p.position);
    counter(g.s, 'play/loose');
  });
  if (who.some((p) => play.own[p.id] < 1 && (p.stunt?.u ?? 0) >= c.line(on, g.s.time).length - 0.05)) return 'lost';
  return play.t > 2 && who.every((p) => play.own[p.id] >= 1) ? 'done' : undefined;
}

/** Shields all round. Whoever comes too near the edge is pushed back in. The ring gets smaller. */
function ring(g: Game, play: PlayState, def: Extract<Play, { kind: 'ring' }>, crew: PlayerState[]): Outcome {
  const mid = at(g, def.at), list = men(g, def.group), [wide, tight] = def.radius, share = Math.min(1, play.t / 30 / (def.seconds ?? 60)), r = wide + (tight - wide) * share, b = g.s.army.view;
  list.forEach((i, k) => {
    const a = (k / list.length) * 2 * Math.PI, sway = Math.sin(play.t / 19 + k * 1.7) * 0.16, near = crew.some((p) => Math.hypot(p.position[0] - b.x[i], p.position[2] - b.z[i]) < 2.6);
    const to: Vec3 = [mid[0] + Math.cos(a) * (r + sway), mid[1], mid[2] + Math.sin(a) * (r + sway)];
    // They shout and beat their shields, and lift them where he comes close.
    lead(g, play, i, to, 3, near ? A.shieldWall : (Math.floor(play.t / 40) + k * 7) % 5 ? A.brace : A.cheer, Math.atan2(to[0] - mid[0], to[2] - mid[2]));
  });
  for (const p of crew) {
    const dx = p.position[0] - mid[0], dz = p.position[2] - mid[2], d = Math.hypot(dx, dz);
    tell(p, 'ring', 0, d / r);
    // Shoulder to shoulder there is no way out between them. The same pressure as in any crowd, so his own machine knows it.
    if (d > r - 1.3 && d < r + 4) {
      const out = Math.round(Math.atan2(dx, dz) / (Math.PI / 4));
      p.crush = [-1, 0, 1].reduce((all, k) => all | (3 << (((out + k) & 7) * 2)), p.crush ?? 0);
    }
    // He is shoved where they stop him, or whoever leans on them would stand there for ever and nothing would come of it.
    if (d < r - 1.25 || d > r + 4 || play.t < (play.last[p.id] ?? 0)) continue;
    play.last[p.id] = play.t + 24;
    strike(p, (-dx / d) * 5.2, (-dz / d) * 5.2);
    hurt(g, p, 4, [p.position[0] + dx / d, p.position[1] + 1, p.position[2] + dz / d]);
    say(g, 'shoved', p.position);
  }
  return play.t > 30 && !men(g, def.against).length ? 'done' : undefined;
}

/** He has somebody across his shoulders and no hand free. They come closer, one of them tries it. A friend, or putting him down for a moment, keeps them off. */
function burden(g: Game, play: PlayState, def: Extract<Play, { kind: 'burden' }>, crew: PlayerState[]): Outcome {
  const h = g.runtime.person(def.person), bearer = crew.find((p) => p.carrying === def.person), list = men(g, def.group), b = g.s.army.view;
  if (!h) return 'lost';
  const mid = bearer?.position ?? h.position;
  if (within(g, mid, def.to)) return 'done';
  // Whoever is looked at over a gun hangs back.
  const watched = (i: number) => crew.some((p) => p !== bearer && (p.aiming || g.s.time - g.s.kit[g.s.players.indexOf(p)].fireTick < 20) && (() => {
    const x = b.x[i] - p.position[0], z = b.z[i] - p.position[2], d = Math.hypot(x, z);
    return d < 14 && (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d > 0.86;
  })());
  if (!play.next) play.next = 120;
  const lunger = list.length ? list[Math.floor(play.next / 7) % list.length] : -1, left = play.next - play.t;
  list.forEach((i, k) => {
    const a = (k / Math.max(1, list.length)) * 2 * Math.PI + play.t / 260, [x, , z] = play.men[i] ?? [b.x[i], 0, b.z[i]], d = Math.hypot(x - mid[0], z - mid[2]);
    let r = bearer ? 3.6 + (k % 3) * 0.8 : 6.5 + (k % 3);
    if (watched(i)) r += 3.5;
    const strikes = i === lunger && bearer && left < 34 && !watched(i);
    if (strikes) r = left < 19 ? 0.7 : d;
    const spot: Vec3 = [mid[0] + Math.cos(a) * r, mid[1], mid[2] + Math.sin(a) * r], late = Math.hypot(x - spot[0], z - spot[2]);
    // They keep up with him, or nobody would ever be near enough to dare.
    lead(g, play, i, spot, strikes && left < 19 ? 8.5 : late > 1 ? 5 : 1.9, strikes ? (left < 19 ? A.attackLow : A.shout) : undefined, Math.atan2(x - mid[0], z - mid[2]));
  });
  if (left === 34 && bearer && lunger >= 0) say(g, 'dares', play.men[lunger]);
  if (left <= 0) {
    play.next = play.t + 110 + (g.random() % 50);
    const from = play.men[lunger];
    if (bearer && from && flat(from, mid) < 1.9 && !watched(lunger)) {
      hurt(g, bearer, 18, from);
      say(g, 'blow', from);
    } else if (from && bearer && flat(from, mid) < 2.6) wound(g, lunger, 0.01, [0, 0, 0], 'melee');
  }
  if (bearer) tell(bearer, 'burden', 0, Math.max(0, 1 - left / 120));
  return undefined;
}

const PLAYS = { chase, hide, hold, carried, ring, burden };
export function playTick(g: Game, step: BigStep, play: PlayState): Outcome {
  if (play.done || !step.play) return play.done ? 'done' : undefined;
  const crew = g.s.players.filter(alive);
  play.t++;
  if (!crew.length) return undefined;
  const run = PLAYS[step.play.kind] as (g: Game, play: PlayState, def: Play, crew: PlayerState[]) => Outcome, out = run(g, play, step.play, crew);
  if (out === 'done') {
    play.done = true;
    say(g, 'done');
  }
  return out;
}
/** Names the mistake at load. */
export function checkPlay(g: Game, play: Play, wrong: (what: string) => never) {
  const { areas, course } = g.mission, known = (place: unknown) => typeof place !== 'string' || !!areas[place];
  const places = play.kind === 'chase' ? [play.to] : play.kind === 'hide' ? [play.place, ...play.path] : play.kind === 'ring' ? [play.at] : play.kind === 'burden' ? [play.to] : [];
  for (const place of places) if (!known(place)) wrong('no such area: ' + place);
  if (play.kind === 'hold' && !course?.pieces?.some((p) => p.id === play.door && p.hinge)) wrong(`${play.door} is no piece with a hinge`);
  if (play.kind === 'carried' && !course?.lines?.some((l) => l.id === play.line && l.kind === 'sweep')) wrong(`${play.line} is no line of kind sweep`);
}
