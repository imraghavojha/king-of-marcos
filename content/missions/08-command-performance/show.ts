import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { ANIMS, GRAVITY, TICK_DT } from '../../../src/shared/constants.ts';
import { hidden } from '../../../src/sim/director.ts';
import { turnTo } from '../../../src/sim/lure.ts';
import { poses } from '../../../src/sim/roles.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, call, land, onIt, spin, SPIN, stagePoint, STAGE, swing, SWING, X, Z } from './machines.ts';
import { above, bolts, caught, fight, fighting, leaves, PAUSE, rigs } from './fight.ts';
import { dying, falling } from './big.ts';
import { firstRows } from './house.ts';
import { life } from './life.ts';
import { call as lineUp } from './call.ts';
import { drawn, lamp, real, reads, sceneOf, scenes } from './scenes.ts';
import { restless, turns } from './turns.ts';
import { dresses, gone, hands, loud, manners, off as goOff, part, played, shown } from './wardrobe.ts';
import { approachBus, areas, BOARD_RUN, boardingCue, building, DRIVER_SEAT, rooms, SEATS, traps } from './places.ts';
import { corner } from './walk.ts';
import { lines } from './lines.ts';
import { overTrap } from './sets.ts';

// The whole evening runs from here, every tick, in every act. Nothing in it asks what the party did before, only what is
// true now. All of it lives in counters, so a checkpoint or a late joiner finds the same evening.

type C = MissionContext;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const between = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// At curtain-up the first crossing is already over. Give each actor a separate place in the left wing.
export const marks = (middle: Vec3, i: number): Vec3 => [middle[0] + (i % 2 ? 0.62 : -0.62), STAGE, middle[2] + (i < 2 ? -0.55 : 0.55)];
export const cast = ['cast0', 'cast1', 'cast2', 'cast3'] as const;

/** The play. The four run, beg and fall, lie there for the applause, get up and do it again. */
export const PLAY = 60;
const scene: { from: number; to: number; at: keyof typeof areas; line?: Action }[] = [
  { from: 2, to: 7, at: 'wingL', line: lines.one }, { from: 18, to: 22, at: 'apron', line: lines.two }, { from: 34, to: 37, at: 'trapEast', line: lines.three }, { from: 54, to: 59, at: 'wingR' },
];
/** Seconds into the play, or -1 once it has stopped. */
export const minute = (c: C) => (c.counters['play/stopped'] === undefined ? ((c.tick - (c.counters['play/began'] ?? c.tick)) / 30) % PLAY : -1);
export const stopped = loud;
const off = (c: C, i: number) => c.counters['off/' + i] !== undefined;
export const freed = (c: C) => cast.every((_, i) => off(c, i));
/** Whoever is still up there and has to be. */
export const onstage = (c: C) => c.person(cast.find((_, i) => !off(c, i)) ?? '')?.position ?? null;
/** On the stage, in the seats or on the galleries above them. The drum and the laughter cover everything else. */
export const inHall = (p: { health: number; position: Vec3 }) => {
  const [u, v] = across(p.position[0], p.position[2]);
  return p.health > 0 && Math.abs(u) < 10 && v > -6 && v < 13 && p.position[1] > STAGE - 0.9;
};
export const onBoards = (p: { health: number; position: Vec3 }) => {
  const [u, v] = across(p.position[0], p.position[2]);
  return p.health > 0 && Math.abs(u) < 5.4 && v > -4 && v < 5.5 && Math.abs(p.position[1] - STAGE) < 0.9;
};
/** In the actors' coats with empty hands. Nobody in the house looks twice. */
export const disguised = (c: C) => played(c) && host(c).s.weaponsLowered;

