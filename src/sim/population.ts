import type { Game } from './index.ts';
import type { Area, Contingent, Group, TrucePose } from './mission.ts';
import type { UnitId, Vec3 } from '../shared/types.ts';
import { armed } from './second.ts';
import { spawn } from './army.ts';
import { groupOf, watched } from './entrance.ts';
import { inHand } from './hand.ts';
import { formBand, type Mission as Task } from './bands.ts';
import { distant } from './choice.ts';
import { approachFrom, enters, outside } from './continuity.ts';
import { hidden, hunters, inTurns, limitOf, residentsOf } from './director.ts';
import { close, open } from './slots.ts';
import { appoint } from './officers.ts';
import { inside } from './region.ts';
import { pose, poses } from './roles.ts';
import { anim, type State } from './state.ts';
import type { Ground } from './land.ts';
import { newMotion } from '../shared/movement.ts';
import { handling } from './vehicles.ts';
import { carries } from '../shared/supplies.ts';
import { fit } from '../shared/stride.ts';

/** Men who belong together, until the first of them notices something. */
export interface Squad {
  act: number;
  /** Their slots in the army are first to first + count - 1. */
  first: number;
  count: number;
  awake: boolean;
  calm: boolean;
  /** They were calm at first, and are again after a restart. */
  wary: boolean;
  /** Looks in a row at a player in the open. */
  notice: number;
  /** walk: a round with stops. march: straight to the players. Omitted: they stay where they are. */
  going?: 'walk' | 'march';
  /** Corners x, y, z of the way they are on, and how many metres of it the first man has done. */
  way: number[];
  done: number;
  /** Not before this tick do they move again. */
  pause: number;
  /** Squares an author wants them to pass, in turn. */
  stops: number[];
  stop: number;
  /** Since this tick no player has been near men who are awake. */
  lost: number;
  /** Metres to the nearest player when that was last said. */
  near?: number;
  /** What life they have between them. Less than this means that somebody has hurt them since. */
  life: number;
  /** Where each man stood at first: x, y, z. */
  posts: number[];
  /** The pose of each man before anything happened, for { group, pose: 'resume' }. */
  usual: number[];
  /** Until this tick they know that there is a fight and wait for their turn to join it. */
  alert: number;
  /** Sent by the director. They leave the game when nobody needs them any more. */
  hired: boolean;
}
export interface Waiting {
  act: number;
  name: string;
  group: Group;
  count: number;
  /** Fills a gap. Unlike an author's exact place it is never allowed in view. */
  filler?: boolean;
}

const habits: Record<Group['kind'], { units: UnitId[]; count: number; poses: TrucePose[] }> = {
  patrol: { units: ['sergeant', 'spearman', 'levy', 'levy'], count: 4, poses: ['patrol'] },
  camp: { units: ['levy', 'spearman', 'levy', 'manAtArms', 'priest'], count: 6, poses: ['sit', 'eat', 'talk', 'work'] },
  guard: { units: ['manAtArms', 'spearman'], count: 2, poses: ['guard'] },
  looters: { units: ['looter', 'looter', 'porter'], count: 3, poses: ['work'] },
  stragglers: { units: ['levy'], count: 2, poses: ['sit', 'talk'] },
  prisoners: { units: [], count: 4, poses: [] },
  horses: { units: ['cavalry'], count: 3, poses: ['guard'] },
};
// Who fills a stretch where the author put nobody.
const fillers: Record<Ground, Group[]> = {
  street: [{ kind: 'patrol', count: 3 }, { kind: 'guard' }, { kind: 'patrol' }, { kind: 'stragglers' }],
  yard: [{ kind: 'patrol', count: 3 }, { kind: 'camp', count: 4 }, { kind: 'stragglers' }, { kind: 'guard' }],
  room: [{ kind: 'looters', count: 2 }, { kind: 'stragglers', count: 1 }],
  roof: [{ kind: 'guard', units: ['crossbowman', 'levy'] }],
};
const AIR = 26,
  WALKING = poses.indexOf('patrol');

export const chance = (g: Game) => g.random() / 4294967296;
const pick = <T>(g: Game, list: ArrayLike<T>) => list[Math.floor(chance(g) * list.length)];
export const regionOf = (g: Game, act: number) => g.mission.acts![act].region.map((name) => g.mission.areas[name]);
export const within = (areas: readonly Area[], p: Vec3) => areas.some((a) => inside(a, ...p));
const members = (count: Group['count'], usual: number, crew: number) =>
  typeof count === 'object'
    ? count[Math.min(crew, count.length) - 1]
    : Math.round((count ?? usual) * (1 + 0.55 * Math.max(0, crew - 1)));

/** Distance on the ground to the nearest living player. */
export function away(g: Game, x: number, z: number) {
  let best = Infinity;
  for (const p of g.s.players)
    if (p.health > 0) best = Math.min(best, (p.position[0] - x) ** 2 + (p.position[2] - z) ** 2);
  return Math.sqrt(best);
}

