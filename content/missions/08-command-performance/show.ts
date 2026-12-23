import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, call, follow, land, lit, spin, SPIN, stagePoint, STAGE, swing, SWING, wander, X, Z } from './machines.ts';
import { areas, traps } from './places.ts';
import { lines } from './lines.ts';

// The whole evening runs from here, every tick, in every act. Nothing in it asks what the party did before, only what is
// true now. All of it lives in counters, so a checkpoint or a late joiner finds the same evening.

type C = MissionContext;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const between = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const cast = ['cast0', 'cast1', 'cast2', 'cast3'] as const;

/** The play. The four run, beg and fall, lie there for the applause, get up and do it again. */
export const PLAY = 60;
const scene: { from: number; to: number; at: keyof typeof areas; line?: Action }[] = [
  { from: 2, to: 7, at: 'wingL', line: lines.one }, { from: 18, to: 22, at: 'apron', line: lines.two }, { from: 34, to: 37, at: 'trapEast', line: lines.three }, { from: 54, to: 59, at: 'wingR' },
];
/** Seconds into the play, or -1 once it has stopped. */
export const minute = (c: C) => (c.counters['play/stopped'] === undefined ? ((c.tick - (c.counters['play/began'] ?? c.tick)) / 30) % PLAY : -1);
export const stopped = (c: C) => c.counters['play/stopped'] !== undefined;
const off = (c: C, i: number) => c.counters['off/' + i] !== undefined;
export const freed = (c: C) => cast.every((_, i) => off(c, i));
/** In the actors' coats with empty hands. Nobody in the house looks twice. */
export const disguised = (c: C) => c.counters['cast/coats'] !== undefined && host(c).s.weaponsLowered && !stopped(c);

function leave(c: C, i: number) {
  if (off(c, i)) return;
  c.counters['off/' + i] = c.tick;
  c.act({ person: cast[i], mode: 'hide' });
  c.act({ signal: 'cast/leaves' });
}
/** Whatever ends the play: a shot, the dark, the trap, or nobody left to act in it. */
export function stop(c: C, quietly = false) {
  if (!mark(c, 'play/stopped')) return;
  cast.forEach((_, i) => leave(c, i));
  c.act({ signal: 'play/stops' });
  c.act({ director: true });
  if (c.counters['cast/coats'] !== undefined) c.act({ weaponsLowered: false });
  if (quietly) return;
  c.act({ signal: 'moment/lights' });
  c.act(lines.begin);
}

function perform(c: C) {
  const g = host(c), t = minute(c);
  mark(c, 'play/began');
  let at = areas.wingR.center as Vec3, last = at, k = 0, beat = 0;
  scene.forEach((s, n) => { if (t >= s.from) { last = n ? (areas[scene[n - 1].at].center as Vec3) : (areas.wingR.center as Vec3); at = areas[s.at].center as Vec3; k = clamp((t - s.from) / (s.to - s.from)); beat = n; } });
  if (scene[beat].line && t >= scene[beat].to && c.counters['play/line'] !== beat) { c.counters['play/line'] = beat; c.act(scene[beat].line!); c.act({ signal: 'play/beat' + beat }); }
  if (t < 1) c.counters['play/line'] = -1;
  const middle = between(last, at, k);
  g.s.people.forEach((h) => {
    const i = cast.indexOf(h.id as (typeof cast)[number]);
    if (i < 0 || off(c, i)) return;
    h.position = [middle[0] + (i % 2 ? 0.62 : -0.62), STAGE, middle[2] + (i < 2 ? -0.55 : 0.55)];
  });
  // Relief. Whoever stands among them in the same coat takes a place, and one of them walks off.
  if (disguised(c)) {
    const here = c.players.some((p) => p.health > 0 && Math.abs(p.position[1] - STAGE) < 0.6 && Math.hypot(p.position[0] - middle[0], p.position[2] - middle[2]) < 3);
    c.counters['relief'] = here ? (c.counters['relief'] ?? 0) + 1 / 30 : 0;
    const next = cast.findIndex((_, i) => !off(c, i));
    if (next >= 0 && c.counters['relief'] > 2.2) { c.counters['relief'] = 0; if (next === 0) c.act(lines.relief); leave(c, next); }
    // Then the party is the play. Kneeling when the line says so buys it more time.
    if (freed(c)) {
      const good = c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 2.2 && (beat !== 1 && beat !== 2 || p.stance === 'crouch'));
      c.counters['acting'] = good ? 0 : (c.counters['acting'] ?? 0) + 1 / 30;
      if (c.counters['acting'] > 14) { stop(c); c.act(lines.caught); }
    }
  }
}

