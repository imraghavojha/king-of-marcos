import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since, user } from '../06-home-court/host.ts';
import { broken, loose, out, pull } from './dam.ts';
import { change, facing, first, over, scenes, wayOf } from './life.ts';
import { areas, crownY, damZ, PIN, wedges } from './places.ts';
import { BUS, PILE, POST, posts, SAW, SLACK, TOW } from './posts.ts';
import { lines } from './lines.ts';

/**
 * Three things hold the dam, and each of them goes in another way. In any order.
 *
 * West, a wedge that is half sawn through: saw while the man with the lamp walks on, lie still while he leans over.
 * Middle, the king post, with three men at it: whoever carries a timber is one of them, for as long as he does not run.
 * East, a brace too heavy for hands, and the bus that brought it, still on its chain: drive, and do not be slow about it.
 *
 * Every one of them can be done loudly as well, with more time or with dynamite. dam.ts says what the river does about it.
 */
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const up = (c: C) => host(c).s.players.filter((p) => p.health > 0);
export const bus = (c: C) => host(c).s.vehicles.find((v) => v.tag === BUS.tag);
export const drives = (c: C) => { const v = bus(c); return v ? up(c).find((p) => p.vehicle === v.id) : undefined; };
/** Has a timber on the shoulder. */
export const hauls = (c: C, id: number) => c.counters['plank/' + id] !== undefined;
const scene = (id: string) => scenes.find((s) => s.id === id)!;
/** The men at the post still think that everything is as it was. */
export const fooled = (c: C) => { const s = scene('gang'), { hp } = host(c).s.army; return !over(c, 'gang') && s.units.some((_, k) => hp[first('gang') + k] > 0); };

/** Metres from its brace at which the bus has nothing left of its chain. */
const LONG = Math.hypot(BUS.at[0] - wedges[TOW][0], BUS.at[2] - wedges[TOW][2]) + SLACK;
/** Metres per second at which the oak comes out: any bus that drives off has it at the first go. One that creeps is held like a dog. */
export const JERK = 2.4;

/** Seen with a saw in his hand, or standing where nobody should stand. */
function watchman(c: C) {
  const m = c.counters, g = host(c), s = scene('watch'), i = first('watch'), v = g.s.army.view;
  const sawn = m['work/wedge0'] ?? 0, works = sawn > (m['saw/was'] ?? 0);
  if (sawn !== m['saw/was']) m['saw/was'] = sawn;
  if (works) m['saw/at'] = c.tick;
  if (over(c, 'watch') || g.s.army.hp[i] <= 0) return;
  const leans = v.anim[i] === facing('spot') && wayOf(s, m) === '';
  const seen = leans && up(c).some((p) => p.vehicle === null && !hauls(c, p.id) && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 8 && p.position[2] > v.z[i] + 1
    // Low and still, he is one more trunk among the others.
    && (p.stance !== 'crouch' || (m['saw/at'] !== undefined && since(c, 'saw/at') < 0.3))
    && !g.world.covered(v.x[i], v.y[i] + 1.6, v.z[i] + 0.3, p.position[0], p.position[1] + 1.2, p.position[2]));
  m['watch/eye'] = Math.max(0, (m['watch/eye'] ?? 0) + (seen ? 1 : -0.5));
  // A second and a bit, in which the light stops and he bends further.
  if (m['watch/eye'] < 36) return;
  alarm(c, 'watch');
  c.act(cue('watch/calls'));
}
/** They have understood. The men at the post, and the one above them. */
export function alarm(c: C, by: string) {
  for (const id of ['watch', 'gang']) if (!over(c, id)) { c.counters[`life/${id}/over`] = c.tick + (id === by ? 0 : 20); c.act(cue(`life/${id}/over`)); }
}