/** Between two men, and between two horses: one is two metres and a half from nose to tail. */
const APART = Math.sqrt(0.9), HORSES = 2.6;
/** Room for up to n men around a square. Everybody can walk to everybody. */
function ranks(g: Game, square: number, n: number, ring: boolean, secret: boolean, open = false, apart = APART) {
  const { land, world: w } = g,
    out: Vec3[] = [],
    [x, , z] = land.point(square);
  const free = (at: Vec3) => {
    if (open) return g.s.players.every(p => distant(p, at[0], at[2]));
    // The trail checks eye height. The lens behind a player can still see
    // over a low wall, including the last man at the edge of a rank.
    return g.s.time ? enters(g, ...at) && !watched(g, ...at) : hidden(g, ...at);
  };
  if (land.gone(square) || (secret && !free(land.point(square)))) return out;
  const found = land.spread(square, 7);
  for (let k = ring ? 1 : 0; k < found && out.length < n; k++) {
    const i = land.reached[k],
      d = Math.hypot(land.x[i] - x, land.z[i] - z);
    if (ring && (d < 1.1 || d > 3.7)) continue;
    // Nobody lines up on a grid by himself.
    let X = land.x[i] + (chance(g) - 0.5) * 0.44,
      Z = land.z[i] + (chance(g) - 0.5) * 0.44,
      Y = w.groundHeight(X, Z, land.y[i] + 0.41);
    if (Math.abs(Y - land.y[i]) > 0.35 || w.blocked(X, Y, Z, 0.32, 1.8)) [X, Y, Z] = land.point(i);
    // No corner between them, so that they can fall in behind each other.
    if (k && w.covered(x, land.y[square] + 0.6, z, X, Y + 0.6, Z)) continue;
    if (out.some((p) => (p[0] - X) ** 2 + (p[2] - Z) ** 2 < apart * apart)) continue;
    if (secret && !free([X, Y, Z])) continue;
    out.push([X, Y, Z]);
  }
  return out;
}
const life = (s: State, q: Squad) => {
  let sum = 0;
  for (let i = q.first; i < q.first + q.count; i++) sum += Math.max(0, s.army.hp[i]);
  return sum;
};
export function enlist(g: Game, first: number, act: number, more: Partial<Squad> = {}) {
  const q: Squad = {
    // What the mission sets up before its first act belongs to that act.
    act: Math.max(0, act),
    first,
    count: g.s.army.view.count - first,
    awake: false,
    calm: false,
    wary: !!more.calm,
    notice: 0,
    way: [],
    done: 0,
    pause: 0,
    stops: [],
    stop: 0,
    lost: g.s.time,
    alert: 0,
    usual: [],
    posts: [],
    life: 0,
    hired: false,
    ...more,
  };
  q.usual = [...g.s.army.view.pose.subarray(first, first + q.count)];
  q.life = life(g.s, q);
  const v = g.s.army.view;
  for (let i = first; i < first + q.count; i++) q.posts.push(v.x[i], v.y[i], v.z[i]);
  g.s.acts.squads.push(q);
  return q;
}
/** Brings in a group that already hunts the players, out of sight. A large one may lose a few men to a lack of room. */
/** Metres from a player at which a group with a plan forms, seen or not. */
const READY = 34;
/** Ticks a group waits where it was sent to be first. */
const PATIENCE = 1350;
/** What a group is sent for. `stay`: they are there first and wait, looking away from this yaw. */
export interface Orders extends Task {
  plan?: string;
  stay?: number;
  /** Far away in open country. See distant() in choice.ts. */
  open?: boolean;
  /** For a wave entering a hall, try cover close to its assigned doorway first. */
  atDoor?: boolean;
  /** Metres from the place named, if anything out of sight lies within them. */
  quick?: number;
}
export function muster(g: Game, units: readonly UnitId[], square: number, group: string, contingent?: Contingent, { plan, stay, open: far, atDoor, quick, ...task }: Orders = {}) {
  if (!plan && stay === undefined) units = armed(g, units);
  if (g.s.time && !far) {
    const { land } = g, asked = square, within = (m: number) => (i: number) => Math.hypot(land.x[i] - land.x[asked], land.z[i] - land.z[asked]) < m;
    square = -1;
    // Close behind the door they were given, then farther out, and only then from wherever one can walk.
    if (atDoor) for (const m of [12, 45]) if (square < 0) square = approachFrom(g, asked, { near: true, hunts: true, door: true, allows: within(m) });
    if (square < 0 && quick) square = approachFrom(g, asked, { near: true, hunts: true, allows: within(quick) });
    if (square < 0) square = approachFrom(g, asked, { near: true, hunts: true });
  }
  if (square < 0) return false;
  const spots = ranks(g, square, units.length, false, true, far);
  const come = units.slice(0, spots.length),
    // A plan needs all of its roles. Others may come with a few men less.
    first = spots.length < units.length * (plan ? 1 : 0.7) ? -1 : open(g, come);
  if (first < 0) return false;
  come.forEach((unit, i) => spawn(g, { unit, contingent, group, at: spots[i], fixed: true, yaw: stay, pose: stay === undefined ? 'patrol' : 'guard' }));
  close(g);
  appoint(g, first, come.length, group === 'director');
  enlist(g, first, g.s.step, { going: stay === undefined ? 'march' : undefined, pause: stay === undefined ? 0 : g.s.time + PATIENCE, hired: true, count: come.length });
  if (plan) formBand(g, plan, come.map((_, n) => first + n), task);
  return true;
}

