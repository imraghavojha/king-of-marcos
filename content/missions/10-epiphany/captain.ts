import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { more } from '../../../src/sim/bosses/way.ts';
import { strike } from '../../../src/shared/movement.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { hidden } from '../../../src/sim/director.ts';
import { tread } from './cast.ts';
import { DOME, NORTH_DOOR } from './places.ts';
import { close, flat, say, slots, stopped } from './trial.ts';
import { lines } from './lines.ts';

// The captain of the pilgrims. He judged, and now he guards. One large old man with a very long sword: slow, no hurry, and
// nothing from the front stops him. Only this file moves him. All memory is in the saved counters.
type C = MissionContext;
const SEATED = 0, STEPS = 1, WALKS_IN = 2, WAITS = 3, FIGHTS = 4, YIELDS = 5;
const REACH = 5, WIND = 27, REST = 34, KNEELS = 5.5;
/** The way out from under it, for whoever stands right in front of him. They need longer for it than they used to, and so he takes longer: to strike, to stand again, to get up. */
const OUT = REACH + 0.3, winds = () => WIND + more(OUT), rests = () => REST + more(OUT), kneels = () => KNEELS + more(OUT) / 30;
/** So much is left of whoever meets it for the first time. */
const KEPT = 25;
/** One long blade and up to four of you in its way: it loses its force from the first to the last, nearest first. It took all four off their feet with one swing, again and again. */
const SHARE = [1, 0.55, 0.4, 0.3];
/** So much is left of the others when it has brought one of them down, and so many ticks longer he stands over it: long enough to be drawn away, or to get a friend up. */
const SPARES = 12, STANDS = 90;
/** After so many swings an old man has to lean on something, and after so many times on his knees he stays there. */
const BREATH = 4;
export const ENOUGH = 3;
/** In front of the north door. Whoever wants to run in behind her has to pass him. */
const GUARD: Vec3 = [-182.3, -25.3, 705.4];
const IN: Vec3[] = [GUARD, NORTH_DOOR, [-181.1, -25.34, 713.4], [-179.6, -25.34, 719], DOME];

export const who = (c: C) => {
  const [i] = slots(c, 'judge');
  return i !== undefined && host(c).s.army.hp[i] > 0 ? i : -1;
};
export const mode = (c: C) => c.counters.captain ?? SEATED;
const enter = (c: C, to: number) => { c.counters.captain = to; c.counters['captain/at'] = c.tick; };

/** The nearest one he can get at. */
function prey(c: C, i: number, reach: number): PlayerState | null {
  const v = host(c).s.army.view;
  let best: PlayerState | null = null, near = reach;
  for (const p of c.players) {
    if (p.health <= 0 || Math.abs(p.position[1] - v.y[i]) > 3.4) continue;
    const d = Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]);
    if (d < near) [best, near] = [p, d];
  }
  return best;
}
/** Turns him, slowly. Returns how much is left. */
function turn(c: C, i: number, x: number, z: number, rate: number) {
  const v = host(c).s.army.view, want = Math.atan2(v.x[i] - x, v.z[i] - z), left = Math.atan2(Math.sin(want - v.yaw[i]), Math.cos(want - v.yaw[i]));
  v.yaw[i] += Math.max(-rate / 30, Math.min(rate / 30, left));
  return Math.abs(left);
}
function step(c: C, i: number, x: number, z: number, pace: number) {
  const g = host(c), v = g.s.army.view, dx = x - v.x[i], dz = z - v.z[i], d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const k = Math.min(1, pace / 30 / d), X = v.x[i] + dx * k, Z = v.z[i] + dz * k, Y = g.world.groundHeight(X, Z, v.y[i] + 0.5);
  if (g.world.blocked(X, Y, Z, 0.3, 1.8) || Math.abs(Y - v.y[i]) > 0.7) {
    // Past whatever stands there, and sideways through a door that is narrower than he is.
    if (!tread(g, i, dx / d, dz / d, Math.min(d, pace / 30))) return false;
  } else [v.x[i], v.y[i], v.z[i]] = [X, Y, Z];
  v.anim[i] = anim.walk;
  v.phase[i] = (v.phase[i] + pace * 0.017) % 1;
  return d < 0.3;
}
/** One square after another towards a place, over the floor of the house. */
function towards(c: C, i: number, to: ArrayLike<number>, pace: number) {
  const { counters } = c, g = host(c), v = g.s.army.view, { land } = g;
  if (c.tick % 9 === 0 || counters['captain/x'] === undefined) {
    const from = land.near([v.x[i], v.y[i], v.z[i]], 3), goal = from < 0 ? -1 : land.near([to[0], to[1], to[2]], 4, land.part[from]);
    if (goal < 0) return false;
    land.spread(from, 90, goal);
    const way = land.route(goal);
    if (!way) return false;
    const n = way.length > 3 ? 3 : 0;
    [counters['captain/x'], counters['captain/z']] = [way[n], way[n + 2]];
  }
  turn(c, i, counters['captain/x'], counters['captain/z'], 2.6);
  step(c, i, counters['captain/x'], counters['captain/z'], pace);
  return true;
}