function timber(c: C) {
  const g = host(c), m = c.counters, gang = first('gang'), v = g.s.army.view;
  if (g.events.some((e) => e.type === 'mission' && e.phase === 'plank')) {
    const by = user(c, 'plank'), p = (by ? [by] : up(c)).filter((q) => q.vehicle === null && !hauls(c, q.id)).sort((a, b) => flat(a.position, PILE) - flat(b.position, PILE))[0];
    if (p && flat(p.position, PILE) < 3) { m['plank/' + p.id] = c.tick; c.act(cue('plank/up/' + p.id)); if (mark(c, 'plank/first') && fooled(c)) c.act(lines.plank); }
  }
  for (const p of g.s.players) {
    const key = 'plank/' + p.id, odd = 'plank/odd' + p.id;
    if (m[key] === undefined) continue;
    const busy = g.events.some((e) => (e.type === 'shot' && e.shooter === p.id) || (e.type === 'playerHurt' && e.player === p.id)) || c.melee(p.id);
    if (p.health <= 0 || p.vehicle !== null || p.stunt || busy || loose(c)) { delete m[key]; delete m[odd]; c.act(cue('plank/down/' + p.id)); continue; }
    if (!fooled(c)) continue;
    // Nobody runs with a timber. Not for pay, and not here.
    const near = flat(p.position, wedges[POST]) < 11, fast = Math.hypot(p.velocity[0], p.velocity[2]) > fit(4.6);
    m[odd] = Math.max(0, (m[odd] ?? 0) + (near && fast ? 1 : -0.5));
    if (m[odd] > 12 && mark(c, 'plank/fire')) c.act(lines.fire);
    if (m[odd] > 50) { delete m[key]; delete m[odd]; c.act(cue('plank/down/' + p.id)); alarm(c, 'gang'); continue; }
    if (flat(p.position, wedges[POST]) < 3.4 && Math.abs(p.position[1] - wedges[POST][1]) < 1.2 && mark(c, 'post/hold')) for (const a of [cue('post/hold'), lines.hold] as Action[]) c.act(a);
  }
  // With a lever, and three men who help, it takes half the time.
  const work = m['work/wedge2'] ?? 0, was = m['post/was'] ?? 0;
  if (work > was && up(c).some((p) => hauls(c, p.id) && flat(p.position, wedges[POST]) < 3) && c.prop('wedge2')?.active) m['work/wedge2'] = work + 1;
  // Without one they would see somebody who hits their post with a hammer.
  else if (work > was && fooled(c) && up(c).some((p) => flat(p.position, wedges[POST]) < 3)) alarm(c, 'gang');
  m['post/was'] = m['work/wedge2'] ?? 0;
  if (out(c, POST) && fooled(c)) {
    if (wayOf(scene('gang'), m) !== 'gone') { change(c, scene('gang'), 'gone'); m['post/gone'] = c.tick; }
    if (since(c, 'post/gone') > 1.7) alarm(c, 'gang');
  }
  // Men who only half look have no eye for somebody with a timber.
  if (c.tick % 15 === 0) {
    const a = g.s.army, all = up(c), hidden = all.length > 0 && all.every((p) => hauls(c, p.id));
    for (const q of g.s.acts.squads) {
      const i = q.first, near = Math.hypot(v.x[i] - wedges[POST][0], v.z[i] - wedges[POST][2]) < 60, key = 'plank/calm' + a.group[i];
      if (hidden && near && !q.awake && !q.calm) { q.calm = true; m[key] = 1; }
      else if (!hidden && m[key] !== undefined && q.calm && !q.awake && i !== gang) { q.calm = false; }
    }
    if (!hidden) for (const k of Object.keys(m)) if (k.startsWith('plank/calm')) delete m[k];
  }
}

/** A chain between seven tons of bus and an oak as long as it is. */
function chain(c: C) {
  const m = c.counters, v = bus(c), g = host(c);
  if (!v || out(c, TOW) || v.health <= 0) return;
  const a = wedges[TOW], dx = v.position[0] - a[0], dz = v.position[2] - a[2], d = Math.hypot(dx, dz) || 1;
  if (d < LONG - 1.2) { if (m['tow/taut'] !== undefined && d < LONG - 3) delete m['tow/taut']; return; }
  const away = (v.velocity[0] * dx + v.velocity[2] * dz) / d;
  if (d < LONG) return;
  if (away >= JERK) {
    pull(c, 'wedge1');
    v.speed *= 0.55;
    m['tow/out'] = c.tick;
    c.act(cue('tow/out'));
    return;
  }
  // It goes no further. Back to where the chain hangs again, and one more run at it.
  const x = a[0] + (dx / d) * (LONG - 0.05), z = a[2] + (dz / d) * (LONG - 0.05);
  v.position = [x, g.world.groundHeight(x, z, v.position[1] + 0.6), z];
  v.speed = away > 0.4 ? -0.35 * v.speed : 0;
  if (mark(c, 'tow/taut')) c.act(cue('tow/taut'));
}