function leave(c: C, i: number) {
  if (off(c, i)) return;
  c.counters['off/' + i] = c.tick;
  c.act({ person: cast[i], mode: 'hide' });
  c.act({ signal: 'cast/leaves' });
}
/** Whatever ends the play: a shot, the dark, the trap, or nobody left to act in it. `unsaid`: somebody else has the word already. */
export function stop(c: C, quietly = false, unsaid = false) {
  // From the first scene on whatever goes wrong is part of it. See scenes.ts.
  if (sceneOf(c) || !mark(c, 'play/stopped')) return;
  cast.forEach((_, i) => leave(c, i));
  c.act({ signal: 'play/stops' });
  c.act({ director: true });
  if (quietly) return;
  c.act({ signal: 'moment/spotted' });
  if (!unsaid) c.act(lines.begin);
}

/** Something falls, turns or opens under the four. In front of actors that is an accident, and accidents get the biggest laugh. */
function mishap(c: C) {
  if (!['queue', 'wardrobe', 'call', 'play'].includes(c.id)) return;
  if (!disguised(c)) return stop(c);
  if (freed(c)) return;
  cast.forEach((_, i) => leave(c, i));
  c.counters['house'] = (c.counters['house'] ?? 0) + 1;
  c.act({ signal: 'house/roars' });
  mark(c, 'said/accident');
  c.act(lines.accident);
  if (mark(c, 'said/why')) c.act(lines.why);
}
/** Where the four of them go to. In the left wing the ramp begins behind them, and two stood on nothing. */
const stands = (at: keyof typeof areas) => (at === 'wingL' ? [141.6, STAGE, 254.35] : areas[at].center) as Vec3;
function perform(c: C) {
  // It has been going for a while when the party arrives. The opening scene looks in as the four run down to the footlights.
  if (c.counters['play/began'] === undefined) { c.counters['play/began'] = c.tick - 15 * 30; c.counters['play/line'] = 0; }
  const g = host(c), t = minute(c);
  let at = areas.wingR.center as Vec3, last = at, k = 0, beat = 0;
  scene.forEach((s, n) => { if (t >= s.from) { last = n ? stands(scene[n - 1].at) : (areas.wingR.center as Vec3); at = stands(s.at); k = clamp((t - s.from) / (s.to - s.from)); beat = n; } });
  if (scene[beat].line && t >= scene[beat].to && c.counters['play/line'] !== beat) { c.counters['play/line'] = beat; c.act(scene[beat].line!); c.act({ signal: 'play/beat' + beat }); }
  if (t < 1) c.counters['play/line'] = -1;
  // Split into two files on either side of the prompter. Keep the
  // downstage pair behind the lip until they have passed the box.
  const place = (p: Vec3, i: number) => p === areas.apron.center
    ? stagePoint(i % 2 ? 1.45 : -1.45, i < 2 ? 2.65 : 3.72)
    : marks(p, i);
  g.s.people.forEach((h) => {
    const i = cast.indexOf(h.id as (typeof cast)[number]);
    if (i < 0 || off(c, i)) return;
    const target = between(place(last, i), place(at, i), k);
    const delta = Math.hypot(target[0] - h.position[0], target[2] - h.position[2]);
    h.position = between(h.position, target, Math.min(1, 4.4 / (30 * Math.max(0.001, delta))));
  });
  // Relief. Whoever comes and stands among them takes a place, and somebody walks off. How fast depends on the coat.
  if (disguised(c)) {
    const middle = between(last, at, k);
    const who = c.players.find((p) => p.health > 0 && Math.abs(p.position[1] - STAGE) < 0.6 && Math.hypot(p.position[0] - middle[0], p.position[2] - middle[2]) < 3.2), as = who && part(c, who.id);
    if (who) c.counters['relief'] = (c.counters['relief'] ?? 0) + 1 / 30;
    const next = cast.findIndex((_, i) => !off(c, i));
    // An actor relieves an actor. A sergeant sends them off with his thumb. For a king all of them back away, bowing. A tree stands in front of them until they are gone.
    if (next >= 0 && c.counters['relief'] > (as === 'sergeant' ? 0.55 : as === 'king' ? 1.2 : as === 'tree' ? 1.3 : 1)) {
      c.counters['relief'] = 0;
      // A crown and a sash get an answer of their own first. The next of them says what it is all for.
      const to = mark(c, 'said/relief') && (as === 'king' ? lines.reliefKing : as === 'sergeant' ? lines.reliefSergeant : undefined);
      if (to) c.act(to); else if (mark(c, 'said/why')) c.act(lines.why);
      leave(c, next);
      if (as === 'king') { const more = cast.findIndex((_, i) => !off(c, i)); if (more >= 0) leave(c, more); }
    }
  }
}