/** Doors that open under people. Anyone of the four who is over one is gone. */
function trapdoors(c: C) {
  const w = host(c).world, base = w.panelBase(106);
  if (base === undefined) return;
  for (const [n, area] of [[1, 'trapEast'], [0, 'trapWest']] as const) if (w.hp[base + traps[n]] <= 0 && mark(c, 'trap/' + n)) {
    c.counters['trap/open' + n] = c.tick;
    const [x, , z] = areas[area].center;
    if (!stopped(c) && host(c).s.people.some((h) => (cast as readonly string[]).includes(h.id) && Math.hypot(h.position[0] - x, h.position[2] - z) < 2)) stop(c);
    hit(c, 'trap', x, z, 1.9);
  }
}

/** He is beaten by his own theatre. Any machine counts, twice at most, and four make an end of him. */
const ENOUGH = 4, FULL = 5000;
export const hits = (c: C) => c.counters['herald/hits'] ?? 0;
function hit(c: C, by: string, x: number, z: number, radius: number) {
  const g = host(c), boss = c.boss('herald');
  if (!boss?.health) return;
  const v = g.s.army.view, i = v.id.indexOf(boss.id), key = 'by/' + by;
  if (Math.hypot(v.x[i] - x, v.z[i] - z) > radius || (c.counters[key] ?? 0) > 1 || (since(c, 'herald/hurt') >= 0 && since(c, 'herald/hurt') < 1.5)) return;
  c.counters[key] = (c.counters[key] ?? 0) + 1;
  c.counters['herald/hits'] = hits(c) + 1;
  c.counters['herald/hurt'] = c.tick;
  stop(c);
  c.act({ signal: 'herald/hit' + hits(c) });
  if (hits(c) < ENOUGH) return c.act([lines.hurt1, lines.hurt2, lines.hurt3][hits(c) - 1]);
  g.s.army.hp[i] = 1;
  wound(g, i, FULL * 2, [0, -3, 0], 'crush');
  c.act({ signal: 'herald/silent' });
}
const rounds: (keyof typeof areas)[] = ['lectern', 'fly0', 'trapEast', 'fly1', 'lectern', 'apron', 'fly2'];
function herald(c: C) {
  const g = host(c), boss = c.boss('herald');
  if (!boss?.health) return;
  const a = g.s.army, v = a.view, i = v.id.indexOf(boss.id);
  // Steel and lead stop at his staff.
  if (a.hp[i] < FULL) { if (since(c, 'parry') < 0 || since(c, 'parry') > 0.6) { c.counters.parry = c.tick; c.act({ signal: 'herald/parry' }); } if (c.elapsed > 0.2) mark(c, 'herald/challenged'); }
  a.hp[i] = FULL;
  const house = Math.atan2(X - areas.house.center[0], Z - areas.house.center[2]);
  let to = areas.lectern.center as Vec3, yaw = house, walking = false;
  if (stopped(c)) {
    // He walks his marks and talks, from one thing that can fall on him to the next.
    const hold = 2.4, pace = 1.6, t0 = since(c, 'play/stopped'), legs = rounds.map((r, k) => { const p = areas[r].center, q = areas[rounds[(k + 1) % rounds.length]].center; return Math.hypot(q[0] - p[0], q[2] - p[2]) / pace; });
    let t = t0 % legs.reduce((n, l) => n + l + hold, 0), k = 0;
    while (t > hold + legs[k]) { t -= hold + legs[k]; k++; }
    const p = areas[rounds[k]].center as Vec3, q = areas[rounds[(k + 1) % rounds.length]].center as Vec3, f = clamp((t - hold) / (legs[k] || 1));
    to = between(p, q, f);
    walking = f > 0;
    if (walking) yaw = Math.atan2(p[0] - q[0], p[2] - q[2]);
  }
  if (since(c, 'herald/hurt') >= 0 && since(c, 'herald/hurt') < 1.4) walking = false;
  else { v.x[i] = to[0]; v.z[i] = to[2]; }
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], STAGE + 0.45);
  v.yaw[i] = yaw;
  v.anim[i] = ANIMS.indexOf(walking ? 'walk' : 'idle');
  for (const p of g.s.players) {
    const [x, y, z] = p.position;
    if (p.health <= 0 || disguised(c) || Math.hypot(x - v.x[i], z - v.z[i]) > 1.9 || Math.abs(y - v.y[i]) > 1.5) continue;
    const key = 'staff/' + p.id, before = since(c, key);
    if (before >= 0 && before < 1.6) continue;
    c.counters[key] = c.tick;
    c.act({ signal: 'herald/staff' });
    if (before >= 0) hurt(g, p, 22, [v.x[i], v.y[i] + 1.3, v.z[i]]);
  }
}

