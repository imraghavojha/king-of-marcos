import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, call, follow, land, lit, spin, SPIN, stagePoint, STAGE, swing, SWING, wander, X, Z } from './machines.ts';
import { areas, rooms, traps } from './places.ts';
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
/** On the stage, in the seats or on the galleries above them. The drum and the laughter cover everything else. */
export const inHall = (p: { health: number; position: Vec3 }) => {
  const [u, v] = across(p.position[0], p.position[2]);
  return p.health > 0 && Math.abs(u) < 10 && v > -6 && v < 13 && p.position[1] > STAGE - 0.9;
};
const onBoards = (p: { health: number; position: Vec3 }) => {
  const [u, v] = across(p.position[0], p.position[2]);
  return p.health > 0 && Math.abs(u) < 5.4 && v > -4 && v < 5.5 && Math.abs(p.position[1] - STAGE) < 0.9;
};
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
  c.act({ signal: 'moment/spotted' });
  c.act(lines.begin);
}

function perform(c: C) {
  // It has been going for a while when the party arrives. The opening scene looks in as the four run down to the footlights.
  if (c.counters['play/began'] === undefined) { c.counters['play/began'] = c.tick - 15 * 30; c.counters['play/line'] = 0; }
  const g = host(c), t = minute(c);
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

/**
 * He is beaten by his own theatre, and he learns. A machine that has hit him once does not hit him again, unless too few
 * others are left to finish it: flats, trap and curtain only fall once, and somebody may have wasted them.
 */
const ENOUGH = 4, FULL = 5000;
export const hits = (c: C) => c.counters['herald/hits'] ?? 0;
/** What can still fall, turn or swing, with the place on the stage that belongs to it, and what a friend would shout. */
const works = (c: C): { by: string; at: Vec3; say: Action }[] => {
  const w = host(c).world, base = w.panelBase(106), bar = [0, 1, 2].find((n) => !c.used('fly/' + n)), tie = ties.find((id) => !c.used(id));
  return [
    { by: 'swing', at: areas.swingRope.center, say: lines.hintSwing },
    { by: 'deck', at: areas.crank.center, say: lines.hintDeck },
    ...(base !== undefined && w.hp[base + traps[1]] > 0 ? [{ by: 'trap', at: areas.lever.center, say: lines.trapdoor }] : []),
    ...(bar !== undefined ? [{ by: 'flats', at: areas[(['fly0', 'fly1', 'fly2'] as const)[bar]].center, say: lines.hintFlats }] : []),
    { by: 'weight', at: areas.weightRope.center, say: lines.hintWeight },
    ...(tie ? [{ by: 'curtain', at: areas.apron.center, say: lines.hintCurtain }] : []),
  ];
};
const known = (c: C, by: string) => c.counters['by/' + by] ?? 0;
/** After a minute without a hit he is tired, and falls for anything again, however often he has seen it. */
const tired = (c: C) => since(c, 'herald/hurt') > 60 || (since(c, 'herald/hurt') < 0 && since(c, 'play/stopped') > 60);
const allowed = (c: C) => (tired(c) ? Infinity : works(c).filter((k) => !known(c, k.by)).length + hits(c) < ENOUGH ? 2 : 1);
const fresh = (c: C) => works(c).filter((k) => known(c, k.by) < allowed(c));
/** One idea after the other, never the same one twice in a row. */
export const hint = (c: C): Action => {
  const n = (c.counters['hints'] = (c.counters['hints'] ?? -1) + 1), list = fresh(c);
  return n && list.length ? list[(n - 1) % list.length].say : lines.idleHerald;
};
/** Him, until somebody has seen that bullets are no use. Then something that is. */
export const target = (c: C): Vec3 | null => {
  if (!c.boss('herald')?.health) return null;
  const list = fresh(c), late = Math.floor(Math.max(0, since(c, 'herald/hurt')) / 50);
  if (!list.length || !(since(c, 'herald/challenged') > 6 || c.elapsed > 25)) return areas.lectern.center as Vec3;
  // It stays the same one until it has worked, or until nothing has for a while.
  return list[(hits(c) + late) % list.length].at;
};
/** Seconds he stays down after a hit. Nothing else touches him in that time. */
const DOWN = 4;
function hit(c: C, by: string, x: number, z: number, radius: number) {
  const g = host(c), boss = c.boss('herald');
  if (!boss?.health) return;
  const v = g.s.army.view, i = v.id.indexOf(boss.id), key = 'by/' + by;
  if (Math.hypot(v.x[i] - x, v.z[i] - z) > radius || (since(c, 'herald/hurt') >= 0 && since(c, 'herald/hurt') < DOWN)) return;
  if ((c.counters[key] ?? 0) >= allowed(c)) {
    // He has seen that one. He steps aside and says so.
    if (since(c, 'herald/dodge') < 0 || since(c, 'herald/dodge') > 3) { c.counters['herald/dodge'] = c.tick; c.act({ signal: 'herald/dodge' }); if (mark(c, 'said/dodge')) c.act(lines.dodge); }
    return;
  }
  c.counters[key] = (c.counters[key] ?? 0) + 1;
  c.counters['herald/hits'] = hits(c) + 1;
  c.counters['herald/hurt'] = c.tick;
  stop(c);
  c.act({ signal: 'herald/by/' + by });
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
  if (a.hp[i] < FULL && c.tick > 5) { if (since(c, 'parry') < 0 || since(c, 'parry') > 0.6) { c.counters.parry = c.tick; c.act({ signal: 'herald/parry' }); } mark(c, 'herald/challenged'); }
  a.hp[i] = FULL;
  const house = Math.atan2(X - areas.house.center[0], Z - areas.house.center[2]);
  let to = areas.lectern.center as Vec3, yaw = house, walking = false;
  if (stopped(c)) {
    // He goes from mark to mark, and to whichever is nearest to somebody on his stage. So he can be led: across the
    // turntable, along the back, down to the footlights. Every third time he follows his script instead.
    const m = c.counters, k = m['h/to'] ?? 0, mark_ = areas[rounds[k]].center, x = m['h/x'] ?? X, z = m['h/z'] ?? Z, d = Math.hypot(mark_[0] - x, mark_[2] - z), pace = (hits(c) > 1 ? 2.5 : 2) / 30;
    if (since(c, 'herald/hurt') >= 0 && since(c, 'herald/hurt') < DOWN) { to = [x, STAGE, z]; m['h/there'] = c.tick; }
    else if (d > pace) { to = [x + ((mark_[0] - x) / d) * pace, STAGE, z + ((mark_[2] - z) / d) * pace]; walking = true; yaw = Math.atan2(x - mark_[0], z - mark_[2]); m['h/there'] = c.tick; }
    else {
      to = [x, STAGE, z];
      if (since(c, 'h/there') > 2.1) {
        const turn = (m['h/turn'] = (m['h/turn'] ?? 0) + 1), guest = c.players.filter(onBoards).sort((p, q) => Math.hypot(p.position[0] - x, p.position[2] - z) - Math.hypot(q.position[0] - x, q.position[2] - z))[0];
        let next = (k + 1) % rounds.length, best = Infinity;
        if (guest && turn % 3) rounds.forEach((r, n) => { const at = areas[r].center, e = Math.hypot(at[0] - guest.position[0], at[2] - guest.position[2]); if (areas[rounds[k]] !== areas[r] && e < best) { best = e; next = n; } });
        m['h/to'] = next;
        m['h/there'] = c.tick;
      }
    }
    m['h/x'] = to[0]; m['h/z'] = to[2];
  }
  v.x[i] = to[0];
  v.z[i] = to[2];
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], STAGE + 0.45);
  v.yaw[i] = yaw;
  v.anim[i] = ANIMS.indexOf(walking ? 'walk' : 'idle');
  for (const p of g.s.players) {
    const [x, y, z] = p.position;
    if (p.health <= 0 || disguised(c) || (since(c, 'herald/hurt') >= 0 && since(c, 'herald/hurt') < DOWN) || Math.hypot(x - v.x[i], z - v.z[i]) > 1.9 || Math.abs(y - v.y[i]) > 1.5) continue;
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
  if (c.id === 'page') return;
  if (c.id === 'bridge') return escape(c);
  for (const h of g.s.people) {
    const i = cast.indexOf(h.id as (typeof cast)[number]);
    if (i < 0 || !off(c, i)) continue;
    // Not onto that stage again. They go back to their room while somebody has it out with him.
    const lead = h.mode === 'follow' && c.players.find((p) => p.id === h.player);
    if (lead && inHall(lead) && c.boss('herald')?.health) { c.act({ person: h.id, mode: 'hide' }); h.hideAt = rooms[i]; }
    if (h.mode !== 'hide' || since(c, 'off/' + i) < 3) continue;
    const p = c.near(h.position, 3.2);
    if (!p || (inHall(p) && c.boss('herald')?.health)) continue;
    h.mode = 'follow'; h.player = p.id; h.hideAt = undefined;
    if (mark(c, 'met')) c.act(lines.met);
  }
}
export const along = (c: C) => cast.map((id) => c.person(id)!).filter(Boolean);
export const aboard = (c: C, i: number) => c.counters['aboard/' + i] !== undefined;
export const everybody = (c: C) => cast.every((_, i) => aboard(c, i));
export const bus = (c: C) => [c.vehicle('second'), c.vehicle('bus')].find((v) => v && v.health > 0);
const door = (c: C): Vec3 => { const b = bus(c); return b ? [b.position[0], b.position[1], b.position[2]] : (areas.busStop.center as Vec3); };
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Where the last act points: at whoever has not started yet, and then at the bus. */
export const next = (c: C): Vec3 => {
  const waiting = c.person(cast.find((_, i) => !aboard(c, i) && c.counters['out/' + i] === undefined) ?? '');
  return waiting ? waiting.position : door(c);
};
/** Somebody awake close to them. They make themselves small. */
function threatened(c: C, at: Vec3) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && Math.abs(v.y[i] - at[1]) < 2 && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 5) return true;
  return false;
}
/**
 * The way out. They leave their room when one of the party comes for them, or by themselves after a while, and run for
 * the bus wherever it stands. Fear stops them for eight seconds at most, less with a friend beside them.
 */