/** Doors that open under people. Anyone of the four who is over one is gone. */
function trapdoors(c: C) {
  const w = host(c).world, base = w.panelBase(building);
  if (base === undefined) return;
  for (const [n, area] of [[1, 'trapEast'], [0, 'trapWest']] as const) if (w.hp[base + traps[n]] <= 0 && mark(c, 'trap/' + n)) {
    c.counters['trap/open' + n] = c.tick;
    if (n === 1) c.act({ signal: 'trap/open' });
    const [x, , z] = areas[area].center;
    if (!stopped(c) && host(c).s.people.some((h) => (cast as readonly string[]).includes(h.id) && Math.hypot(h.position[0] - x, h.position[2] - z) < 2)) mishap(c);
    caught(c, 'trap', x, z, 1.9);
  }
  // A fleeing actor will not walk down a step deeper than 60 cm. If the floor
  // itself opens, let gravity carry him to the pit before he resumes his route.
  if (c.counters['trap/open0'] === undefined && c.counters['trap/open1'] === undefined) return;
  for (const id of cast) {
    const h = c.person(id), key = 'trap/drop/' + id, began = c.counters[key];
    if (!h) continue;
    const [x, y, z] = h.position;
    if (began === undefined && (host(c).s.climbs.has(id) || (h.mode !== 'hide' && h.mode !== 'follow') || Math.abs(y - STAGE) > 0.3 || !overTrap(x, z))) continue;
    const floor = w.groundHeight(x, z, y + 0.4);
    if (began === undefined) {
      if (floor >= y - 0.6) continue;
      c.counters[key] = c.tick;
      if (h.mode === 'follow') c.counters[key + '/follow'] = 1;
      h.mode = 'wait';
    }
    const ticks = c.tick - c.counters[key] + 1;
    h.position[1] = Math.max(floor, y + GRAVITY * TICK_DT * TICK_DT * ticks);
    if (h.position[1] > floor) continue;
    h.mode = c.counters[key + '/follow'] ? 'follow' : 'hide';
    delete c.counters[key];
    delete c.counters[key + '/follow'];
  }
}

/**
 * As long as he has actors he reads. Steel and lead stop at his staff, and he does not even look up from the page.
 * What happens once he has none is in fight.ts.
 */
const FULL = 5000;
const PATROL = poses.indexOf('patrol');
function guarded(c: C) {
  const boss = c.boss('herald'), a = host(c).s.army, i = boss ? a.view.id.indexOf(boss.id) : -1;
  if (i < 0) return;
  if (a.hp[i] < FULL && c.tick > 5 && (since(c, 'parry') < 0 || since(c, 'parry') > 0.6)) { c.counters.parry = c.tick; c.act({ signal: 'herald/parry' }); }
  a.hp[i] = FULL;
  // He does not hit anybody while he reads. That comes later, and is announced.
  a.passive[i] = 1; a.wind[i] = a.special[i] = 0;
  // A shot in the scene before has woken him. An enemy awake beside them is what everybody looks at, and nobody at how they die. As in his own
  // fight he is posed, but not held: whoever is held runs away once they have got up again (wardrobe.ts, haunted).
  if (c.id === 'death') { if (!a.view.pose[i]) a.view.pose[i] = PATROL; a.stun[i] = 0; }
}
function herald(c: C) {
  if (fighting(c) || c.id === 'herald') return fight(c);
  if (sceneOf(c) || c.id === 'death') { guarded(c); return reads(c); }
  const g = host(c), boss = c.boss('herald');
  if (!boss?.health) return;
  const v = g.s.army.view, i = v.id.indexOf(boss.id);
  guarded(c);

  turnTo(g, i, Math.atan2(X - areas.house.center[0], Z - areas.house.center[2]), 0.14);
  v.anim[i] = ANIMS.indexOf('idle');
}