/** Ropes, crank and lever. They work from the first minute to the last, on whoever is standing in the way. */
export const rigs = ['rig/swing', 'rig/deck', 'rig/weight'] as const;
const pause = { 'rig/swing': SWING.seconds + SWING.reset, 'rig/deck': SPIN.seconds + SPIN.reset, 'rig/weight': 4 } as const;
export const ties = ['tie/0', 'tie/1', 'tie/2'] as const;
function machines(c: C) {
  const m = c.counters, g = host(c), boss = c.boss('herald'), v = g.s.army.view, i = boss?.health ? v.id.indexOf(boss.id) : -1;
  for (const id of rigs) {
    const on = !!c.prop(id)?.active, was = m[id + '/on'];
    m[id + '/on'] = on ? 1 : 0;
    if (was && !on) { m[id] = c.tick; if (id === 'rig/weight') call(c); }
    else if (!on && since(c, id) > pause[id]) c.act({ setProp: id, active: true });
  }
  const [u, w] = i >= 0 ? across(v.x[i], v.z[i]) : [99, 99];
  if (swing(c, Math.abs(w - SWING.lane) < 1.5 ? u : undefined)) hit(c, 'swing', v.x[i], v.z[i], 1);
  // The four are quicker off a moving stage than anybody.
  const going = since(c, 'rig/swing') >= 0 && since(c, 'rig/swing') < SWING.seconds || since(c, 'rig/deck') >= 0 && since(c, 'rig/deck') < 1;
  if (going && !stopped(c)) stop(c);
  spin(c);
  if (since(c, 'rig/deck') > 0.6 && since(c, 'rig/deck') < SPIN.seconds) hit(c, 'deck', X, Z, 2.3);
  for (const [n, area] of [[0, 'fly0'], [1, 'fly1'], [2, 'fly2']] as const) if (c.used('fly/' + n) && mark(c, 'fell/' + n)) { m['fell/at' + n] = c.tick; if (!stopped(c)) stop(c); }
  for (const [n, area] of [[0, 'fly0'], [1, 'fly1'], [2, 'fly2']] as const) if (since(c, 'fell/at' + n) > 0.4 && since(c, 'fell/at' + n) < 0.9) hit(c, 'flats', areas[area].center[0], areas[area].center[2], 3.1);
  if (ties.every((id) => c.used(id)) && mark(c, 'curtain')) { c.act({ signal: 'curtain/fall' }); if (!stopped(c)) stop(c); if (w > 0.8) hit(c, 'curtain', v.x[i], v.z[i], 1); }
  // Once the play has stopped the follow spot is his weapon. It drops a weight on whoever it settles on, and he is not exempt.
  const own = since(c, 'rig/weight') >= 0 && since(c, 'rig/weight') < 2, down = land(c, own ? 0.8 : 1.35, 1.7, 165, own ? 30 : 48);
  if (down) hit(c, 'weight', down[0], down[1], 1.9);
  if (!stopped(c) || g.s.lightsOut || (!boss?.health && !own)) { if (c.prop('spot')?.active && m['weight/call'] === undefined) c.act({ setProp: 'spot', active: false }); return; }
  if (m['weight/call'] !== undefined) return;
  const who = lit(c), d = follow(c, who ?? wander(c), 3.6);
  m['spot/held'] = who && d < 1 ? (m['spot/held'] ?? 0) + 1 : 0;
  if (m['spot/held'] < 28 || (m['weight/rest'] !== undefined && since(c, 'weight/rest') < 2.4)) return;
  m['spot/held'] = 0;
  call(c);
}