export function pins(c: C) {
  if (broken(c)) return;
  choose(c);
  watchman(c);
  timber(c);
  chain(c);
  // The first one that gives without anybody having seen who it was.
  if (out(c, SAW) && fooled(c) && wayOf(scene('gang'), c.counters) === '' && mark(c, 'post/look')) change(c, scene('gang'), 'glance');
  // A blow in the west is a blow in the middle. A bus is a bus.
  if (out(c, TOW) && fooled(c) && mark(c, 'tow/heard')) alarm(c, 'watch');
}

const UNDER_WAY = 0.2;
/** Which of the three the arrow is for. It stays with one until that is out, or until somebody has clearly begun another: an arrow that changes its mind leads nowhere. */
function choose(c: C) {
  const left = [SAW, POST, TOW].filter((k) => !out(c, k)), now = c.counters['dam/next'], done = (k: number) => c.work('wedge' + k);
  if (!left.length) return;
  const other = left.find((k) => k !== now && done(k) > UNDER_WAY && done(k) > (left.includes(now) ? done(now) : 0) + 0.15 && up(c).some((p) => flat(p.position, wedges[k]) < 6));
  const k = other ?? (left.includes(now) ? now : left[0]);
  if (k !== now) c.counters['dam/next'] = k;
}
/** Whoever has gone over the back of the crown stands in the river. In the middle the wall is taller there than he can reach and there is no ladder, so
 * under an arrow on the crown above him he went to and fro for a minute and a half. At both ends it is low enough: the nearer one of them. */
function river([x, y, z]: Vec3): Vec3 | null {
  // At the dam itself he is out when he stands on the crown, and not when his knees are over the water: with the arrow on a wedge behind him while he
  // still hung on the timber he let go of it and fell back in, every second and a half (2 January). Further back the bank is out at once.
  if (y > (z > damZ - 2 ? crownY - 0.3 : -42) || z > damZ - 0.6 || z < damZ - 16 || x < 454 || x > 473.5) return null;
  const west = x < damMiddle;
  // From under the road bridge out between its piers first. One place that stays: an arrow beside him that went along with him wherever he went led nowhere.
  if (z < 40 && (west ? x < 459.5 : x > 468.5)) return [west ? 461 : 467, -42.6, 38];
  if (z < 41) return [west ? 460 : 468, -42.6, 42.6];
  return west ? [456.2, crownY, damZ - 0.4] : [471.8, crownY, damZ - 0.4];
}
const damMiddle = 464;
/** Where the arrow points: the one somebody is at, or else the quiet ones first. */
export function next(c: C): Vec3 | null {
  const me = up(c)[0], left = [SAW, POST, TOW].filter((k) => !out(c, k));
  if (!me) return left.length ? wedges[left[0]] : PIN;
  const low = river(me.position);
  if (low) return low;
  if (!left.length) return PIN;
  const driver = drives(c), carrier = up(c).find((p) => hauls(c, p.id));
  // Once the chain is free the others can be working on the next wedge already.
  if (driver && !out(c, TOW)) return road(c, driver);
  const k = carrier && left.includes(POST) ? POST : (left.find((o) => o === c.counters['dam/next']) ?? left[0]);
  if (k === SAW) return wedges[SAW];
  if (k === POST) return fooled(c) && !carrier ? PILE : wedges[POST];
  const v = bus(c);
  // A crew already working by hand can be driven back into the bed.
  // Keep the brace in sight instead of sending them up the bank for the bus.
  if (!v || v.health <= 0 || c.work('wedge1') > UNDER_WAY) return wedges[TOW];
  // Out of the mud at the end of the crown, and not through whoever stands in the bed.
  if (me.position[1] < -42 && me.position[0] < 474) return [476.5, -41.4, 44.6];
  // She is twelve metres long. Whoever has a hand on her is there.
  return up(c).some((p) => p.use === 'drive' || flat(p.position, v.position) < 5) ? road(c, me) : [...v.position];
}
/** The arrow is for the first of them. Whoever else stands in the river has one of his own, out of it: when the first was out it led the others up against the wall in the middle. */
export const own = (c: C, p: PlayerState): Vec3 | undefined => (p.health > 0 && p !== up(c)[0] && river(p.position)) || undefined;
/** East over the grass and on along University Drive. */
const road = (_c: C, _p: PlayerState): Vec3 => [areas.eastRoad.center[0] + 10, -37.6, 34];
/** Somebody has begun, and it does not matter with which. */
export const begun = (c: C) => !!drives(c) || up(c).some((p) => hauls(c, p.id) || flat(p.position, PILE) < 4 || flat(p.position, BUS.at) < 6);
export { posts };