/** Ropes, crank and lever. They work from the first minute to the last, on whoever is standing in the way. */
export const ties = ['tie/0', 'tie/1', 'tie/2'] as const;
/** True on the tick after somebody has pulled it. */
function pulled(c: C, id: string) {
  // Either the handle or a knife starts the bridge. Use the same clock as the stage.
  const signal = id === 'rig/swing' ? 'rig/swung' : id;
  const at = host(c).s.told.find((t) => t.id === signal)?.at, m = c.counters;
  if (at === undefined || at <= (m['told/' + id] ?? -1)) return false;
  m['told/' + id] = at;
  m[id] = id === 'rig/swing' ? at : c.tick;
  return true;
}
const rested = (c: C, id: string) => (c.counters[id] === undefined ? 99 : since(c, id));
function machines(c: C) {
  const m = c.counters, w = host(c).world, base = w.panelBase(building);
  for (const { by, prop } of rigs) {
    const now = pulled(c, prop);
    if (now && by === 'weight') call(c, fighting(c) ? rigs[3].at : undefined);
    // The floor is held shut by a counterweight. It opens under somebody, and under nobody it only knocks.
    if (now && by === 'trap') {
      const [x, , z] = areas.trapEast.center, four = !stopped(c) && host(c).s.people.some((h) => (cast as readonly string[]).includes(h.id) && Math.hypot(h.position[0] - x, h.position[2] - z) < 2);
      if (four || onIt(c, [x, STAGE, z], 1.7)) c.act({ collapse: building, panels: [traps[1]] }); else c.act({ signal: 'trap/knocks' });
    }
    // In a scene there is only one rope that spoils it, and it has the lamp.
    if (by === 'trap' && base !== undefined && w.hp[base + traps[1]] <= 0) {
      if (c.prop(prop)?.active) c.act({ setProp: prop, active: false });
    } else if (sceneOf(c) || c.id === 'death' || c.id === 'fall') {
      const on = (lamp(c) === by || real(c)) && rested(c, prop) > PAUSE[by];
      if (!!c.prop(prop)?.active !== on) c.act({ setProp: prop, active: on });
    } else if (!fighting(c) && !c.prop(prop)?.active && since(c, prop) > PAUSE[by]) c.act({ setProp: prop, active: true });
  }
  const boss = c.boss('herald'), army = host(c).s.army.view, i = boss?.health ? army.id.indexOf(boss.id) : -1;
  const here = i >= 0 ? across(army.x[i], army.z[i]) : null;
  if (swing(c, here && Math.abs(here[1] - SWING.lane) < 1.5 ? here[0] : undefined)) caught(c, 'swing', army.x[i], army.z[i], 1);
  // The four are quicker off a moving stage than anybody.
  if (!stopped(c) && (since(c, 'rig/swing') >= 0 && since(c, 'rig/swing') < SWING.seconds || since(c, 'rig/deck') >= 0 && since(c, 'rig/deck') < 1)) mishap(c);
  spin(c);
  if (since(c, 'rig/deck') > 0.6 && since(c, 'rig/deck') < SPIN.seconds) caught(c, 'deck', X, Z, 2.3);
  for (const n of [0, 1, 2]) if (c.used('fly/' + n) && mark(c, 'fell/' + n)) { m['fell/at' + n] = c.tick; mishap(c); }
  for (const [n, area] of [[0, 'fly0'], [1, 'fly1'], [2, 'fly2']] as const) if (since(c, 'fell/at' + n) > 0.4 && since(c, 'fell/at' + n) < 0.9) caught(c, 'flats', areas[area].center[0], areas[area].center[2], 3.1);
  if (ties.every((id) => c.used(id)) && mark(c, 'curtain')) { c.act({ signal: 'curtain/fall' }); mishap(c); if (here && here[1] > 0.8) caught(c, 'curtain', army.x[i], army.z[i], 1); }
  const down = land(c, 0.8, 1.7, 165, 30);
  if (down) caught(c, 'weight', down[0], down[1], 1.9);
  // Until he writes with it, the follow spot belongs to the play.
  if (!fighting(c) && c.prop('spot')?.active) c.act({ setProp: 'spot', active: false });
}

