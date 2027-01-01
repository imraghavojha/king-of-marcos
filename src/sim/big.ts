import type { Game } from './index.ts';
import type { Big, BigStep, Spot } from './mission.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { newMotion } from '../shared/movement.ts';
import { along, toWorld } from '../shared/course.ts';
import { start as onLine } from '../shared/stunts.ts';
import { heeds } from './heed.ts';
import { standingRoom } from './standing-room.ts';
import { inside } from './region.ts';
import { anim as A, counter } from './state.ts';
import { checkPlay, newPlay, playTick, type PlayState } from './plays.ts';

// The big moment of an act. It waits until somebody stands in the right place and looks, then goes from step to step.
// While it runs the director keeps quiet, every step can be started again, and nobody is left out of it.

export interface BigState {
  /** -1 while it waits for the crew. */
  step: number;
  /** Tick this step began, or somebody first stood in place. */
  since: number;
  /** Ticks in a row that somebody has faced it. */
  faced: number;
  /** Last step a late friend was moving, for a long approach to the first checkpoint. */
  moving?: number;
  over: boolean;
  /** Save this tick, in the air or not: a restart puts everybody on their feet at the step's own places. */
  save: boolean;
  director: boolean;
  /** What they have to do in this step, if anything. */
  play: PlayState | null;
  /** Ticks each player has had his hand on his weapon during a truce. */
  reaching: Record<number, number>;
}
/** Seconds the crew gets to come together, metres from which somebody is missing, ticks from the first twitch to a drawn gun. */
const WAIT = 7,
  // So near (m) somebody gets so many seconds more to finish the way on foot.
  CLOSE = 12,
  LAST = 8,
  LOST = 24,
  DRAW = 16;