export function queuePopulation(g: Game) {
  const crew = g.s.players.length;
  g.mission.acts!.forEach((act, i) => {
    act.population?.forEach((group, j) => {
      const count = members(group.count, habits[group.kind].count, crew);
      for (let k = 0; k < (group.groups ?? 1); k++)
        g.s.acts.pending.push({ act: i, name: group.id ?? act.id + '/' + j, group, count });
    });
  });
}
/** Squares of an area that belong to an act, or the closest ones to it. */
function squares(g: Game, act: number, at: Group['at']) {
  const { land } = g,
    all = land.of[act];
  if (at === undefined || !all.length) return all;
  const part = land.part[all[0]],
    area = typeof at === 'string' ? g.mission.areas[at] : undefined;
  if (area) {
    const key = act + '/' + (at as string);
    let found = land.named.get(key);
    if (!found) land.named.set(key, (found = all.filter((i) => inside(area, land.x[i], land.y[i], land.z[i]))));
    if (found.length) return found;
  }
  const near = land.near(g.point(at), area ? Math.min(40, area.radius + 12) : 12, part);
  return near < 0 ? new Int32Array(0) : Int32Array.of(near);
}
/** Places in a mission where nobody can stand, for its author and the test lab. */
export function problems(g: Game) {
  const { land } = g,
    out: string[] = [];
  g.mission.acts!.forEach((act, k) => {
    if (!land.of[k].length) {
      out.push(act.id + ': no ground to walk on in its region');
      return;
    }
    const part = land.part[land.of[k][0]],
      test = (what: string, at: Vec3 | string | undefined) => {
        if (at === undefined || (typeof at === 'string' && squares(g, k, at).length > 1)) return;
        const p = g.point(at),
          i = land.near(p, 40, part),
          d = i < 0 ? Infinity : Math.hypot(land.x[i] - p[0], land.z[i] - p[2], land.y[i] - p[1]);
        if (d > 3) out.push(`${act.id}: ${what} ${d < Infinity ? 'is ' + d.toFixed(0) + ' m from' : 'is nowhere near'} ground they can walk to`);
      };
    act.population?.forEach((group, j) => {
      const name = group.id ?? group.kind + ' ' + j;
      if (!group.perch) test(name, group.at);
      else if (!group.at || !perch(g, g.point(group.at), 1, 0).length) out.push(`${act.id}: ${name} has nothing to stand on up there`);
      group.route?.forEach((at, n) => test(`${name}, stop ${n + 1}`, at));
    });
    if (act.beacon && typeof act.beacon !== 'function') test('beacon', act.beacon);
  });
  return out;
}
function crowded(g: Game, square: number, air: number) {
  const { land } = g,
    { squads } = g.s.acts,
    v = g.s.army.view;
  for (const q of squads) {
    const d =
      (v.x[q.first] - land.x[square]) ** 2 +
      (v.z[q.first] - land.z[square]) ** 2 +
      9 * (v.y[q.first] - land.y[square]) ** 2;
    if (d < air * air) return true;
  }
  return false;
}
/** Standing room in a row on whatever is up there. Once the game runs, only while nobody looks. */
function perch(g: Game, at: Vec3, count: number, yaw: number) {
  const out: Vec3[] = [],
    w = g.world;
  for (let k = 0; k < count * 4 && out.length < count; k++) {
    const side = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 1.1,
      x = at[0] + side * Math.cos(yaw),
      z = at[2] - side * Math.sin(yaw),
      y = w.groundHeight(x, z, at[1] + 0.8);
    if (Math.abs(y - at[1]) > 0.8 || w.blocked(x, y, z, 0.3, 1.75)) continue;
    if (g.s.time > 0 && !outside(g, x, y, z)) return [];
    out.push([x, y, z]);
  }
  return out;
}
/** For a square that is gone, the nearest one that still stands, that no player sees, and from which one can walk to a player. -1: none, nobody comes. */
function instead(g: Game, square: number) {
  const { land } = g, tried: number[] = [], goals = g.s.players.map((p) => (p.health > 0 ? land.near(p.position, 4) : -1)).filter((i) => i >= 0);
  let walks = 0;
  for (const i of land.around(square)) {
    if (tried.some((o) => (land.x[o] - land.x[i]) ** 2 + (land.z[o] - land.z[i]) ** 2 < 4)) continue;
    tried.push(i);
    // By the same rule as in ranks(), or they would be refused there and never come.
    if (!(g.s.time ? enters : hidden)(g, ...land.point(i))) continue;
    // Nobody stands on ground of the mission just now, so nobody can say.
    if (!goals.length) return i;
    for (const goal of goals) {
      land.spread(i, 2000, goal);
      if (land.cost(goal) >= 0) return i;
    }
    if (++walks === 4) break;
  }
  return -1;
}
/** Tries to place one waiting group. Ground that an earlier act also uses stays empty until this act begins. */
function place(g: Game, { act, name, group, count, filler }: Waiting, tries: number) {
  const s = g.s,
    { land } = g,
    habit = habits[group.kind],
    exact = typeof group.at === 'object',
    list = squares(g, act, group.at),
    v = s.army.view;
  if (!count || (!list.length && !group.perch)) return true;
  let taken = 0;
  for (let k = s.step; k < act; k++) taken |= 1 << k;
  const perched = group.perch && group.at !== undefined ? perch(g, g.point(group.at), count, group.yaw ?? 0) : null;
  if (perched && !perched.length) return s.time > 0 ? false : true;
  // Is all the ground gone that was meant for them? Then they do not come, and nobody waits for them.
  let nowhere = true;
  for (let t = 0; t < (exact || perched ? 1 : tries); t++) {
    let square = perched ? 0 : pick(g, list);
    const moved = !perched && land.gone(square);
    if (moved && (square = instead(g, square)) < 0) continue;
    nowhere = false;
    if (!perched && (s.time || filler) && land.acts[square] & taken) continue;
    if (!perched && filler && crowded(g, square, AIR * 0.7)) return true;
    if (!exact && !perched) {
      // Leave air between groups, less of it as places run out.
      if (crowded(g, square, 16 * (1 - t / tries)) || away(g, land.x[square], land.z[square]) < 18) continue;
    }
    // Before the first tick nobody has looked at anything yet, so an exact place may be in full view.
    const spots = perched ?? ranks(g, square, count, group.kind === 'camp', !exact || !!filler || moved || s.time > 0, false, group.kind === 'horses' ? HORSES : APART);
    if (!spots.length || (spots.length < count && t < tries - 1 && !exact)) continue;
    if (group.kind === 'prisoners') {
      for (const at of spots) g.runtime.act({ person: name + '/' + s.people.length, kind: 'prisoner', at });
      return true;
    }
    const yaw = group.yaw ?? chance(g) * Math.PI * 2,
      units = group.units ?? habit.units,
      first = open(g, spots.map((_, i) => units[i % units.length]));
    if (first < 0) return true;
    spots.forEach((at, i) =>
      spawn(g, {
        unit: units[i % units.length],
        contingent: group.contingent,
        group: name,
        at,
        fixed: true,
        pose: group.pose ?? habit.poses[i % habit.poses.length],
        yaw: group.kind === 'camp' ? Math.atan2(at[0] - land.x[square], at[2] - land.z[square]) : yaw,
      }),
    );
    close(g);
    appoint(g, first, spots.length);
    if (group.calm) s.army.calm.fill(1, first, first + spots.length);
    const walks = group.kind === 'patrol' && (group.pose ?? 'patrol') === 'patrol';
    enlist(g, first, act, {
      count: spots.length,
      calm: !!group.calm,
      ...(walks && {
        going: 'walk' as const,
        pause: s.time + Math.floor(chance(g) * 60),
        stops: (group.route ?? [])
          .map((at) => land.near(g.point(at), 12, land.part[square]))
          .filter((i) => i >= 0),
      }),
    });
    if (group.kind === 'camp') {
      // An army on the march has something worth taking.
      const luck = chance(g);
      if (luck < 0.6 && s.pickups.length < 60) s.pickups.push({ reward: luck < 0.4 ? 'ammo' : 'heal', position: land.point(square) });
    }
    return true;
  }
  return nowhere;
}
/** Nobody walks down an empty street: wherever the author left a gap, somebody is there. */
function fill(g: Game, act: number) {
  const { land } = g,
    { pending } = g.s.acts,
    crew = g.s.players.length,
    list = land.of[act],
    chosen: number[] = [];
  let taken = 0;
  for (let k = g.s.step; k < act; k++) taken |= 1 << k;
  for (let k = Math.floor(chance(g) * 31); k < list.length && chosen.length < Math.max(70, list.length / 900); k += 31) {
    const i = list[k];
    if (land.gone(i) || land.acts[i] & taken || crowded(g, i, AIR)) continue;
    if (chosen.some((j) => (land.x[i] - land.x[j]) ** 2 + (land.z[i] - land.z[j]) ** 2 + 9 * (land.y[i] - land.y[j]) ** 2 < AIR * AIR))
      continue;
    chosen.push(i);
    const options = fillers[land.kind(i)],
      group = options[(chosen.length + (g.s.seed >>> 9)) % options.length];
    pending.push({
      act,
      name: g.mission.acts![act].id + '/street',
      group: { ...group, at: land.point(i) },
      count: members(group.count, habits[group.kind].count, crew),
      filler: true,
    });
  }
}
/** Endless acts: streets the players have cleared fill up again, far away and out of sight. */
function refill(g: Game) {
  const { land, s } = g,
    { pending } = s.acts,
    list = land.of[s.step];
  if (s.time < s.acts.nextRefill || pending.length > 12) return;
  s.acts.nextRefill = s.time + 45;
  for (let t = 0; t < 8; t++) {
    const i = pick(g, list);
    if (land.gone(i) || away(g, land.x[i], land.z[i]) < 70 || crowded(g, i, AIR * 1.15)) continue;
    const options = fillers[land.kind(i)],
      group = pick(g, options);
    pending.push({
      act: s.step,
      name: g.mission.acts![s.step].id + '/street',
      group: { ...group, at: land.point(i) },
      count: members(group.count, habits[group.kind].count, s.players.length),
      filler: true,
    });
    return;
  }
}
/** At load everything at once. Later one group per tick, so that no tick is a long one. */
export function populate(g: Game, tries: number, most = Infinity) {
  const s = g.s,
    { pending, filled } = s.acts;
  for (let i = 0; i < pending.length && most > 0; i++) {
    if (pending[i].act >= s.step) {
      most--;
      if (!place(g, pending[i], tries)) continue;
    }
    pending.splice(i--, 1);
  }
  // Rotate, so that a group with no room cannot hold up the others.
  if (pending.length > 1) pending.push(pending.shift()!);
  g.mission.acts!.forEach((act, k) => {
    const wanted = k === s.step ? s.director.enabled : k > s.step && !act.quiet && !s.time;
    if (filled[k] || !wanted || pending.some((w) => w.act === k && !s.time)) return;
    filled[k] = k === s.step;
    fill(g, k);
  });
  if (!s.time) {
    for (let i = pending.length - 1; i >= 0; i--) if (place(g, pending[i], tries)) pending.splice(i, 1);
  }
}