/** With somebody else's coat on, and hands down, the whole house takes the party for its actors. */
function disguise(c: C) {
  dresses(c);
  // On the stage a gun is a prop, and gets a hand. Anywhere else it is a gun.
  hands(c, () => (sceneOf(c) ? drawn(c) : stop(c)));
  manners(c);
  goOff(c);
  const { squads } = host(c).s.acts, on = disguised(c);
  if (on !== !!c.counters['calm/on']) c.counters['calm/on'] = on ? 1 : 0;
  // Asked again and again: men may have come since.
  if (c.tick % 15 === 0 || on) for (const q of squads) if (!q.awake && q.calm !== on) q.calm = on;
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
  }
}
export const along = (c: C) => cast.map((id) => c.person(id)!).filter(Boolean);
export const aboard = (c: C, i: number) => c.counters['aboard/' + i] !== undefined;
export const everybody = (c: C) => cast.every((_, i) => aboard(c, i));
/** Long enough for the last of them to get round the bus, in and down the aisle. */
export const BOARDING = 7.5;
export const seated = (c: C) => cast.every((_, i) => aboard(c, i) && since(c, 'aboard/' + i) > BOARDING);
export const bus = (c: C) => [c.vehicle('second'), c.vehicle('bus')].find((v) => v && v.health > 0);
const door = (c: C): Vec3 => { const b = bus(c); return b ? [b.position[0], b.position[1], b.position[2]] : (areas.busStop.center as Vec3); };
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** The horn calls the cast. Lead the party out with them, never back to a dressing room. */
export const next = (c: C): Vec3 => {
  const p = c.players.find((q) => q.health > 0), to = door(c);
  if (!p || flat(p.position, to) < 14 || p.position[2] > 317) return to;
  if (p.position[2] < 288) return corner(c, areas.southDoor.center);
  return corner(c, [156, -35.8, 320]);
};