export const bigOf = (g: Game): Big | undefined => g.mission.acts?.[g.s.step]?.big;
const now = (g: Game): BigStep | undefined => bigOf(g)?.steps[g.s.acts.big?.step ?? -1];
function lineOf(g: Game, id: string) {
  const on = g.world.course!.def.lines?.findIndex((l) => l.id === id) ?? -1;
  if (on < 0) throw new Error('No such line: ' + id);
  return on;
}
export function spot(g: Game, at: Spot): Vec3 {
  if (typeof at === 'string' || Array.isArray(at)) return [...g.point(at as string | Vec3)] as Vec3;
  const c = g.world.course!;
  if ('line' in at) {
    const l = c.line(lineOf(g, at.line), g.s.time);
    return along(l.points, l.along, at.u ?? 0.1).at;
  }
  return toWorld(c.pose(c.piece(at.on), g.s.time), at.at);
}
const alive = (p: PlayerState) => p.health > 0 && p.stance !== 'dead';
const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function faces(p: PlayerState, at: Vec3) {
  const x = at[0] - p.position[0], z = at[2] - p.position[2], d = Math.hypot(x, z);
  return d < 1 || (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d > 0.72;
}
function there(g: Game, p: PlayerState, place: Spot) {
  if (typeof place === 'string') return inside(g.mission.areas[place], ...p.position);
  const at = spot(g, place);
  // On something that moves: up there with it, not on the ground beside it.
  return Array.isArray(place) ? far(p.position, at) < 6 : far(p.position, at) < 3 && p.position[1] > at[1] - 0.5;
}
/** Names the mistake at load. */
export function checkBig(g: Game) {
  for (const act of g.mission.acts ?? []) {
    const { big } = act;
    if (!big) continue;
    const wrong = (what: string) => { throw new Error(`${g.mission.id}/${act.id}: ${what}`); };
    if (big.steps.length < 2) wrong('a big moment needs at least a warning and a finish');
    if (new Set(big.steps.map((s) => s.id)).size < big.steps.length) wrong('two steps share an id');
    for (const name of [big.place, ...big.steps.flatMap((s) => [s.place, s.behind])]) if (typeof name === 'string' && !g.mission.areas[name]) wrong('no such area: ' + name);
    for (const at of [big.place, ...big.steps.map((s) => s.place)]) if (typeof at === 'object' && !Array.isArray(at)) spot(g, at);
    for (const s of big.steps) {
      if (s.drawn && !big.steps.some((o) => o.id === s.drawn)) wrong(`${s.id} goes on to no such step: ${s.drawn}`);
      if (s.matters.on) g.world.course!.piece(s.matters.on);
      if (s.play) checkPlay(g, s.play, wrong as (what: string) => never);
      if (s.play?.lost && !big.steps.some((o) => o.id === s.play!.lost)) wrong(`${s.id} goes on to no such step: ${s.play.lost}`);
    }
  }
}

/** Brings somebody in who would miss it. His own machine shows it as a blink. */
/** What one has to win by going away from where it began. */
const AWAY = new Set(['chase', 'burden', 'carried']);
function bring(g: Game, p: PlayerState, step: BigStep | undefined, n = g.s.players.indexOf(p)) {
  // A rally mark belongs to the foot route. A mounted player may be
  // tens of metres past it already. Stepping out here both stole their
  // seat and teleported them back to the last mark every half second.
  if (p.vehicle !== null) return;
  const big = bigOf(g)!, friend = g.s.players.find((q) => q !== p && alive(q)),
    list = step?.late ?? big.late ?? step?.stand, at: Spot | undefined = list?.length ? list[n % list.length] : friend && ([...friend.position] as Vec3);
  if (!at) return;
  settle(g, p, at, Math.max(p.health, 40), step);
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
  counter(g.s, 'big/brought');
}
function settle(g: Game, p: PlayerState, place: Spot, health: number, step: BigStep | undefined) {
  const at = spot(g, place), w = g.world, y = w.groundHeight(at[0], at[2], at[1] + 0.5);
  // A line or a moving platform owns the exact contact. Ordinary rally
  // points can have filled up since the checkpoint was authored.
  const ordinary = typeof place === 'string' || Array.isArray(place);
  const reserved = g.s.players.filter(q => q !== p && alive(q)).map(q => q.position);
  const room = ordinary ? standingRoom(g, at, reserved) : undefined;
  p.position = room ?? [at[0], y > at[1] - 1 ? y : at[1], at[2]];
  p.velocity = [0, 0, 0];
  // The place is where the ground is now, however far his own steps are behind.
  if (w.course) p.clock = g.s.time;
  p.motion = newMotion();
  delete p.stunt;
  p.stance = 'stand';
  if (typeof place === 'object' && 'line' in place) {
    const c = w.course!, on = lineOf(g, place.line);
    p.position = at;
    onLine(p, c, c.def.lines![on].kind as 'climb', on, place.u ?? 0.1, c.line(on, g.s.time).out);
  }
  p.health = health;
  const k = g.s.kit[g.s.players.indexOf(p)];
  k.bleed = k.rescue = 0;
  delete g.s.acts.fallen[p.id];
  if (step) {
    const to = spot(g, step.matters.on ? { on: step.matters.on, at: step.matters.at as Vec3 } : step.matters.at);
    p.yaw = k.frame.yaw = Math.atan2(p.position[0] - to[0], p.position[2] - to[2]);
  }
}
function enter(g: Game, index: number) {
  const { s } = g, big = bigOf(g)!, b = s.acts.big!, step = big.steps[index];
  // A checkpoint keeps count of its own restarts. The next one begins again.
  if (step?.stand?.length) s.acts.retries = 0;
  delete g.world.course!.state.mercy;
  b.step = index;
  b.since = s.acts.progressAt = s.time;
  b.reaching = {};
  b.play = step?.play ? newPlay() : null;
  for (const p of s.players) {
    delete p.reaching;
    delete p.play;
  }
  if (!step) {
    b.over = true;
    s.director.enabled = b.director;
    delete g.world.course!.state.gaze;
    s.acts.calmUntil = Math.max(s.acts.calmUntil, s.time + 300);
    s.weaponsLowered = false;
    s.checkpoint = true;
    g.events.push({ type: 'mission', id: g.mission.id, phase: 'big/over' });
    return;
  }
  const { at, on, half, pull, wider, back, low, stands } = step.matters;
  g.world.course!.state.gaze = { step: step.id, at: on ? (at as Vec3) : spot(g, at), ...(on && { on }), ...(half && { half }), pull: pull ?? 0.6, wider: wider ?? 5, back: back ?? 0.4, ...(low && { low }), ...(stands && { stands: spot(g, stands) }) };
  s.weaponsLowered = !!step.truce;
  s.allowRaise = false;
  // Whoever is down or dead gets up. Nobody lies through this.
  s.players.forEach((p, i) => {
    if (p.stance !== 'dead' && p.stance !== 'downed') return;
    const at = step.stand?.length ? step.stand[i % step.stand.length] : p.position;
    settle(g, p, p.stance === 'dead' ? at : p.position, 45, undefined);
    g.events.push({ type: 'playerRevived', player: p.id, by: null });
  });
  g.runtime.run(step.actions);
  if (step.stand?.length) b.save = s.checkpoint = true;
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'big/' + step.id });
}
/** After a checkpoint: everybody on their feet, where the step wants them. */
export function bigRetry(g: Game) {
  const step = now(g);
  if (!step || !g.s.acts.big || g.s.acts.big.over) return;
  g.s.acts.big.reaching = {};
  // The save was made as the step began. So does what they have to do.
  if (step.play) g.s.acts.big.play = newPlay();
  g.world.course!.state.mercy = g.s.acts.retries;
  if (step.stand?.length)
    g.s.players.forEach((p, i) => {
      settle(g, p, step.stand![i % step.stand!.length], Math.max(70, p.health), step);
      g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
    });
}
/** Somebody who died comes back where the step wants him. False: it does not say. */
export function bigRaise(g: Game, i: number) {
  const step = now(g);
  if (!step?.stand?.length || g.s.acts.big!.over) return false;
  const p = g.s.players[i];
  settle(g, p, step.stand[i % step.stand.length], 55, step);
  g.events.push({ type: 'playerRevived', player: p.id, by: null }, { type: 'brought', player: p.id, yaw: p.yaw });
  return true;
}