function escape(c: C) {
  const g = host(c), m = c.counters, to = door(c);
  const called = m['called'] !== undefined || cast.some((_, i) => aboard(c, i)) || along(c).some((h) => h.mode === 'follow' || !!c.near(h.position, 7)) || c.elapsed > 28;
  if (called && mark(c, 'called')) c.act(along(c).some((h) => c.near(h.position, 9)) ? lines.met : lines.alone);
  for (const [i, id] of cast.entries()) {
    const h = c.person(id);
    if (!h || !called || aboard(c, i)) continue;
    if (since(c, 'called') < i * 1.7) continue;
    if (flat(h.position, to) < 8.5) {
      mark(c, 'aboard/' + i); mark(c, 'out/' + i);
      c.act({ person: id, mode: 'wait' });
      const n = cast.filter((_, k) => aboard(c, k)).length;
      c.act({ signal: 'bus/aboard' + n });
      c.act([lines.count1, lines.count2, lines.count3, lines.count4][n - 1]);
      continue;
    }
    // A new way when there is none, or when somebody has moved the bus.
    const moved = Math.hypot(to[0] - (m['way/x' + i] ?? 1e9), to[2] - (m['way/z' + i] ?? 1e9)) > 6;
    if ((!g.s.errands[id] || moved) && since(c, 'way/' + i) !== 0 && (since(c, 'way/' + i) < 0 || since(c, 'way/' + i) > 1)) {
      m['way/' + i] = c.tick; m['way/x' + i] = to[0]; m['way/z' + i] = to[2];
      mark(c, 'out/' + i);
      c.act({ person: id, to, pace: 'run' });
    }
    // Somebody has blown the stairs away under them. They find another way down while nobody is looking.
    if (Math.hypot(h.position[0] - (m['last/x' + i] ?? 1e9), h.position[2] - (m['last/z' + i] ?? 1e9)) > 1.2) { m['last/x' + i] = h.position[0]; m['last/z' + i] = h.position[2]; m['last/' + i] = c.tick; }
    else if (since(c, 'last/' + i) > 11) {
      const [x, y, z] = h.position, seen = c.players.some((p) => p.health > 0 && !g.world.covered(p.position[0], p.position[1] + 1.5, p.position[2], x, y + 1.2, z));
      if (!seen || since(c, 'last/' + i) > 20) {
        const steps = [areas.southDoor.center, areas.southBridge.center, areas.busStop.center], n = (m['hop/' + i] = (m['hop/' + i] ?? -1) + 1), [a, b, d] = steps[Math.min(n, 2)];
        h.position = [a + (i % 2 ? 0.5 : -0.5), g.world.groundHeight(a, d, b + 0.8), d + (i < 2 ? 0.5 : -0.5)];
        h.mode = 'wait';
        delete g.s.errands[id];
        m['last/' + i] = c.tick;
      }
    }
    const friend = !!c.near(h.position, 9), fear = 'fear/' + i;
    if (g.s.errands[id] && (m[fear] ?? 0) < (friend ? 60 : 240) && threatened(c, h.position)) { m[fear] = (m[fear] ?? 0) + 1; g.s.errands[id].done -= 4.3 / 30; }
    else if (m[fear] && c.tick % 6 === 0) m[fear]--;
  }
}