/** The driver waits for stragglers, but a broken route cannot hold a player at the bus indefinitely. */
export function readyToLeave(c: C) {
  const b = bus(c);
  if (c.id !== 'bridge' || !b || !c.near(b.position, 14)) return false;
  // The last two can still be on the narrow bridge when the first reach the bus.
  const waiting = since(c, 'bus/wait'), progress = since(c, 'bus/nearer');
  const moving = progress >= 0 && progress < 15 && waiting < 95;
  return seated(c) || (!moving && waiting >= 35 && cast.every((_, i) => !aboard(c, i) || since(c, 'aboard/' + i) > BOARDING));
}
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
  // The driver only has one spare. Never save the bridge with both buses wrecked.
  if (!bus(c) && c.vehicle('second')) {
    g.s.checkpoint = false;
    g.s.retry = true;
    return;
  }
  const coach = bus(c);
  if (!coach) {
    // The cast is still on the bank. The spare has its own door, queue and count.
    for (const key of ['bus/wait', 'bus/nearer', 'bus/nextStep', 'counted', 'counted/at']) delete m[key];
    for (const i of cast.keys()) {
      delete m['aboard/' + i];
      delete m['bus/left/' + i];
      delete m['way/' + i];
    }
    return;
  }
  const atBus = !!c.near(to, 14);
  if (atBus) mark(c, 'bus/wait');
  else delete m['bus/wait'];
  const o = g.s.objective;
  if (o?.id === 'bridge') o.goal = atBus ? 'Cover the bus' : 'Reach the bus';
  const called = atBus || m['called'] !== undefined || cast.some((_, i) => aboard(c, i)) || along(c).some((h) => h.mode === 'follow' || !!c.near(h.position, 7)) || c.elapsed > (m['shoes'] === undefined ? 5 : 2);
  if (called && mark(c, 'called')) c.act(along(c).some((h) => c.near(h.position, 9)) ? lines.met : lines.alone);
  let first = -1, shortest = Infinity;
  for (const [i, id] of cast.entries()) {
    const h = c.person(id);
    if (!h || !called || aboard(c, i)) continue;
    // Let one clear the crossing before the next turns into it. Two abreast jam against the posts.
    if (since(c, 'called') < i * (m['shoes'] === undefined ? 3.2 : 2)) continue;
    const distance = flat(h.position, to);
    // Wait for actual progress along the bridge. A stranded actor cannot keep resetting the horn.
    if (h.position[2] > 291 && distance < (m['bus/left/' + i] ?? Infinity) - 1) {
      m['bus/nearer'] = c.tick;
      m['bus/left/' + i] = distance;
    }
    // A queue, one behind the other, in the order of the way: all of them used to stop on the same spot, in each other. On the bridge whoever
    // is further along it is in front, however near the bus looks from there.
    const left = (at: Vec3) => (at[2] < 287 || (at[2] < 324 && Math.abs(at[0] - 154) < 3.5) ? 1000 - at[2] : flat(at, to)), mine = left(h.position);
    const before = cast.filter((other, k) => { const o = c.person(other); return o && k !== i && !aboard(c, k) && (left(o.position) < mine || (left(o.position) === mine && k < i)); });
    if (distance < 8.5 + 0.8 * before.length) {
      c.act({ person: id, mode: 'wait' });
      // Admit the nearest first. Starting a longer run early sends
      // that actor through the people waiting ahead of them.
      const way = approachBus(coach, h.position);
      const run = way.slice(1).reduce((d, p, k) => d + flat(way[k], p), 0) / BOARD_RUN;
      if (run < shortest) { first = i; shortest = run; }
      continue;
    }
    // Nobody treads on the heels of whoever runs in front.
    const heels = before.some((other) => flat(c.person(other)!.position, h.position) < 1);
    if (g.s.errands[id]) { if (heels) { g.s.errands[id].pace = 0; continue; } delete g.s.errands[id].pace; }
    // The bridge is a single file between two rails. Use its surveyed centre
    // from the doorway to the bank. Let the normal errand handle every stride.
    if (h.position[2] >= 287 && h.position[2] < 322.4 && Math.abs(h.position[0] - 154) < 5) {
      if (mark(c, 'way/bridge/' + i)) {
        c.act({ person: id, mode: 'wait' });
        const entry = h.position[2] < 289 ? areas.southDoor.center : [];
        g.s.errands[id] = { way: [...h.position, ...entry, 156.25, -35.785, 322.42, 156.5, -35.85, 324.5], done: 0, run: true };
      }
      if (g.s.errands[id]) continue;
    }
    // A new way when there is none, or when somebody has moved the bus.
    const moved = Math.hypot(to[0] - (m['way/x' + i] ?? 1e9), to[2] - (m['way/z' + i] ?? 1e9)) > 6;
    if ((!g.s.errands[id] || moved) && since(c, 'way/' + i) !== 0 && (since(c, 'way/' + i) < 0 || since(c, 'way/' + i) > 1)) {
      m['way/' + i] = c.tick; m['way/x' + i] = to[0]; m['way/z' + i] = to[2];
      mark(c, 'out/' + i);
      c.act({ person: id, to, pace: 'run' });
    }
    // Ask for a path from his actual feet if the scenery has changed.
    const key = 'route/retry/' + i;
    if (g.s.errands[id] && (m[key] === undefined || c.tick - m[key] > 150)) {
      m[key] = c.tick;
      c.act({ person: id, to, pace: 'run' });
    }
    const friend = !!c.near(h.position, 9), fear = 'fear/' + i;
    const e = g.s.errands[id];
    if (e) delete e.pace;
    if (e && (m[fear] ?? 0) < (friend ? 60 : 240) && threatened(c, h.position)) { m[fear] = (m[fear] ?? 0) + 1; e.pace = 0; }
  }
  // Leave a second between arrivals at the single front step, where
  // they slow from a run to a walk and turn into the aisle.
  const arrival = c.tick + Math.ceil(shortest * 30);
  if (first >= 0 && arrival >= (m['bus/nextStep'] ?? 0)) {
    m['bus/nextStep'] = arrival + 30;
    mark(c, 'aboard/' + first);
    mark(c, 'out/' + first);
    c.act({ signal: 'bus/aboard' + cast.filter((_, k) => aboard(c, k)).length });
    c.act({ signal: boardingCue(first, coach.tag === 'second') });
  }
  // The driver counts one after the other. Two got in within half a second, and he said "Four. Get in!" and after it "Three. Who's missing?".
  const n = cast.filter((_, k) => aboard(c, k)).length;
  if (n > (m.counted ?? 0) && (m.counted === undefined || since(c, 'counted/at') >= 1.9)) {
    m.counted = n; m['counted/at'] = c.tick;
    c.act([lines.count1, lines.count2, lines.count3, lines.count4][n - 1]);
  }
}