/** Its act does not end before it is over, whatever else is true and wherever somebody walks. */
export function bigHolds(g: Game) {
  const big = bigOf(g);
  return !!big && (big.pass ? !!big.holds?.(g.runtime) : !g.s.acts.big?.over);
}
/** The act has been left all the same, by an order of the author. */
export function bigLeave(g: Game) {
  const { s } = g;
  if (!s.acts.big) return;
  if (g.world.course) delete g.world.course.state.gaze;
  for (const p of s.players) {
    delete p.reaching;
    delete p.play;
  }
  if (s.acts.big.step >= 0 && !s.acts.big.over) {
    // Left in the middle: what it had taken away it gives back.
    s.weaponsLowered = false;
    s.director.enabled = s.acts.big.director;
  }
  s.acts.big = null;
}
export function bigTick(g: Game) {
  const { s } = g, big = bigOf(g);
  if (!big) return;
  const b: BigState = (s.acts.big ??= { step: -1, since: 0, faced: 0, over: false, save: false, director: true, reaching: {}, play: null });
  if (b.over) return;
  if (big.available && !big.available(g.runtime)) {
    if (b.step >= 0) return enter(g, big.steps.length);
    if (b.since) bigLeave(g);
    return;
  }
  const crew = s.players.filter(alive), course = g.world.course!;
  if (b.step < 0) {
    const at = spot(g, big.steps[0].matters.on ? { on: big.steps[0].matters.on, at: big.steps[0].matters.at as Vec3 } : big.steps[0].matters.at), here = crew.filter((p) => there(g, p, big.place));
    const due = big.fromHereAfter !== undefined && crew.length && g.runtime.elapsed >= big.fromHereAfter;
    if (!here.length && !due) {
      if (b.since) delete course.state.gaze;
      b.since = b.faced = 0;
      delete b.moving;
      return;
    }
    if (!b.since) {
      b.since = s.time;
      // The view is led to it before anything happens.
      course.state.gaze = { at, pull: 0.7 };
    }
    const waited = (s.time - b.since) / 30;
    // A brief stop at a turn or behind a friend is still part of the approach.
    if (big.catchUp && crew.some((p) => !here.includes(p) && Math.hypot(p.velocity[0], p.velocity[2]) > 0.3)) b.moving = s.time;
    // Whoever is walking the last few metres when that time is over walks them: nobody is picked up within sight of the others.
    const close = crew.every((p) => here.includes(p) || here.some((q) => far(p.position, q.position) < CLOSE));
    const wait = big.waits ?? (big.catchUp && b.moving !== undefined && s.time - b.moving < 45 ? big.catchUp + (close ? LAST : 0) : WAIT);
    b.faced = here.some((p) => faces(p, at)) ? b.faced + 1 : 0;
    // Together, or after a few seconds without the last one. And always with somebody looking, unless he will not.
    if (!due && ((b.faced < 10 && waited < 12) || (here.length < crew.length && waited < wait))) return;
    b.director = s.director.enabled;
    s.director.enabled = false;
    if (!big.pass && big.fromHereAfter === undefined && big.waits === undefined) for (const p of crew) if (!here.includes(p)) bring(g, p, big.steps[0]);
    return enter(g, 0);
  }
  const step = big.steps[b.step], age = (s.time - b.since) / 30, c = g.runtime;
  s.director.enabled = false;
  s.acts.calmUntil = Math.max(s.acts.calmUntil, s.time + 30);
  soldiers(g, step);
  // Whoever watches something begin stands still, and that is no reason to throw smoke in front of it. Pots that
  // soldiers throw by themselves are numbered from 60000. What the author orders and what a censer gives off stays.
  for (let i = s.smoke.length - 1; i >= 0; i--) if (s.smoke[i].soldier >= 60000) s.smoke.splice(i, 1);
  if (b.play && playTick(g, step, b.play) === 'lost') {
    counter(s, 'big/lost');
    if (step.play!.lost) return enter(g, big.steps.findIndex((o) => o.id === step.play!.lost));
    // Twice is enough. A friend who has left his keyboard would otherwise lose it for everybody, for ever.
    if (s.acts.retries < 2) {
      s.retry = true;
      return;
    }
    b.play.done = true;
  }
  if (step.truce) {
    // The others see the hand move before anything happens.
    let drawn = false;
    s.players.forEach((p, i) => {
      const reaching = alive(p) && !!(s.kit[i].frame.buttons & (B.fire | B.aim | B.melee | B.throwItem));
      b.reaching[p.id] = reaching ? (b.reaching[p.id] ?? 0) + 1 : Math.max(0, (b.reaching[p.id] ?? 0) - 2);
      if (b.reaching[p.id]) p.reaching = b.reaching[p.id] / DRAW;
      else delete p.reaching;
      if (b.reaching[p.id] >= DRAW) drawn = true;
    });
    if (drawn && step.drawn) {
      counter(s, 'big/drawn');
      return enter(g, big.steps.findIndex((o) => o.id === step.drawn));
    }
  } else for (const p of s.players) delete p.reaching;
  if (s.time % 15 === 0 && !big.pass && big.fromHereAfter === undefined) {
    const from = step.stand?.length ? spot(g, step.stand[0]) : null,
      // What has closed behind them stays closed.
      closed = big.steps.flatMap((o, i) => (o.behind && (i < b.step || (i === b.step && age > 3)) ? [o.behind] : []));
    for (const p of crew) {
      if (p.stunt && p.stunt.kind !== 'skid') continue;
      const others = crew.filter((q) => q !== p), lost = from && far(p.position, from) > (step.lost ?? (step.play && AWAY.has(step.play.kind) ? Infinity : LOST)) && !others.some((q) => far(p.position, q.position) < 8);
      if (closed.some((area) => there(g, p, area)) || (lost && age > 2 && (others.length > 0 || age > 6))) bring(g, p, step);
    }
  }
  // A consequence only reachable by drawing a weapon must not impose
  // its own place, timer or condition on the peaceful route.
  let to = b.step + 1;
  while (big.steps[to]?.onlyDrawn) to++;
  const next = big.steps[to];
  // The last step ends by itself, so that nothing holds the mission up.
  const { after = 4, place, faces: must, when } = next ?? { after: step.lasts ?? 8 };
  // An authored deadline wins even when a cue refers to a lost piece.
  // Limit automatic waits for scenery. Never solve a player's task or
  // move the group through a travel gate merely because time passed.
  const atMost = next?.atMost ?? (when && !place && !b.play && !must ? Math.max(90, after + 30) : Infinity);
  if (crew.length && age >= atMost) return enter(g, to);
  const ready = (!b.play || b.play.done) && age >= after && (!place || crew.some((p) => there(g, p, place))) && (!must || crew.some((p) => faces(p, spot(g, next!.matters.on ? { on: next!.matters.on, at: next!.matters.at as Vec3 } : next!.matters.at)))) && (!when || when(c));
  if (crew.length && ready) enter(g, to);
}
function soldiers(g: Game, step: BigStep) {
  const { s } = g, last = s.acts.big!.step === bigOf(g)!.steps.length - 1, men = step.men ?? (last ? 'busy' : 'fight');
  if (men === 'fight') return;
  const { matters } = step, at = spot(g, matters.on ? { on: matters.on, at: matters.at as Vec3 } : matters.at);
  const a = s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i] || a.boss[i]) continue;
    if (!s.players.some((p) => (p.position[0] - v.x[i]) ** 2 + (p.position[2] - v.z[i]) ** 2 < 3600)) continue;
    if (men === 'flee') a.panic[i] = Math.max(a.panic[i], 60);
    else {
      // They have other worries: no blow, no shot.
      a.wind[i] = 0;
      a.delay[i] = Math.max(a.delay[i], 20);
      // Not all at once. Somebody notices, then his neighbour does.
      if (men === 'look' && !heeds(g, i) && (!v.pose[i] || v.pose[i] === 3) && !a.stun[i] && s.time - s.acts.big!.since > v.look[i] % 50) {
        const to = Math.atan2(v.x[i] - at[0], v.z[i] - at[2]), left = Math.atan2(Math.sin(to - v.yaw[i]), Math.cos(to - v.yaw[i]));
        v.yaw[i] += Math.max(-0.12, Math.min(0.12, left));
        v.anim[i] = Math.abs(left) < 0.4 ? A.spot : A.brace;
      }
    }
  }
}