/** Empty coats on a rail. With them on, and hands down, the whole house takes the party for its actors. */
function disguise(c: C) {
  const g = host(c), squads = g.s.acts.squads, on = disguised(c);
  if (c.used('coats') && mark(c, 'cast/coats')) c.act({ weaponsLowered: true });
  if (on !== !!c.counters['calm/on']) {
    c.counters['calm/on'] = on ? 1 : 0;
    for (const q of squads) if (!q.awake) q.calm = on;
  }
  // Somebody raised a gun in front of sixty people.
  if (c.counters['cast/coats'] !== undefined && !g.s.weaponsLowered && !stopped(c)) stop(c);
}

/** The four, once they are off. They wait in the dressing rooms, and go with the first of the party who comes for them. */
function witnesses(c: C) {
  const g = host(c);
  for (const h of g.s.people) {
    const i = cast.indexOf(h.id as (typeof cast)[number]);
    if (i < 0 || !off(c, i) || h.mode !== 'hide' || since(c, 'off/' + i) < 3) continue;
    const p = c.near(h.position, 3.2);
    if (!p) continue;
    h.mode = 'follow'; h.player = p.id; h.hideAt = undefined;
    if (mark(c, 'met')) c.act(lines.met);
  }
}
export const along = (c: C) => cast.map((id) => c.person(id)!).filter(Boolean);

/** Sixty in the seats. When it stops being a play some of them reach for something and the rest reach for the door. */
function audience(c: C) {
  if (!stopped(c)) return;
  const t = since(c, 'play/stopped');
  for (const [n, at] of [1.2, 7, 15].entries()) if (t > at && mark(c, 'seats/' + n)) c.act({ group: 'seats' + n, pose: n === 1 ? 'flee' : 'join' });
  if (t > 3 && mark(c, 'seats/3')) c.act({ group: 'seats3', pose: 'flee' });
  // Those who ran are gone once nobody is looking.
  if (c.tick % 30 || t < 12) return;
  const g = host(c), a = g.s.army, v = a.view, out = [a.groups.indexOf('seats1'), a.groups.indexOf('seats3')];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] === 7 && out.includes(a.group[i]) && !c.players.some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 9 || !g.world.covered(p.position[0], p.position[1] + 1.5, p.position[2], v.x[i], v.y[i] + 1.2, v.z[i]))) c.retire(v.id[i]);
}

export function evening(c: C) {
  disguise(c);
  if (!stopped(c)) {
    perform(c);
    // Anything loud inside or out, or a fight anywhere in the house, ends the play.
    if (c.noise > 30 || (c.id !== 'queue' && c.seen && !disguised(c))) stop(c);
    if (c.used('board')) { host(c).s.lightsOut = 900; stop(c, true); }
    // A later act means that the evening has moved on without this.
    if (c.id === 'herald' || c.id === 'bridge') stop(c, true);
  }
  machines(c);
  trapdoors(c);
  herald(c);
  witnesses(c);
  audience(c);
}