/** On his knees: for as long as it takes to walk past him, or longer with an iron ring on his back. */
export const down = (c: C) => { const t = since(c, 'captain/knee'); return t >= 0 && t < (c.counters['captain/long'] ?? kneels()); };

/** A long blade that goes all the way round in front of him. */
function fight(c: C, i: number) {
  const g = host(c), { s } = g, a = s.army, v = a.view, { counters } = c;
  counters['captain/fights'] = (counters['captain/fights'] ?? 0) + 1;
  if (down(c)) { v.anim[i] = anim.kneel; counters['captain/wind'] = 0; return; }
  const wind = counters['captain/wind'] ?? 0;
  if (wind > 0) {
    counters['captain/wind'] = wind - 1;
    v.anim[i] = anim.attackHigh;
    v.phase[i] = 1 - wind / winds();
    if (wind > 1) return;
    counters['captain/rest'] = rests();
    counters['captain/swings'] = (counters['captain/swings'] ?? 0) + 1;
    c.act({ signal: 'captain/swing' });
    let hit = 0, fell = false;
    const off = (p: PlayerState) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]);
    for (const p of [...c.players].sort((p, q) => off(p) - off(q))) {
      const [x, y, z] = p.position, dx = x - v.x[i], dz = z - v.z[i], d = Math.hypot(dx, dz);
      if (p.health <= 0 || d > REACH + 0.3 || Math.abs(y - v.y[i]) > 3.1) continue;
      // Behind him, or flat on the floor under it.
      if (d > 0.8 && (-dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i])) / d < 0.18) continue;
      if (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) continue;
      if (g.world.covered(v.x[i], v.y[i] + 1.3, v.z[i], x, y + 1, z)) continue;
      const full = (c.players.length > 1 ? 44 : 34) * SHARE[Math.min(hit++, 3)], left = mark(c, 'captain/met/' + p.id) || s.time < (guardOf(g, p).helps ?? 0) ? KEPT : fell ? SPARES : 0;
      hurt(g, p, left ? Math.max(1, Math.min(full, p.health - left)) : full, [v.x[i], v.y[i] + 1.4, v.z[i]], false, true);
      strike(p, p.velocity[0] + (dx / Math.max(d, 0.3)) * 7, p.velocity[2] + (dz / Math.max(d, 0.3)) * 7);
      if (p.health <= 0 && !fell) { fell = true; counters['captain/rest'] += STANDS; }
    }
    return;
  }
  if (counters['captain/rest'] > 0) counters['captain/rest']--;
  if ((counters['captain/swings'] ?? 0) >= BREATH && !(counters['captain/rest'] > rests() - 12)) {
    counters['captain/swings'] = 0;
    counters['captain/knee'] = c.tick;
    counters['captain/long'] = 5 + more(OUT) / 30;
    c.act({ signal: 'captain/leans' });
    return;
  }
  const p = prey(c, i, 46);
  if (!p) { v.anim[i] = anim.idle; return; }
  const [x, y, z] = p.position, d = Math.hypot(x - v.x[i], z - v.z[i]), clear = !g.world.covered(v.x[i], v.y[i] + 1.3, v.z[i], x, y + 1, z);
  if (d < REACH - 0.5 && clear && Math.abs(y - v.y[i]) < 3) {
    // Slow to come round. Whoever keeps moving is always behind him.
    const left = turn(c, i, x, z, 2.1);
    v.anim[i] = anim.brace;
    // Nor does he draw on somebody who has got up only this moment. He stood over him with his arms up again before anybody could walk away.
    if (left < 0.5 && !(counters['captain/rest'] > 0) && s.time >= guardOf(g, p).strike) { counters['captain/wind'] = winds(); c.act({ signal: 'captain/draws' }); }
    return;
  }
  if (!towards(c, i, p.position, d > 13 ? 2.5 : 1.75)) { v.anim[i] = anim.idle; turn(c, i, x, z, 2.1); }
}

/** He is under his candles when it matters, unless somebody would see him get there. */
export function atHisPlace(c: C) {
  const i = who(c), v = host(c).s.army.view;
  if (i < 0 || mode(c) >= WAITS || c.players.some((p) => p.health > 0 && flat(p.position, [v.x[i], 0, v.z[i]]) < 20 && Math.abs(p.position[1] - v.y[i]) < 6)) return;
  [v.x[i], v.y[i], v.z[i]] = DOME;
  enter(c, WAITS);
}