/** The last minute. Whoever is close is in the bus, behind its driver, and it goes. Nobody is hurt from here on. */
const HOME: Vec3[] = [[128, -36, 326], [98, -35.6, 318], [70, -35, 300], [40, -34, 280]];
export function depart(c: C) {
  const g = host(c), b = bus(c), a = g.s.army, v = a.view;
  // For the whole ride: a last press of the key that got somebody in does not put them back out on the bank.
  if (b) for (const p of g.s.players) if (p.health > 0 && p.vehicle !== b.id) {
    p.vehicle = b.id; p.stance = 'driving'; delete p.carrying;
    if (!b.occupants.includes(p.id)) b.occupants.push(p.id);
  }
  if (!mark(c, 'departed')) {
    if (b && c.tick % 15 === 0) for (const id of [...cast, 'driver']) { const h = c.person(id); if (h) h.position = [...b.position]; }
    return;
  }
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i]) { const d = b ? flat([v.x[i], 0, v.z[i]], b.position) : 99; if (d < 30) c.retire(v.id[i]); }
  for (const group of new Set(a.groups)) if (group) c.act({ group, pose: 'flee' });
  g.s.missiles.length = 0;
  if (!b) return;
  // Somebody who is not a player sits at the wheel, so that the bus follows its route.
  b.occupants = [DRIVER, ...g.s.players.filter((p) => p.vehicle === b.id).map((p) => p.id)];
  // The spare one stands further along the road.
  b.route = HOME.filter((p) => p[0] < b.position[0] - 7).map((p) => [...p] as Vec3);
  b.waypoint = 0;
  b.cruise = 5;
}
const DRIVER = 99;