/** The last minute. Whoever is close is in the bus, behind its driver, and it goes. Nobody is hurt from here on. */
// South of two trees: the young one at (123.7, 325.4), which stops a bus, and the big one at (124.4, 321.8). That one belongs to the model of the theatre and has no
// body, so the bus drove through it, and its trunk filled the closing shot, which is taken inside (`PLANKS` in tests/stage/film/bus-08.test.ts).
const HOME: Vec3[] = [[136, -36, 325.6], [130, -36, 328], [122, -35.9, 328.6], [108, -35.8, 325], [94, -35.5, 317.5], [70, -35, 300], [40, -34, 280]];
export function depart(c: C) {
  const g = host(c), b = bus(c), a = g.s.army, v = a.view;
  // For the whole ride: a last press of the key that got somebody in does not put them back out on the bank.
  if (b) for (const p of g.s.players) if (p.health > 0 && p.vehicle !== b.id) {
    p.vehicle = b.id; p.stance = 'driving'; delete p.carrying;
    if (!b.occupants.includes(p.id)) b.occupants.push(p.id);
  }
  // The cut is already inside the bus. Carry only those who boarded, in their own seats.
  if (b) {
    const [x, y, z, w] = b.rotation, yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
    const seat = (id: string, [u, h, v]: Vec3) => {
      const actor = c.person(id);
      if (actor) actor.position = [b.position[0] + u * Math.cos(yaw) + v * Math.sin(yaw), b.position[1] + h,
        b.position[2] + v * Math.cos(yaw) - u * Math.sin(yaw)];
    };
    cast.forEach((id, i) => { if (aboard(c, i)) seat(id, SEATS[i]); });
    seat('driver', DRIVER_SEAT);
  }
  if (!mark(c, 'departed')) return;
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
 * Sixty in the seats, and the best evening of the war. They stay for all of it, whatever happens on the stage: it is a play.
 * Only when it burns do they go along their row, off the end of the seating and out by the side doors, one behind the other.
 */
const WALKING_OUT = 8, OUT_V = 11.05;
function audience(c: C) {
  if (c.counters['house/out'] === undefined) return;
  const t = since(c, 'house/out'), g = host(c), a = g.s.army, v = a.view, dt = 1 / 30;
  if (t > 95) return;
  const rows = [0, 1, 2, 3].map((n) => a.groups.indexOf('seats' + n)), out: [i: number, u: number, w: number, left: number][] = [];
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || !v.pose[i]) continue;
    const row = rows.indexOf(a.group[i]);
    if (row < 0) continue;
    if (v.pose[i] === 7 || v.pose[i] === 3 || (v.pose[i] !== WALKING_OUT && t * 30 > (v.id[i] % 9) * 9 + row * 45 + 30)) { v.pose[i] = WALKING_OUT; a.passive[i] = 1; a.calm[i] = 1; a.startle[i] = 0; }
    if (v.pose[i] !== WALKING_OUT) continue;
    const [u, w] = across(v.x[i], v.z[i]), side = u < 0 ? -1 : 1, off = Math.abs(u);
    out.push([i, u, w, off < 8 && Math.abs(w - OUT_V) > 0.3 ? 8 - off + Math.abs(w - OUT_V) + 4.6 : Math.max(0, 12.6 - side * u)]);
  }
  // Whoever is nearest the door goes first, and nobody walks into the back of the man in front.
  out.sort((p, q) => p[3] - q[3]);
  for (const [i, u, w, left] of out) {
    const side = u < 0 ? -1 : 1, off = Math.abs(u);
    // The side door opens onto a corridor. If anyone can see him there,
    // hand him to the retreating crowd to run on under his own identity.
    if (left < 0.3) { c.retire(v.id[i], hidden(g, v.x[i], v.y[i], v.z[i])); continue; }
    const down = off < 7.9 && !(Math.abs(w - OUT_V) < 0.3 && v.y[i] < STAGE - 1), across_ = !down && Math.abs(w - OUT_V) > 0.15;
    const du = down ? side : across_ ? 0 : side, dw = across_ ? Math.sign(OUT_V - w) : 0, step = 3.1 * dt, to = stagePoint(u + du * step, w + dw * step);
    turnTo(g, i, Math.atan2(v.x[i] - to[0], v.z[i] - to[2]), 0.16);
    v.anim[i] = ANIMS.indexOf('flee');
    v.x[i] = to[0]; v.z[i] = to[2];
    // The queue can stop his next stride, but once he leaves the riser he must still land.
    const y = v.y[i], floor = g.world.groundHeight(v.x[i], v.z[i], y + 0.4);
    if (floor < y - 0.35 || a.vy[i] < 0) {
      a.vy[i] += GRAVITY * dt;
      const nextY = y + a.vy[i] * dt;
      v.y[i] = Math.max(floor, nextY);
      v.anim[i] = ANIMS.indexOf('brace');
      if (nextY <= floor) a.vy[i] = 0;
    } else v.y[i] = floor;
  }
}