/** The waiting room is locked, and the key is on his belt. Whoever is beside him while he is down can have it. */
export const key = (c: C) => c.used('belt') || who(c) < 0 || mode(c) === YIELDS;
function belt(c: C, i: number) {
  const { s } = host(c), v = s.army.view, prop = s.props.find((p) => p.id === 'belt'), { counters } = c;
  // Every time he goes down, whatever it was. Only in the hall does it wear him out: what happened in the street is long ago.
  if (counters['captain/knee'] !== counters['captain/last']) { counters['captain/last'] = counters['captain/knee']; if (c.id === 'court' || counters['mo/go'] !== undefined) counters['captain/knees'] = (counters['captain/knees'] ?? 0) + 1; if (c.id === 'court' && c.players.every((p) => p.health > 0)) c.act({ checkpoint: true }); }
  if (!prop) return;
  prop.position = [v.x[i], v.y[i] + 0.9, v.z[i]];
  // The first hand on it is too early. He has the iron on his back and still closes his fist over that key, and gets up.
  const hand = c.players.find((p) => p.health > 0 && flat(p.position, [v.x[i], 0, v.z[i]]) < 3.2);
  if (hand && prop.active && c.work('belt') > 0.45 && mark(c, 'captain/grip')) {
    prop.active = false;
    counters['captain/knee'] = counters['captain/last'] = c.tick - Math.ceil(kneels() * 30);
    delete counters['captain/long'];
    counters['captain/swings'] = 0;
    counters['captain/rest'] = rests();
    if (mode(c) === WAITS) enter(c, FIGHTS);
    const dx = hand.position[0] - v.x[i], dz = hand.position[2] - v.z[i], d = Math.max(0.3, Math.hypot(dx, dz));
    strike(hand, hand.velocity[0] + (dx / d) * 8, hand.velocity[2] + (dz / d) * 8);
    c.act({ signal: 'captain/grips' });
    c.act(lines.grip);
    return;
  }
  const can = c.id === 'court' && down(c) && !c.used('belt') && counters.opened === undefined;
  if (prop.active !== can) prop.active = can;
}
/** Men who only stand there step aside for him. */
function way(c: C, i: number) {
  const { s: { army: a }, world } = host(c), v = a.view;
  for (let j = c.tick % 2; j < v.count; j += 2) {
    const x = v.x[j] - v.x[i], z = v.z[j] - v.z[i], d = Math.hypot(x, z);
    if (d > 0.95 || j === i || a.hp[j] <= 0 || v.pose[j] !== 8 || Math.abs(v.y[j] - v.y[i]) > 1) continue;
    const k = 0.09 / Math.max(d, 0.01), X = v.x[j] + (d > 0.01 ? x * k : 0.09), Z = v.z[j] + z * k;
    if (!world.blocked(X, v.y[j], Z, 0.25, 1.6)) [v.x[j], v.z[j]] = [X, Z];
  }
}
export function captain(c: C) {
  const g = host(c), a = g.s.army, v = a.view, i = who(c), { counters } = c;
  if (i < 0) { if (counters.captain !== undefined && mark(c, 'captain/dead')) { c.act({ signal: 'captain/falls' }); c.act({ signal: 'pilgrims/dead' }); } return; }
  if (counters['captain/hp'] === undefined) { a.hp[i] = a.max[i] = 1300 + 550 * (c.players.length - 1); counters['captain/hp'] = 1; }
  way(c, i);
  // He is posed for the engine, so that nothing but this file has a say.
  const now = mode(c), t = since(c, 'captain/at');
  if (now === SEATED && (!stopped(c) || since(c, 'stopped') < (close(c) ? 6 : 1.4))) return;
  if (v.pose[i] !== 8) { pose(g, i, 'patrol'); a.steady[i] = 4e9; a.calm[i] = 1; }
  a.stun[i] = a.vx[i] = a.vz[i] = a.vy[i] = 0;
  if (now >= WAITS && now !== YIELDS)
    for (const e of g.events) {
      if (e.type !== 'soldierHit' || e.soldier !== v.id[i]) continue;
      if (now === WAITS) enter(c, FIGHTS);
      const behind = -e.impulse[0] * Math.sin(v.yaw[i]) - e.impulse[2] * Math.cos(v.yaw[i]) > 0.25 * Math.hypot(e.impulse[0], e.impulse[2]);
      if (e.part === 'leg' && behind && !down(c) && !(since(c, 'captain/knee') >= 0 && since(c, 'captain/knee') < kneels() + 3)) { counters['captain/knee'] = c.tick; delete counters['captain/long']; c.act({ signal: 'captain/kneels' }); }
    }
  // The door is open, and somebody comes out and looks at him.
  if (counters.opened !== undefined && c.used('belt') && counters['mo/done'] !== undefined && now !== YIELDS && since(c, 'opened') > 1) { enter(c, YIELDS); c.act({ signal: 'captain/yields' }); c.act({ signal: 'pilgrims/paroled' }); }
  if (mode(c) === YIELDS) { v.anim[i] = since(c, 'captain/at') < 1.2 ? anim.idle : anim.kneel; return; }

  belt(c, i);
  if (c.id === 'court' && counters['mo/done'] !== undefined && (counters['captain/knees'] ?? 0) >= ENOUGH && down(c) && since(c, 'captain/knee') > 1) {
    enter(c, YIELDS);
    c.act({ signal: 'captain/yields' });
    c.act(lines.yields);
    host(c).s.props.find((p) => p.id === 'belt')!.active = false;
    return;
  }
  if (now === SEATED) return enter(c, STEPS);
  const near = prey(c, i, 7.5);
  if (now === STEPS || now === WALKS_IN) {
    // It is coming down in there. He stops where he is, and looks up like everybody else.
    if (counters['mo/way'] === 2 && counters['mo/done'] === undefined) { counters['captain/wind'] = 0; v.anim[i] = anim.idle; turn(c, i, DOME[0], DOME[2], 1.6); return; }
    // Anybody close gets the sword. Otherwise he goes about his business.
    if (near || (counters['captain/wind'] ?? 0) > 0) return fight(c, i);
    if (now === STEPS) {
      if (step(c, i, GUARD[0], GUARD[2], 1.9) || flat([v.x[i], 0, v.z[i]], GUARD) < 0.8) { v.anim[i] = anim.brace; turn(c, i, -184, 680, 2); }
      if (t > 14 && !prey(c, i, 15) && (t > 40 || !prey(c, i, 30))) { enter(c, WALKS_IN); counters['captain/leg'] = 1; c.act({ signal: 'captain/goes' }); }
      // Somebody has got into the house another way.
      if ((c.id === 'court' || c.id === 'star') && t > 3 && c.players.some((p) => p.health > 0 && p.position[1] < -20 && flat(p.position, DOME) < 20)) { enter(c, WALKS_IN); counters['captain/leg'] = 1; c.act({ signal: 'captain/goes' }); }
      return;
    }
    const leg = counters['captain/leg'];
    turn(c, i, IN[leg][0], IN[leg][2], 2.6);
    // Whoever is stuck is there all the same after a while, but nobody sees him get there.
    const late = t > 12 * leg && hidden(g, v.x[i], v.y[i], v.z[i]) && hidden(g, ...IN[leg]);
    if (step(c, i, IN[leg][0], IN[leg][2], 1.75) || late || (t > 12 * leg && flat([v.x[i], 0, v.z[i]], IN[leg]) < 1.2)) {
      if (late) [v.x[i], v.y[i], v.z[i]] = IN[leg];
      if (leg === IN.length - 1) enter(c, WAITS); else counters['captain/leg'] = leg + 1;
    }
    return;
  }
  if (now === WAITS) {
    // Something is coming through his roof, and he stays on his knees.
    const busy = counters['mo/way'] !== undefined && counters['mo/done'] === undefined;
    // On his knees under forty candles, with his back to nobody. He gets up when somebody is close enough.
    v.anim[i] = t < 1 ? anim.idle : anim.kneel;
    turn(c, i, NORTH_DOOR[0], NORTH_DOOR[2], 1.2);
    const p = prey(c, i, 15);
    if (!busy && ((p && (c.id === 'court' || c.id === 'star') && !g.world.covered(v.x[i], v.y[i] + 1.4, v.z[i], p.position[0], p.position[1] + 1.2, p.position[2])) || c.work('waiting') > 0.12)) {
      enter(c, FIGHTS);
      c.act({ signal: 'captain/stands' });
      c.act(lines.hat);
    }
    return;
  }
  // He hears it before they do. He lets them stand there and goes back to his place, and whoever shoots at him looks where it will come down.
  if (counters['mo/way'] === 2 && counters['mo/done'] === undefined && counters['ring/down'] === undefined && !down(c)) {
    counters['captain/wind'] = 0;
    if (flat([v.x[i], 0, v.z[i]], DOME) < 0.7 || !towards(c, i, DOME, 3.2)) { v.anim[i] = anim.kneel; turn(c, i, NORTH_DOOR[0], NORTH_DOOR[2], 1.6); }
    return;
  }
  if (t > 9) say(c, 'walk', lines.walk);
  if (t > 24) say(c, 'names', lines.stand);
  if (t > 14 && since(c, 'captain/knee') < 0) say(c, 'knee', lines.knee);
  fight(c, i);
}