/**
 * Sixty in the seats. When it stops being a play some of them reach for something, and the rest go along their row, off
 * the end of the seating and out by the side doors, one behind the other, as people leave a theatre.
 */
const WALKING_OUT = 8, OUT_V = 11.05;
function audience(c: C) {
  if (!stopped(c)) return;
  const t = since(c, 'play/stopped'), g = host(c), a = g.s.army, v = a.view, dt = 1 / 30;
  for (const [n, at] of [1.2, 7, 15].entries()) if (n !== 1 && t > at && mark(c, 'seats/' + n)) c.act({ group: 'seats' + n, pose: 'join' });
  if (t > 95) return;
  const rows = [0, 1, 2, 3].map((n) => a.groups.indexOf('seats' + n)), out: [i: number, u: number, w: number, left: number][] = [];
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || !v.pose[i]) continue;
    const row = rows.indexOf(a.group[i]);
    if (row < 0) continue;
    // Two of the four groups go by themselves. Anybody else goes when the simulation has frightened him out of his seat.
    if (v.pose[i] === 7 || v.pose[i] === 3 || (v.pose[i] !== WALKING_OUT && (row === 1 && t > 5 || row === 3 && t > 2.4) && t * 30 > (v.id[i] % 9) * 9 + (row === 1 ? 150 : 72))) { v.pose[i] = WALKING_OUT; a.passive[i] = 1; a.calm[i] = 1; a.startle[i] = 0; }
    if (v.pose[i] !== WALKING_OUT) continue;
    const [u, w] = across(v.x[i], v.z[i]), side = u < 0 ? -1 : 1, off = Math.abs(u);
    out.push([i, u, w, off < 8 && Math.abs(w - OUT_V) > 0.3 ? 8 - off + Math.abs(w - OUT_V) + 4.6 : Math.max(0, 12.6 - side * u)]);
  }
  // Whoever is nearest the door goes first, and nobody walks into the back of the man in front.
  out.sort((p, q) => p[3] - q[3]);
  for (const [n, [i, u, w, left]] of out.entries()) {
    const side = u < 0 ? -1 : 1, off = Math.abs(u);
    if (left < 0.4) { c.retire(v.id[i]); continue; }
    const down = off < 7.9 && !(Math.abs(w - OUT_V) < 0.3 && v.y[i] < STAGE - 1), across_ = !down && Math.abs(w - OUT_V) > 0.15;
    const du = down ? side : across_ ? 0 : side, dw = across_ ? Math.sign(OUT_V - w) : 0, step = 3.1 * dt, to = stagePoint(u + du * step, w + dw * step);
    let wait = false;
    for (let k = 0; k < n && !wait; k++) { const j = out[k][0]; wait = a.hp[j] > 0 && Math.abs(v.y[j] - v.y[i]) < 1 && Math.hypot(v.x[j] - to[0], v.z[j] - to[2]) < 0.62; }
    v.yaw[i] = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]);
    v.anim[i] = ANIMS.indexOf(wait ? 'brace' : 'flee');
    if (wait) continue;
    v.x[i] = to[0]; v.z[i] = to[2];
    const floor = g.world.groundHeight(to[0], to[2], v.y[i] + 0.4);
    // Off the edge he drops, he does not glide.
    v.y[i] = floor < v.y[i] - 0.35 ? Math.max(floor, v.y[i] - 5.5 * dt) : floor;
  }
}

export function evening(c: C) {
  disguise(c);
  if (!stopped(c)) {
    perform(c);
    // Only what happens in the hall can end the play. The first shot there gets applause: they think it is part of it.
    if (c.noise > 30 && c.players.some(inHall)) {
      if (mark(c, 'house/first')) { c.act({ signal: 'house/applause' }); c.act(lines.thunder); }
      else if (since(c, 'house/first') > 2.2) stop(c);
    }
    const seen = c.players.some(onBoards) && !disguised(c);
    c.counters['boards'] = seen ? (c.counters['boards'] ?? 0) + 1 : 0;
    if (c.counters['boards'] > 24) stop(c);
    if (c.used('board')) { host(c).s.lightsOut = 900; stop(c, true); }
    // A later act means that the evening has moved on without this.
    if (c.id === 'herald' || c.id === 'bridge' || c.id === 'page') stop(c, true);
  }
  machines(c);
  trapdoors(c);
  herald(c);
  witnesses(c);
  audience(c);
}