const leader = (s: State, q: Squad) => {
  let any = -1;
  for (let i = q.first; i < q.first + q.count; i++)
    if (!s.army.exiting[i] && s.army.hp[i] > 0) {
      if (s.army.view.pose[i]) return i;
      if (any < 0) any = i;
    }
  return any;
};
export function wake(g: Game, q: Squad) {
  const a = g.s.army;
  q.awake = true;
  q.way = [];
  q.lost = g.s.time;
  if (!q.hired) g.s.acts.seen = true;
  for (let i = q.first; i < q.first + q.count; i++) {
    a.calm[i] = 0;
    if (a.exiting[i] || a.hp[i] <= 0 || !a.view.pose[i]) continue;
    pose(g, i, 'join');
    // They were sitting a moment ago.
    a.delay[i] = Math.max(a.delay[i], 8 + (a.view.look[i] % 24));
  }
}
/** Where to next. Patrols like to cross the ground between the players and their goal. */
function plan(g: Game, q: Squad, from: number) {
  const { land, s } = g,
    v = s.army.view,
    start = land.near([v.x[from], v.y[from], v.z[from]], 3),
    // The others are still on the end of the last way. It stays in front of the new one.
    old = q.way;
  let tail = 0,
    keep = old.length;
  while (keep > 3 && tail < q.count * 3.2) {
    keep -= 3;
    tail += Math.hypot(old[keep] - old[keep - 3], old[keep + 2] - old[keep - 1]);
  }
  q.way = [];
  if (start < 0) return;
  let goal = -1;
  if (q.going === 'march') {
    const p = g.runtime.players.find((p) => p.health > 0 && away(g, v.x[from], v.z[from]) >= Math.hypot(p.position[0] - v.x[from], p.position[2] - v.z[from]) - 0.01);
    if (p) {
      const k = s.players.indexOf(p),
        steps = g.crowd.far(land, k, s.acts.wide[k] ?? -1).way(start, 260);
      if (steps.length > 1) q.way = land.corners(steps);
      else {
        // Further away than the field reaches. Rare, so he may ask for himself.
        goal = land.near(p.position, 6);
        if (goal >= 0) land.spread(start, 600, goal);
      }
    }
  } else if (q.stops.length) {
    goal = q.stops[q.stop++ % q.stops.length];
    land.spread(start, 400, goal);
  } else {
    let taken = 0;
    for (let k = s.step; k < q.act; k++) taken |= 1 << k;
    const n = land.spread(start, 60),
      p = s.players[0]?.position,
      target = s.objective?.target;
    const to = p && target ? Math.max(1, Math.hypot(target[0] - p[0], target[2] - p[2])) : 1;
    const meet = p && target && q.act === s.step && chance(g) < 0.6;
    let best = Infinity;
    for (let k = 0; k < 10; k++) {
      const i = land.reached[Math.floor(n * (0.25 + 0.75 * chance(g)))];
      if (i === undefined || land.acts[i] & taken || !(land.acts[i] & (1 << q.act)) || crowded(g, i, 4)) continue;
      let score = chance(g) * 60;
      if (meet) {
        const reach = Math.min(30, to);
        score += Math.hypot(land.x[i] - p[0] - ((target[0] - p[0]) / to) * reach, land.z[i] - p[2] - ((target[2] - p[2]) / to) * reach);
      }
      if (score < best) {
        best = score;
        goal = i;
      }
    }
  }
  const route = q.way.length ? q.way : goal >= 0 && goal !== start && land.route(goal);
  if (!route) return;
  if (old.length) {
    // From where the first man really stands.
    q.way = [...cut(old, q.done, tail), ...route.slice(3)];
    q.done = Math.min(tail, q.done);
  } else {
    q.way = route;
    q.done = 0;
  }
}
/** The last metres of a way before a point on it. */
function cut(way: number[], done: number, metres: number) {
  const out: number[] = [];
  let at = 0;
  const from = Math.max(0, done - metres);
  if (along(way, from)) out.push(...spot);
  for (let k = 3; k < way.length; k += 3) {
    at += Math.hypot(way[k] - way[k - 3], way[k + 2] - way[k - 1]);
    if (at > from && at < done) out.push(way[k], way[k + 1], way[k + 2]);
  }
  if (along(way, done)) out.push(...spot);
  return out;
}
export const spot: [number, number, number] = [0, 0, 0];
/** The lower end of the straight piece that `spot` lies on. */
let low = 0;
/** Puts the point so many metres down the way into `spot`. False past its end. */
export function along(way: number[], metres: number) {
  for (let k = 3; k < way.length; k += 3) {
    const dx = way[k] - way[k - 3],
      dz = way[k + 2] - way[k - 1],
      d = Math.hypot(dx, dz);
    if (metres <= d) {
      const t = d ? metres / d : 0;
      spot[0] = way[k - 3] + dx * t;
      spot[1] = way[k - 2] + (way[k + 1] - way[k - 2]) * t;
      spot[2] = way[k - 1] + dz * t;
      low = Math.min(way[k - 2], way[k + 1]);
      return true;
    }
    metres -= d;
  }
  return false;
}
/** So close, metres, nobody of a row walks past another. */
const ROOM = 0.55;
/** Men of one group who wait, or walk back to their line, make room for each other. */
function apart(g: Game, q: Squad) {
  const a = g.s.army,
    v = a.view,
    w = g.world;
  for (let i = q.first; i < q.first + q.count; i++) {
    if (a.exiting[i] || a.hp[i] <= 0 || !v.pose[i]) continue;
    for (let j = q.first; j < i; j++) {
      if (a.exiting[j] || a.hp[j] <= 0 || !v.pose[j] || Math.abs(v.y[i] - v.y[j]) > 0.8) continue;
      const dx = v.x[i] - v.x[j],
        dz = v.z[i] - v.z[j],
        d = Math.hypot(dx, dz);
      if (d > 0.62) continue;
      // Exactly on top of each other there is no direction. Any will do, but not the same for everybody.
      const angle = d > 0.02 ? Math.atan2(dx, dz) : i * 2.4,
        step = 0.07,
        x = v.x[i] + Math.sin(angle) * step,
        z = v.z[i] + Math.cos(angle) * step,
        y = w.groundHeight(x, z, v.y[i] + 0.41);
      if (Math.abs(y - v.y[i]) > 0.35 || w.blocked(x, y, z, 0.28, 1.66)) continue;
      v.x[i] = x;
      v.y[i] = y;
      v.z[i] = z;
    }
  }
}
/** From far away they walk at the height of their way, not of the ground. If they have stopped by the time somebody comes near, they would go on standing in the air. */
function grounded(g: Game, q: Squad) {
  const v = g.s.army.view;
  for (let i = q.first; i < q.first + q.count; i++) {
    if (g.s.army.exiting[i] || g.s.army.hp[i] <= 0 || !v.pose[i]) continue;
    const y = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.6);
    if (Math.abs(y - v.y[i]) < 0.6) v.y[i] = y;
  }
}
function walk(g: Game, q: Squad, lead: number, ticks: number) {
  const s = g.s,
    a = s.army,
    v = a.view,
    hunting = q.going === 'march',
    // Written by wits.ts, once that exists: how sure each man is that something is wrong.
    { wits } = a as { wits?: Uint8Array };
  let up = false;
  // As far as anybody can tell that two of them walk inside each other.
  if ((s.time + q.first) % 3 === 0 && away(g, v.x[lead], v.z[lead]) < 95) {
    apart(g, q);
    grounded(g, q);
  }
  for (let i = q.first; i < q.first + q.count; i++) {
    if (a.exiting[i] || a.hp[i] <= 0) continue;
    // Something made him jerk. The others stop too, look, and go on. Men who are on their way to a fight expect to hear one:
    // if every shot stopped them, they would never arrive while anybody shoots.
    if (!hunting && (a.startle[i] || a.flinch[i])) q.pause = s.time + 75;
    // One of them looks up. The others wait and see what he has seen.
    if (!hunting && wits && wits[i] >= 25) q.pause = Math.max(q.pause, s.time + 15);
    if (v.pose[i] && v.pose[i] !== WALKING) up = true;
  }
  if (s.time < q.pause) return;
  if (up) {
    for (let i = q.first; i < q.first + q.count; i++) if (!a.exiting[i] && a.hp[i] > 0 && v.pose[i]) pose(g, i, 'patrol');
    if (hunting && !s.players.some((p) => p.health > 0)) return;
  }
  if (!q.way.length || (hunting && s.time >= q.stop)) {
    // A hunter looks up every five seconds where they have gone.
    if (hunting) q.stop = s.time + 150;
    plan(g, q, lead);
    if (!q.way.length) {
      // No way to them from here. From close by he finds one himself.
      if (hunting && away(g, v.x[lead], v.z[lead]) < 40) return wake(g, q);
      q.pause = s.time + 150;
      for (let i = q.first; i < q.first + q.count; i++) if (!a.exiting[i] && a.hp[i] > 0) v.anim[i] = anim.idle;
      return;
    }
  }
  const mounted = !!(v.flags[lead] & 8),
    pace = fit(hunting ? (mounted ? 7 : 3.3) : mounted ? 1.9 : 1.2) / 30,
    gap = mounted ? 3 : 1.35;
  const far = away(g, v.x[lead], v.z[lead]),
    near = far < 60,
    // His soles are in the picture as far as 60 m, and the last of a row walks a good way behind its first.
    seen = far < 75;
  // Two groups on the same way do not walk inside each other. The later one lets the first go ahead.
  if (near && !hunting && (s.time + q.first) % 8 === 0)
    for (const o of s.acts.squads) {
      if (o === q || o.awake || o.going !== 'walk' || o.pause > s.time || o.first > q.first) continue;
      const other = leader(s, o);
      if (other >= 0 && (v.x[other] - v.x[lead]) ** 2 + (v.z[other] - v.z[lead]) ** 2 < 2.2 && Math.abs(v.y[other] - v.y[lead]) < 1) {
        q.pause = s.time + 30 * o.count * 1.4;
        for (let i = q.first; i < q.first + q.count; i++) if (!a.exiting[i] && a.hp[i] > 0 && v.pose[i]) v.anim[i] = anim.idle;
        return;
      }
    }
  let moving = false,
    rank = 0;
  const goes = along(q.way, q.done + pace * ticks);
  if (goes) q.done += pace * ticks;
  else if (hunting) return wake(g, q);
  for (let i = q.first; i < q.first + q.count; i++) {
    if (a.exiting[i] || a.hp[i] <= 0 || !v.pose[i] || inHand(g, i)) continue;
    const behind = q.done - rank++ * gap;
    if (behind < 0 || !along(q.way, behind)) continue;
    const dx = spot[0] - v.x[i],
      dz = spot[2] - v.z[i],
      d = Math.hypot(dx, dz);
    // At its end he is there when he is near it. The last point can lie closer to a wall than he can stand, and he pushed against it for good.
    if (d < (goes ? 0.02 : 0.35)) { if (goes) moving = true; continue; }
    const step = Math.min(1, (pace * 1.4 * ticks) / d);
    let x = v.x[i] + dx * step,
      z = v.z[i] + dz * step;
    // Nobody can tell from far away how exactly a foot meets the ground: there every fourth step will do. But the straight line of his way
    // may run metres above a hollow, and whoever is stopped there, by the end of an act for example, would stand in the air for whoever comes.
    let y = seen || (s.time + i) % 4 === 0 ? g.world.groundHeight(x, z, spot[1] + 0.6) : v.y[i];
    // A ramp can rise above the street map's search height. Look one step up
    // from the last foothold before accepting the street beneath the slab.
    if (g.world.course && y < v.y[i] - 0.39) y = Math.max(y, g.world.course.top(x, z, v.y[i] + 0.42));
    // The floor is gone. From here on they find out for themselves. A straight line over a flight of steps runs high above
    // most of them, so only what lies below both of its ends is a hole.
    if (near && low - y > 1.5) {
      // Between two pieces of ground there can be a crack a millimetre wide. A hole is still there five centimetres to either side.
      for (const [u, w] of [[dx, dz], [-dz, dx]]) y = Math.max(y, g.world.groundHeight(x + (u / d) * 0.05, z + (w / d) * 0.05, spot[1] + 0.6));
      if (low - y > 1.5) return wake(g, q);
    }
    // A follower can be on another storey than the route sample (ramp,
    // grandstand, stairwell). Probe from his own feet too. Never accept a
    // shortcut onto the floor below and back onto the roof next tick.
    // Out of the picture there is no such shortcut to see, and a hollow is walked through: else he went on over it in the air.
    if (seen && Math.abs(y - v.y[i]) > 0.6) y = g.world.groundHeight(x, z, v.y[i] + 0.45);
    const horse = !!(v.flags[i] & 8);
    // A route can cut the corner of a building or pass under a low slab.
    // A foothold below it tells us nothing about room for the rest of him.
    const shut = () => (seen && Math.abs(y - v.y[i]) > 0.6) || g.world.blocked(x, Math.max(y, v.y[i]), z, horse ? 0.42 : 0.28, horse ? 2.5 : 1.66);
    let stopped = shut();
    // The same for one of his own who stands or comes there: at the start of a round, and wherever a new way turns back, the first of a row
    // set off through the men behind him. Where there is no room beside them he goes on as before, and they make room (`apart`).
    const meets = () => {
      if (seen && !horse) for (let j = q.first; j < q.first + q.count; j++) {
        if (j === i || a.exiting[j] || a.hp[j] <= 0 || Math.abs(v.y[j] - v.y[i]) > 0.8) continue;
        const to = Math.hypot(x - v.x[j], z - v.z[j]);
        if (to < ROOM && to < Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j])) return true;
      }
      return false;
    };
    const met = !stopped && meets();
    let next: [number, number, number] | null = met ? [x, y, z] : null;
    // Only the corner: he goes round it, as far as that still brings him on. The same way thought of
    // anew leads past the same corner, and he stood in front of it for the rest of the act.
    if (stopped || met) for (const turn of [0.6, -0.6, 1.1, -1.1, 1.5, -1.5]) {
      // Straight to the side only if half a metre on it is open there: in front of a whole wall he stops.
      if (Math.abs(turn) > 1.2) {
        const c = (Math.cos(turn * 0.55) * 0.5) / d, n = (Math.sin(turn * 0.55) * 0.5) / d;
        if (g.world.blocked(v.x[i] + dx * c - dz * n, v.y[i] + 0.1, v.z[i] + dz * c + dx * n, horse ? 0.42 : 0.28, horse ? 2.4 : 1.56)) continue;
      }
      const c = Math.cos(turn) * step, n = Math.sin(turn) * step;
      x = v.x[i] + dx * c - dz * n;
      z = v.z[i] + dz * c + dx * n;
      y = g.world.groundHeight(x, z, v.y[i] + 0.45);
      if (shut()) continue;
      if (!meets()) { next = [x, y, z]; break; }
      next ??= [x, y, z];
    }
    if (next) { [x, y, z] = next; stopped = false; }
    // The line itself runs through that corner. Let it get ahead of him to the other side, and follow it from there.
    if (stopped && d < 0.9) {
      v.anim[i] = v.flags[i] & 8 ? anim.mounted : anim.idle;
      moving = true;
      continue;
    }
    if (stopped) {
      if (hunting) return wake(g, q);
      q.way = [];
      q.pause = s.time + 60;
      for (let j = q.first; j < q.first + q.count; j++)
        if (!a.exiting[j] && a.hp[j] > 0 && v.pose[j]) v.anim[j] = v.flags[j] & 8 ? anim.mounted : anim.idle;
      return;
    }
    v.x[i] = x;
    v.y[i] = y;
    v.z[i] = z;
    const turn = Math.atan2(-dx, -dz) - v.yaw[i];
    v.yaw[i] += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 0.2 * ticks);
    v.anim[i] = mounted ? (hunting ? anim.mountedCharge : anim.mounted) : hunting ? anim.run : anim.walk;
    v.phase[i] = (v.phase[i] + (ticks / 30) * (hunting ? 1.3 : 0.75)) % 1;
    moving = true;
  }
  if (!moving) {
    // The round is done. Stand about for a few seconds, then think of another one.
    plan(g, q, lead);
    q.pause = s.time + 60 + Math.floor(chance(g) * 120);
    for (let i = q.first; i < q.first + q.count; i++)
      if (!a.exiting[i] && a.hp[i] > 0) v.anim[i] = mounted ? anim.mounted : i % 2 ? anim.idle : anim.brace;
  }
}
/** Men who lost the players go back to walking about, or home if the director had sent them. */
function settle(g: Game, q: Squad, lead: number) {
  const s = g.s,
    a = s.army,
    v = a.view;
  // Whoever still comes nearer has lost nobody. A group that a mission sent in from a hundred and twenty metres off was taken home again after twelve seconds, on its way.
  const d = away(g, v.x[lead], v.z[lead]);
  if (d < 90 || d < (q.near ?? Infinity) - 4) {
    q.lost = s.time;
    q.near = d;
  }
  if (s.time - q.lost < 360 || v.engine[lead] || a.boss[lead]) return;
  if (q.hired) {
    for (let i = q.first; i < q.first + q.count; i++) if (!a.exiting[i] && a.hp[i] > 0 && !hidden(g, v.x[i], v.y[i], v.z[i])) return;
    for (let i = q.first; i < q.first + q.count; i++) if (!a.exiting[i] && a.hp[i] > 0) g.runtime.retire(v.id[i]);
    return;
  }
  // The fight has scattered them, so everybody finds his own way.
  s.acts.squads.splice(s.acts.squads.indexOf(q), 1);
  for (let i = q.first; i < q.first + q.count; i++) {
    if (a.exiting[i] || a.hp[i] <= 0) continue;
    pose(g, i, 'patrol');
    a.alarm[i] = 0;
    enlist(g, i, q.act, { count: 1, going: 'walk' });
  }
}
/** Back to what they were doing before the mission told them something else. */
export function resume(g: Game, group: string) {
  const a = g.s.army,
    code = a.groups.indexOf(group);
  for (const q of g.s.acts.squads) {
    if (groupOf(g, q) !== code) continue;
    Object.assign(q, { awake: false, notice: 0, way: [], done: 0, life: life(g.s, q) });
    for (let i = q.first; i < q.first + q.count; i++) {
      if (a.exiting[i] || a.hp[i] <= 0) continue;
      a.hp[i] = a.max[i];
      pose(g, i, poses[q.usual[i - q.first] || 3] as TrucePose);
    }
    q.life = life(g.s, q);
  }
}
/** One group at a time leaves its fire and goes to the fight, the closest first, as long as there is room for it. */
function summon(g: Game) {
  const s = g.s,
    v = s.army.view;
  // Relief is for everybody. What they have heard they do not forget meanwhile.
  if ((inTurns(g) && s.acts.mood !== 'build') || s.time < s.acts.calmUntil) {
    for (const q of s.acts.squads) if (q.alert > s.time) q.alert += 20;
    return;
  }
  let best: Squad | undefined,
    near = Infinity;
  for (const q of s.acts.squads) {
    if (q.awake || q.calm || q.going === 'march' || q.alert <= s.time) continue;
    const d = away(g, v.x[q.first], v.z[q.first]);
    if (d < near) {
      near = d;
      best = q;
    }
  }
  if (!best || hunters(g) + best.count > Math.max(best.count, residentsOf(g))) return;
  Object.assign(best, { going: 'march', way: [], pause: 0, stop: 0 });
  s.acts.seen = true;
}
/** Everybody in the act hears that it has begun. Those nearby and the calm ones get up at once. */
export function alarm(g: Game) {
  const s = g.s;
  for (const q of s.acts.squads) {
    if (q.act !== s.step || q.awake) continue;
    q.alert = s.time + 3600;
    if (q.calm || away(g, s.army.view.x[q.first], s.army.view.z[q.first]) < 25) wake(g, q);
  }
  s.acts.seen = true;
}
/** After a restart: everybody on his feet, nobody at his throat. */
export function regroup(g: Game) {
  const s = g.s,
    a = s.army,
    v = a.view,
    { land } = g;
  const leaderOf = s.players.find((p) => p.health > 0 && p.vehicle === null) ?? s.players[0];
  if (!leaderOf) return;
  let home = land.near(leaderOf.position, 30);
  if (home < 0) {
    // He was saved far outside. The closest ground of this act has to do.
    let near = Infinity;
    for (const j of land.of[Math.min(s.step, land.of.length - 1)]) {
      if (land.gone(j)) continue;
      const d = (land.x[j] - leaderOf.position[0]) ** 2 + (land.z[j] - leaderOf.position[2]) ** 2;
      if (d < near) {
        near = d;
        home = j;
      }
    }
    if (home >= 0 && leaderOf.vehicle === null) leaderOf.position = land.point(home);
  }
  // A wreck is no way to go on.
  for (const car of s.vehicles) if (car.tag) car.health = Math.max(car.health, handling[car.kind].hp * 0.6);
  s.players.forEach((p, i) => {
    const k = s.kit[i],
      lost = p.health <= 0;
    p.health = 100;
    k.self = true;
    k.bleed = k.rescue = 0;
    delete p.netTicks;
    delete p.hooked;
    delete p.hookedAt;
    s.hook = null;
    delete p.blindTicks;
    if (lost) {
      p.stance = 'stand';
      p.motion = newMotion();
      p.velocity = [0, 0, 0];
      if (p !== leaderOf || land.near(p.position, 2) < 0) {
        const n = home < 0 ? 0 : land.spread(home, 3);
        if (n) p.position = land.point(land.reached[Math.min(n - 1, i * 2)]);
      }
    }
    // Enough to get through what killed them.
    k.guns.forEach((id, j) => {
      const half = Math.ceil(carries(id, g.mission.supplies) / 2);
      if (j === k.slot) p.reserve = Math.max(p.reserve, half);
      else if (k.clips[j] >= 0) k.spare[j] = Math.max(k.spare[j], half);
    });
  });
  s.missiles = s.missiles.filter((m) => !m.enemy);
  s.fires.length = 0;
  for (let n = s.acts.squads.length - 1; n >= 0; n--) {
    const q = s.acts.squads[n];
    q.alert = 0;
    let touched = q.awake || q.going === 'march' || life(s, q) < q.life;
    for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0 && !v.pose[i]) touched = true;
    if (!touched) continue;
    const lead = leader(s, q);
    if (lead < 0 || away(g, v.x[lead], v.z[lead]) > 60) continue;
    if (!q.hired && standDown(g, q)) continue;
    for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0 && !a.boss[i]) g.runtime.retire(v.id[i]);
  }
  // Whoever the mission itself had sent, and is close, starts again from further away.
  // The places are only looked for if there is such a man: it takes thousands of lines of sight.
  let free: Vec3[] | undefined;
  const places = () => {
    const n = home < 0 ? 0 : land.spread(home, 100),
      list: Vec3[] = [];
    for (let k = n - 1; k > n * 0.3 && list.length < 80; k -= 7) {
      const at = land.point(land.reached[k]);
      if (away(g, at[0], at[2]) > 35 && hidden(g, ...at)) list.push(at);
    }
    return list;
  };
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.pose[i] || a.passive[i]) continue;
    a.wind[i] = a.special[i] = 0;
    a.delay[i] = Math.max(a.delay[i], 150 + (v.look[i] % 60));
    if (a.boss[i] || v.engine[i] || a.deck[i] || a.diver[i] || away(g, v.x[i], v.z[i]) > 40 || !(free ??= places()).length) continue;
    [v.x[i], v.y[i], v.z[i]] = free.pop()!;
    a.climb[i] = a.stun[i] = a.vy[i] = a.detour[i] = a.progress[i] = 0;
    a.paths.delete(i);
  }
}
/** Puts a group back to where the players cannot see it, as it was before it noticed them. */
function standDown(g: Game, q: Squad) {
  if (q.usual[0] !== WALKING) {
    // Men with a post go back to it.
    const { army } = g.s;
    for (let i = 0; i < q.count; i++) {
      const j = q.first + i;
      if (army.hp[j] <= 0) continue;
      // A wounded man would get up again at once.
      army.hp[j] = army.max[j];
      [army.view.x[j], army.view.y[j], army.view.z[j]] = q.posts.slice(i * 3, i * 3 + 3);
      army.alarm[j] = 0;
      army.calm[j] = q.wary ? 1 : 0;
      pose(g, j, poses[q.usual[i] || 3] as TrucePose);
    }
    Object.assign(q, { awake: false, calm: q.wary, notice: 0, going: undefined, way: [], done: 0, lost: g.s.time, life: life(g.s, q) });
    return true;
  }
  const { land, s } = g,
    list = land.of[q.act];
  for (let t = 0; t < 24 && list.length; t++) {
    const square = pick(g, list),
      d = away(g, land.x[square], land.z[square]);
    if (d < 40 || d > 110) continue;
    const spots = ranks(g, square, q.count, false, true);
    if (spots.length < q.count) continue;
    for (let i = q.first; i < q.first + q.count; i++) {
      const at = spots[i - q.first];
      if (s.army.hp[i] <= 0) continue;
      s.army.view.x[i] = at[0];
      s.army.view.y[i] = at[1];
      s.army.view.z[i] = at[2];
      s.army.alarm[i] = 0;
      pose(g, i, 'patrol');
    }
    Object.assign(q, { awake: false, notice: 0, going: 'walk', way: [], done: 0, pause: s.time + 90, lost: s.time, life: life(s, q) });
    return true;
  }
  return false;
}
/** Is the closest player in the middle of a fight, with his back to this place? */
export function blindside(g: Game, x: number, z: number) {
  const s = g.s;
  let near = Infinity,
    back = false;
  for (const p of s.players) {
    if (p.health <= 0) continue;
    const dx = x - p.position[0],
      dz = z - p.position[2],
      d = Math.hypot(dx, dz);
    if (d >= near) continue;
    near = d;
    back = (s.acts.heat[p.id] ?? 0) > 0.35 && -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < d * 0.17;
  }
  return back;
}
export function watch(g: Game) {
  const s = g.s,
    a = s.army,
    v = a.view,
    w = g.world,
    { squads } = s.acts;
  // Quickly while an act fills up. Those left over wait for an unoccupied approach.
  if (s.time - s.since < 150 || s.time % 6 === 0) populate(g, 8, 1);
  if (g.mission.acts![s.step]?.refill && s.director.enabled) refill(g);
  if (s.time % 20 === 0) summon(g);
  // More men than the director would send do not join a fight on sight, only at arm's length.
  // While the players are meant to breathe, that goes for a few already.
  const after = hunters(g),
    relief = inTurns(g) && (s.acts.mood === 'fade' || s.acts.mood === 'rest'),
    crowded = after >= Math.max(6, relief ? residentsOf(g) * 0.6 : limitOf(g) * 1.4);
  const heard = Math.min(60, s.noise * 0.5),
    sight = Math.min(26, g.viewDistance * 0.2);
  for (let n = 0; n < squads.length; n++) {
    const q = squads[n],
      check = (s.time + n) % 10 === 0;
    if (q.awake && !check) continue;
    const lead = leader(s, q);
    if (lead < 0) {
      squads.splice(n--, 1);
      continue;
    }
    // A group sharing an earlier act's street can be there from the
    // beginning. Its orders wait for its act, unless somebody attacks.
    if (q.act > s.step && !q.awake && life(s, q) >= q.life) continue;
    if (q.awake) {
      settle(g, q, lead);
      continue;
    }
    // Every tick, however far away. Jumps would look odd and cost far more to send than to compute.
    if (q.going) walk(g, q, lead, 1);
    // They waited for somebody who never came.
    else if (q.hired && check) {
      settle(g, q, lead);
      // Waiting has an end. Then they come themselves.
      if (s.time > q.pause && s.acts.mood === 'build' && s.time >= s.acts.calmUntil) Object.assign(q, { going: 'march', way: [], pause: 0 });
    }
    if (q.awake || (!check && !heard)) continue;
    // And nobody falls upon somebody from behind who has his hands full already.
    const full = crowded || (after > 3 && blindside(g, v.x[lead], v.z[lead]));
    if (check) {
      const hurt = life(s, q) < q.life - 0.01;
      for (let j = q.first; j < q.first + q.count; j++)
        if (a.hp[j] > 0 && (hurt || !v.pose[j])) {
          // With enough men in the fight already, he goes alone and the rest only take note.
          if (!full || hurt || !v.pose[lead]) {
            wake(g, q);
            break;
          }
          q.alert = s.time + 1200;
        }
      if (q.awake) continue;
    }
    // Those with a plan need room for it. They get ready round the corner, before he stands in front of them.
    if (check && q.hired && a.band[lead] && !full && away(g, v.x[lead], v.z[lead]) < READY) {
      wake(g, q);
      continue;
    }
    if (q.calm) continue;
    // One pair of eyes at a time, taking turns. Hunters know whom they are looking for.
    const turn = q.first + (((s.time / 10) | 0) % q.count),
      i = a.hp[turn] > 0 ? turn : lead,
      reach = q.going === 'march' ? 30 : sight;
    let seen = false;
    for (const p of s.players) {
      if (!p.health) continue;
      const dx = p.position[0] - v.x[i],
        dz = p.position[2] - v.z[i],
        d = Math.sqrt(dx * dx + dz * dz + (p.position[1] - v.y[i]) ** 2);
      if (d < heard) {
        q.alert = s.time + 1200;
        if (d < 14 && !full) {
          wake(g, q);
          break;
        }
      }
      // With wits.ts every man notices for himself. Hunters know already.
      if ('wits' in a && !q.hired) continue;
      if (!check || d > (full && !q.hired ? 9 : p.stance === 'crouch' && !q.hired ? reach * 0.55 : reach)) continue;
      const ahead = -dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i]) > d * 0.2;
      if (d > 3 && !ahead && !q.hired) continue;
      if (w.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + 1.2, p.position[2])) continue;
      seen = true;
      q.notice += d < 8 || q.hired ? 3 : 1;
    }
    if (check && !seen) q.notice = 0;
    if (!q.awake && q.notice >= 3) wake(g, q);
  }
}