export function evening(c: C) {
  // Half a minute without light, whoever is on the stage by then. Before, this was heard only as long as they played.
  if (c.used('board') && mark(c, 'board/out')) host(c).s.lightsOut = 900;
  // A later act means that the evening has moved on: the four are off, whoever saw to it.
  if (!['queue', 'wardrobe', 'call', 'play'].includes(c.id)) cast.forEach((_, i) => leave(c, i));
  // He knows them now. So does everybody else.
  if (c.id === 'herald' && !stopped(c)) stop(c);
  disguise(c);
  life(c);
  gone(c);
  shown(c);
  lineUp(c);
  bolts(c);
  above(c);
  scenes(c);
  dying(c);
  falling(c);
  leaves(c);
  // Alone nobody takes the second one off him. With friends these two acts are as they were.
  const alone = c.players.length < 2 && ((c.id === 'swords' && real(c)) || c.id === 'bridge');
  if (alone) turns(c);
  if (alone || (c.id === 'herald' && fighting(c))) restless(c);
  if (!stopped(c) && ['queue', 'wardrobe', 'call', 'play'].includes(c.id)) {
    perform(c);
    // Only what happens in the hall can end the play. The first shot there gets applause: they think it is part of it.
    if (c.noise > 30 && c.players.some(inHall)) {
      if (mark(c, 'house/first')) { c.act({ signal: 'house/applause' }); c.act(lines.thunder); }
      else if (since(c, 'house/first') > 2.2) stop(c);
    }
    const seen = c.players.some(onBoards) && !disguised(c);
    c.counters['boards'] = seen ? (c.counters['boards'] ?? 0) + 1 : 0;
    if (c.counters['boards'] > 24) stop(c);
    if (c.used('board')) stop(c, true);

  }
  machines(c);
  trapdoors(c);
  herald(c);
  witnesses(c);
  audience(c);
  firstRows(c);
}
